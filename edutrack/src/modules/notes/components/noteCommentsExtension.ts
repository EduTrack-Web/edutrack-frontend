import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { Extension, type Editor } from '@tiptap/react'

import { describeRange, locateQuote, toQuote, type NoteTextIndex, type NoteTextRange } from '@/modules/notes/models/noteCommentAnchor'
import type { NoteCommentAnchor, NoteCommentItem } from '@/modules/notes/models/notes.types'

export const NOTE_COMMENTS_WIDE_QUERY = '(min-width: 1024px)'
const QUOTE_MAX_LENGTH = 300
const RELOCATE_DELAY_MS = 500

export interface NoteCommentsState {
  comments: readonly NoteCommentItem[]
  ranges: ReadonlyMap<string, NoteTextRange>
  draft: NoteTextRange | null
  activeId: string | null
}

interface NoteCommentsMeta {
  comments?: readonly NoteCommentItem[]
  draft?: NoteTextRange | null
  activeId?: string | null
  relocate?: boolean
}

export const noteCommentsKey = new PluginKey<NoteCommentsState>('noteComments')

const indexText = (doc: ProseMirrorNode): NoteTextIndex => {
  const positions: number[] = []
  let text = ''
  doc.descendants((node, position) => {
    if (!node.isText || !node.text) return
    for (let offset = 0; offset < node.text.length; offset += 1) {
      const char = node.text[offset]!
      if (/\s/u.test(char)) continue
      text += char
      positions.push(position + offset)
    }
  })
  return { text, positions }
}

const locateMissing = (
  doc: ProseMirrorNode,
  comments: readonly NoteCommentItem[],
  known: ReadonlyMap<string, NoteTextRange>,
): ReadonlyMap<string, NoteTextRange> => {
  const ranges = new Map<string, NoteTextRange>()
  let index: NoteTextIndex | null = null
  for (const comment of comments) {
    if (!comment.quote) continue
    index ??= known.has(comment.id) ? null : indexText(doc)
    const range = known.get(comment.id) ?? (index && locateQuote(index, comment.quote, comment.anchor))
    if (range) ranges.set(comment.id, range)
  }
  return ranges
}

const hasMissing = ({ comments, ranges }: NoteCommentsState): boolean =>
  comments.some((comment) => comment.quote && !ranges.has(comment.id))

const isSameRange = (left: NoteTextRange | undefined, right: NoteTextRange | undefined): boolean =>
  left?.from === right?.from && left?.to === right?.to

const nextAt = ({ ranges, activeId }: NoteCommentsState, position: number): string | null => {
  const hits = [...ranges]
    .filter(([, range]) => range.from <= position && position <= range.to)
    .sort(([, left], [, right]) => (left.to - left.from) - (right.to - right.from) || left.from - right.from)
    .filter(([, range], index, all) => index === 0 || !isSameRange(range, all[index - 1]?.[1]))
  const activeRange = activeId ? ranges.get(activeId) : undefined
  const current = activeRange ? hits.findIndex(([, range]) => isSameRange(range, activeRange)) : -1
  return hits[(current + 1) % hits.length]?.[0] ?? null
}

// Giữ con trỏ người dùng vừa đặt: trình duyệt báo vị trí mới trễ hơn cú bấm.
const dispatchMeta = (view: EditorView, meta: NoteCommentsMeta): void => {
  const transaction = view.state.tr.setMeta(noteCommentsKey, meta)
  const caret = window.getSelection()
  if (view.hasFocus() && !view.composing && view.state.selection instanceof TextSelection
    && caret?.isCollapsed && caret.anchorNode && view.dom.contains(caret.anchorNode)) {
    const place = view.state.doc.resolve(view.posAtDOM(caret.anchorNode, caret.anchorOffset))
    const isMoved = !view.state.selection.empty || view.state.selection.from !== place.pos
    if (isMoved && place.parent.inlineContent) transaction.setSelection(TextSelection.create(view.state.doc, place.pos))
  }
  view.dispatch(transaction)
}

