import { Selection } from '@tiptap/pm/state'
import { isInTable, selectedRect } from '@tiptap/pm/tables'
import type { Editor } from '@tiptap/react'

import { FORMULA_INSERTED } from '@/modules/notes/components/noteExtensions'
import type { NoteContentNode, NoteFileInfo, NoteImageUploadResult } from '@/modules/notes/models/notes.types'

type NoteFormulaType = 'mathInline' | 'mathBlock'

const insertPoint = (editor: Editor, position: number, type: string): number => {
  const $position = editor.state.doc.resolve(Math.min(position, editor.state.doc.content.size))
  if (type !== 'noteFile' || $position.depth === 0) return $position.pos
  const isEmptyLine = $position.depth === 1 && $position.parent.type.name === 'paragraph' && $position.parent.content.size === 0
  return isEmptyLine ? $position.pos : $position.after(1)
}

export interface NoteUploaders {
  uploadImage: (file: File) => Promise<NoteImageUploadResult | undefined>
  uploadFile?: (file: File) => Promise<NoteFileInfo | undefined>
}

export const insertNoteFiles = async (
  editor: Editor,
  files: File[],
  { uploadImage, uploadFile }: NoteUploaders,
  position = editor.state.selection.to,
): Promise<void> => {
  let target = position
  let cursor = position
  type Mapped = { mapping: { map: (position: number, side?: number) => number } }
  const follow = ({ transaction, appendedTransactions }: { transaction: Mapped; appendedTransactions: Mapped[] }) => {
    target = transaction.mapping.map(target)
    for (const { mapping } of appendedTransactions) target = mapping.map(target, -1)
  }
  const upload = async (file: File): Promise<NoteContentNode | null> => {
    if (!uploadFile || file.type.startsWith('image/')) {
      const image = await uploadImage(file)
      return image ? {
        type: 'image',
        attrs: { src: image.src, publicId: image.publicId, alt: file.name, title: null, width: image.width, height: image.height },
      } : null
    }
    const uploaded = await uploadFile(file)
    return uploaded ? {
      type: 'noteFile',
      attrs: { fileId: uploaded.id, name: uploaded.name, size: uploaded.size, mimeType: uploaded.mimeType },
    } : null
  }

  editor.on('transaction', follow)
  try {
    for (const file of files) {
      const node = await upload(file)
      if (editor.isDestroyed) return
      if (!node || !editor.isEditable) continue
      const isAtCursor = editor.state.selection.to === cursor
      target = insertPoint(editor, target, node.type)
      editor.commands.insertContentAt(target, node, { updateSelection: false })
      if (!isAtCursor) continue
      editor.chain().focus().command(({ tr }) => {
        tr.setSelection(Selection.near(tr.doc.resolve(target), 1))
        return true
      }).run()
      cursor = editor.state.selection.to
    }
  } finally {
    editor.off('transaction', follow)
  }
}

export const applySyncedContent = (editor: Editor, content: NoteContentNode): boolean => {
  try {
    const next = editor.schema.nodeFromJSON(content)
    next.check()
    const { doc, tr } = editor.state
    const start = doc.content.findDiffStart(next.content)
    const end = doc.content.findDiffEnd(next.content)
    if (start === null || !end) return true
    const overlap = Math.max(0, start - Math.min(end.a, end.b))
    tr.replace(start, end.a + overlap, next.slice(start, end.b + overlap))
    if (!tr.doc.eq(next)) {
      return editor.commands.setContent(content, { emitUpdate: false, errorOnInvalidContent: true })
    }
    editor.view.dispatch(tr.setMeta('preventUpdate', true).setMeta('addToHistory', false))
    return true
  } catch {
    return false
  }
}

export type NoteCellScope = 'cell' | 'row' | 'column' | 'table'

export const setNoteCellBackground = (editor: Editor, background: string | null, scope: NoteCellScope): void => {
  const { state } = editor
  if (!isInTable(state)) return
  const { map, table, tableStart, ...rect } = selectedRect(state)
  const { tr } = state
  const area = {
    left: scope === 'row' || scope === 'table' ? 0 : rect.left,
    right: scope === 'row' || scope === 'table' ? map.width : rect.right,
    top: scope === 'column' || scope === 'table' ? 0 : rect.top,
    bottom: scope === 'column' || scope === 'table' ? map.height : rect.bottom,
  }
  for (const position of map.cellsInRect(area)) {
    tr.setNodeMarkup(tableStart + position, undefined, { ...table.nodeAt(position)?.attrs, background })
  }
  editor.view.dispatch(tr)
}

export const saveNoteFormula = (
  editor: Editor,
  { latex, type, original }: { latex: string; type: NoteFormulaType; original?: { position: number; latex: string } },
): void => {
  if (!original) {
    editor.chain().focus().insertContent({ type, attrs: { latex } }).setMeta(FORMULA_INSERTED, true).run()
    return
  }
  let position = -1
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name !== type || node.attrs.latex !== original.latex) return
    if (position < 0 || Math.abs(pos - original.position) < Math.abs(position - original.position)) position = pos
  })
  if (position < 0) return
  const chain = editor.chain().focus()
  if (latex) chain.command(({ tr }) => { tr.setNodeMarkup(position, undefined, { latex }); return true }).run()
  else chain.deleteRange({ from: position, to: position + 1 }).run()
}