export const NoteCommentsExtension = Extension.create({
  name: 'noteComments',

  addProseMirrorPlugins() {
    let relocateTimer = 0
    return [new Plugin<NoteCommentsState>({
      key: noteCommentsKey,
      state: {
        init: () => ({ comments: [], ranges: new Map(), draft: null, activeId: null }),
        apply: (transaction, previous) => {
          const meta = transaction.getMeta(noteCommentsKey) as NoteCommentsMeta | undefined
          if (!meta && !transaction.docChanged) return previous
          const follow = ({ from, to }: NoteTextRange): NoteTextRange | null => {
            if (!transaction.docChanged) return { from, to }
            const next = { from: transaction.mapping.map(from, 1), to: transaction.mapping.map(to, -1) }
            return next.from < next.to ? next : null
          }
          const comments = meta?.comments ?? previous.comments
          let ranges: ReadonlyMap<string, NoteTextRange> = new Map([...previous.ranges].flatMap(([id, range]) => {
            const next = follow(range)
            return next ? [[id, next] as const] : []
          }))
          if (meta?.comments || meta?.relocate) ranges = locateMissing(transaction.doc, comments, ranges)
          const activeId = meta?.activeId === undefined ? previous.activeId : meta.activeId
          return {
            comments,
            ranges,
            draft: meta?.draft === undefined ? previous.draft && follow(previous.draft) : meta.draft,
            activeId: activeId && ranges.has(activeId) ? activeId : null,
          }
        },
      },
      view: () => ({
        update: (view, previous) => {
          const state = noteCommentsKey.getState(view.state)
          if (!state || previous.doc.eq(view.state.doc) || !hasMissing(state)) return
          window.clearTimeout(relocateTimer)
          relocateTimer = window.setTimeout(() => {
            if (!view.isDestroyed) dispatchMeta(view, { relocate: true })
          }, RELOCATE_DELAY_MS)
        },
        destroy: () => window.clearTimeout(relocateTimer),
      }),
      props: {
        decorations: (state) => {
          const { ranges, draft, activeId } = noteCommentsKey.getState(state)!
          const activeRange = activeId ? ranges.get(activeId) : undefined
          const marks = [...ranges.values()].map((range) => Decoration.inline(range.from, range.to, {
            class: `note-comment-mark${isSameRange(range, activeRange) ? ' is-active' : ''}`,
          }))
          if (draft) marks.push(Decoration.inline(draft.from, draft.to, { class: 'note-comment-mark is-active' }))
          return DecorationSet.create(state.doc, marks)
        },
        handleClick: (view, position) => {
          const state = noteCommentsKey.getState(view.state)
          if (!state) return false
          const isWide = window.matchMedia(NOTE_COMMENTS_WIDE_QUERY).matches
          const found = nextAt(state, position)
          const activeId = !isWide && found !== null && isSameRange(state.ranges.get(found), state.ranges.get(state.activeId ?? '')) ? null : found
          if (activeId !== state.activeId) dispatchMeta(view, { activeId })
          if (!isWide && activeId) view.dom.blur()
          return false
        },
      },
    })]
  },
})

const update = (editor: Editor, meta: NoteCommentsMeta): void => {
  if (!editor.isDestroyed) dispatchMeta(editor.view, meta)
}

export const setNoteComments = (editor: Editor, comments: readonly NoteCommentItem[]): void => update(editor, { comments })
export const setActiveNoteComment = (editor: Editor, activeId: string | null): void => update(editor, { activeId })
export const setNoteCommentDraft = (editor: Editor, draft: NoteTextRange | null): void => update(editor, { draft })

export const readRangeText = (editor: Editor, { from, to }: NoteTextRange): string =>
  toQuote(editor.state.doc.textBetween(from, to, ' ', (leaf) => (leaf.type.name === 'hardBreak' ? ' ' : '')), QUOTE_MAX_LENGTH)

export const quoteRange = (editor: Editor, range: NoteTextRange): { quote: string; anchor: NoteCommentAnchor } | null => {
  const quote = readRangeText(editor, range)
  const anchor = quote ? describeRange(indexText(editor.state.doc), range) : null
  return anchor && { quote, anchor }
}

export const readSelectedRange = (editor: Editor): NoteTextRange | null => {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || !selection.anchorNode || !selection.focusNode) return null
  const { dom } = editor.view
  if (!dom.contains(selection.anchorNode) || !dom.contains(selection.focusNode)) return null
  const ends = [
    editor.view.posAtDOM(selection.anchorNode, selection.anchorOffset),
    editor.view.posAtDOM(selection.focusNode, selection.focusOffset),
  ]
  const range = { from: Math.min(...ends), to: Math.max(...ends) }
  return range.from < range.to ? range : null
}
