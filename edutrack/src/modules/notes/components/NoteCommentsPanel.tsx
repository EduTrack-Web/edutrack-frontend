import { useEditorState, type Editor } from '@tiptap/react'
import { ChevronDown, MessageSquarePlus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import '@/modules/calendar/styles/calendarScrollbar.css'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteCommentSheet } from '@/modules/notes/components/NoteCommentSheet'
import {
  NOTE_COMMENTS_WIDE_QUERY,
  noteCommentsKey,
  quoteRange,
  setActiveNoteComment,
  setNoteCommentDraft,
} from '@/modules/notes/components/noteCommentsExtension'
import type { NoteTextRange } from '@/modules/notes/models/noteCommentAnchor'
import type { NoteCommentAnchor, NoteCommentItem } from '@/modules/notes/models/notes.types'
import { useNoteCommentLayout } from '@/modules/notes/viewmodels/useNoteCommentLayout'
import { formatAvatarUrl } from '@/shared/api/httpClient'
import { useMediaQuery } from '@/shared/viewmodels/useMediaQuery'

const DRAFT_ID = 'draft'
const cardClass = 'rounded-xl border bg-white p-2.5 text-xs dark:bg-[#111d32]'
const idleBorder = 'border-palette-200/70 dark:border-white/10'
const activeBorder = 'border-amber-400 shadow-lg dark:border-amber-300/70'
const textButton = 'min-h-8 rounded-lg px-1.5 text-[11px] font-bold text-palette-700 hover:underline focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-palette-200'

interface CommentGroup {
  id: string
  range: NoteTextRange
  comments: NoteCommentItem[]
}

interface NoteCommentsPanelProps {
  editor: Editor | null
  comments: NoteCommentItem[]
  canComment: boolean
  input: string
  pendingQuote: string
  focusToken: number
  fieldError: string | null
  isSubmitting: boolean
  deletingCommentId: string | null
  onChangeInput: (value: string) => void
  onSelectQuote: (quote: string, anchor: NoteCommentAnchor) => void
  onClearQuote: () => void
  onSubmit: () => Promise<NoteCommentItem | null>
  onDelete: (commentId: string) => void
}

const groupByPlace = (comments: readonly NoteCommentItem[], ranges: ReadonlyMap<string, NoteTextRange>): CommentGroup[] => {
  const groups = new Map<string, CommentGroup>()
  for (const comment of comments) {
    const range = ranges.get(comment.id)
    if (!range) continue
    const key = `${range.from}:${range.to}`
    const group = groups.get(key)
    if (group) group.comments.push(comment)
    else groups.set(key, { id: comment.id, range, comments: [comment] })
  }
  return [...groups.values()].sort((left, right) => left.range.from - right.range.from || left.range.to - right.range.to)
}

const scrollToRange = (editor: Editor, { from }: NoteTextRange, isWide: boolean) => {
  const { top } = editor.view.coordsAtPos(from, 1)
  const lowest = window.innerHeight * (isWide ? 0.85 : 0.4)
  if (top >= 160 && top <= lowest) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: window.scrollY + top - 190, behavior: reduceMotion ? 'auto' : 'smooth' })
}

function CommentEntry({ comment, isClamped = false, isDeleting, onDelete }: {
  comment: NoteCommentItem
  isClamped?: boolean
  isDeleting: boolean
  onDelete: () => void
}) {
  const { t, language } = useTranslation()
  const avatarSrc = formatAvatarUrl(comment.author.avatarUrl)
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-palette-200 text-[10px] font-bold text-palette-900 dark:bg-white/15 dark:text-white">
            {avatarSrc
              ? <img alt={comment.author.fullName} className="size-full rounded-full object-cover" src={avatarSrc} />
              : <span aria-hidden="true">{comment.author.fullName.trim().charAt(0).toUpperCase() || '?'}</span>}
          </span>
          <div className="min-w-0">
            <p className="truncate font-bold text-palette-900 dark:text-white">{comment.author.fullName}</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {new Date(comment.createdAt).toLocaleString(language === 'VI' ? 'vi-VN' : 'en-US')}
            </p>
          </div>
        </div>
        {comment.canDelete && (
          <button
            aria-label={t('notes.comments.deleteAria')}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
            disabled={isDeleting}
            onClick={(event) => { event.stopPropagation(); onDelete() }}
            type="button"
          >
            <NoteActionIcon className="size-4" name="trash" />
          </button>
        )}
      </div>
      <p className={`mt-1.5 text-xs leading-5 break-words whitespace-pre-wrap text-slate-700 dark:text-slate-200 ${isClamped ? 'line-clamp-3' : ''}`}>
        {comment.content}
      </p>
    </div>
  )
}

export function NoteCommentsPanel({
  editor,
  comments,
  canComment,
  input,
  pendingQuote,
  focusToken,
  fieldError,
  isSubmitting,
  deletingCommentId,
  onChangeInput,
  onSelectQuote,
  onClearQuote,
  onSubmit,
  onDelete,
}: NoteCommentsPanelProps) {
  const { t } = useTranslation()
  const isWide = useMediaQuery(NOTE_COMMENTS_WIDE_QUERY)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const railRef = useRef<HTMLUListElement>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isGeneralOpen, setIsGeneralOpen] = useState(false)
  const marks = useEditorState({
    editor,
    selector: ({ editor: current }) => (current ? noteCommentsKey.getState(current.state) ?? null : null),
  })

  const groups = useMemo(() => groupByPlace(comments, marks?.ranges ?? new Map()), [comments, marks])
  const general = comments.filter((comment) => !marks?.ranges.has(comment.id))
  const activeGroup = groups.find((group) => group.comments.some((comment) => comment.id === marks?.activeId))
  const draftRange = pendingQuote ? marks?.draft ?? null : null
  const isDrafting = draftRange !== null
  const railItems = useMemo(() => {
    const items = groups.map((group) => ({ id: group.id, from: group.range.from, to: group.range.to }))
    if (draftRange) items.push({ id: DRAFT_ID, from: draftRange.from, to: draftRange.to })
    return items.sort((left, right) => left.from - right.from || Number(left.id === DRAFT_ID) - Number(right.id === DRAFT_ID) || left.to - right.to)
  }, [draftRange, groups])
  const layout = useNoteCommentLayout(isWide ? editor : null, railRef, railItems, isDrafting ? DRAFT_ID : activeGroup?.id ?? null)

  useEffect(() => {
    if (focusToken <= 0) return undefined
    const frame = window.requestAnimationFrame(() => {
      textareaRef.current?.focus({ preventScroll: isWide })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [focusToken, isWide])

  const openGroup = (group: CommentGroup) => {
    if (!editor) return
    setActiveNoteComment(editor, group.id)
    scrollToRange(editor, group.range, isWide)
  }
  const addToGroup = (group: CommentGroup) => {
    const selected = editor && quoteRange(editor, group.range)
    if (!editor || !selected) return
    setNoteCommentDraft(editor, group.range)
    onSelectQuote(selected.quote, selected.anchor)
  }
  const removeFromGroup = (group: CommentGroup, commentId: string) => {
    const other = group.comments.find((comment) => comment.id !== commentId)
    if (editor && other && group === activeGroup) setActiveNoteComment(editor, other.id)
    onDelete(commentId)
  }
  const isSheetDismissedRef = useRef(false)
  const submit = async () => {
    isSheetDismissedRef.current = false
    const created = await onSubmit()
    if (!created || isSheetDismissedRef.current) return
    setIsFormOpen(false)
    if (created.quote) setSubmittedId(created.id)
    else setIsGeneralOpen(true)
  }
  const [submittedId, setSubmittedId] = useState<string | null>(null)
  useEffect(() => {
    if (!editor || !submittedId || !marks?.ranges.has(submittedId)) return undefined
    const frame = window.requestAnimationFrame(() => {
      setActiveNoteComment(editor, submittedId)
      setSubmittedId(null)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [editor, marks, submittedId])

  const closeSheet = useCallback(() => {
    isSheetDismissedRef.current = true
    setSubmittedId(null)
    onClearQuote()
    if (editor) setActiveNoteComment(editor, null)
  }, [editor, onClearQuote])

  const quoteBlock = (quote: string, group?: CommentGroup) => {
    const className = 'mb-2 line-clamp-2 w-full border-l-2 border-amber-400 bg-amber-100/50 px-2 py-1 text-left text-[11px] italic text-slate-600 dark:border-amber-300/70 dark:bg-amber-200/10 dark:text-slate-300'
    return group
      ? <button aria-label={t('notes.comments.goToText', { quote })} className={className} onClick={() => openGroup(group)} type="button">“{quote}”</button>
      : <blockquote className={className}>“{quote}”</blockquote>
  }

  const form = (
    <form className="space-y-2" noValidate onSubmit={(event) => { event.preventDefault(); void submit() }}>
      {pendingQuote && (
        <div className="flex items-start justify-between gap-2 rounded-xl border-l-2 border-amber-400 bg-amber-100/50 px-2.5 py-1.5 text-[11px] dark:border-amber-300/70 dark:bg-amber-200/10">
          <div className="min-w-0 flex-1">
            <p className="font-bold text-palette-800 dark:text-palette-200">{t('notes.comments.quotingLabel')}</p>
            <p className="mt-0.5 line-clamp-2 italic text-slate-700 dark:text-slate-200">“{pendingQuote}”</p>
          </div>
          <button
            aria-label={t('notes.comments.clearQuoteAria')}
            className="grid size-8 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-black/5 hover:text-slate-800 dark:hover:text-white dark:text-slate-300 dark:hover:bg-white/10"
            onClick={onClearQuote}
            type="button"
          >
            <NoteActionIcon className="size-3.5" name="close" />
          </button>
        </div>
      )}
      <textarea
        aria-describedby={fieldError ? 'note-comment-field-error' : undefined}
        aria-invalid={Boolean(fieldError)}
        aria-label={t('notes.comments.placeholder')}
        className={`min-h-18 w-full resize-y rounded-xl border bg-white/80 p-2.5 text-base text-palette-900 outline-none transition sm:text-xs dark:bg-[#0b1424]/90 dark:text-white ${
          fieldError
            ? 'border-rose-500 focus:border-rose-500'
            : 'border-palette-200/80 focus:border-palette-700 dark:border-white/15'
        }`}
        maxLength={1000}
        onChange={(event) => onChangeInput(event.target.value)}
        placeholder={t('notes.comments.placeholder')}
        ref={textareaRef}
        value={input}
      />
      {fieldError && <p className="text-xs font-medium text-rose-600 dark:text-rose-400" id="note-comment-field-error" role="alert">{fieldError}</p>}
      <div className="flex justify-end">
        <button
          className="inline-flex min-h-9 items-center justify-center rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? t('notes.comments.submitting') : t('notes.comments.submit')}
        </button>
      </div>
    </form>
  )

  const groupBody = (group: CommentGroup, isOpen: boolean) => (
    <>
      {quoteBlock(group.comments[0]!.quote!, group)}
      <div className="space-y-3">
        {(isOpen ? group.comments : group.comments.slice(0, 1)).map((comment) => (
          <CommentEntry
            comment={comment}
            isClamped={!isOpen}
            isDeleting={deletingCommentId === comment.id}
            key={comment.id}
            onDelete={() => removeFromGroup(group, comment.id)}
          />
        ))}
      </div>
      {!isOpen && group.comments.length > 1 && (
        <button className={textButton} onClick={() => openGroup(group)} type="button">{t('notes.comments.more', { count: group.comments.length - 1 })}</button>
      )}
      {isOpen && canComment && !isDrafting && (
        <button className={`${textButton} mt-1`} onClick={(event) => { event.stopPropagation(); addToGroup(group) }} type="button">{t('notes.comments.addHere')}</button>
      )}
    </>
  )

  const isFormInPanel = canComment && !isDrafting && (isFormOpen || Boolean(pendingQuote) || groups.length === 0)
  const isGeneralShown = isGeneralOpen || groups.length === 0
  const isSheetOpen = !isWide && (isDrafting || activeGroup !== undefined)
  const activeIndex = activeGroup ? groups.indexOf(activeGroup) : -1

  return (
    <section aria-labelledby="note-comments-title" className="space-y-2.5">
      <div className="space-y-2.5 rounded-2xl border border-palette-200/80 bg-white/70 px-3.5 py-2.5 shadow-2xs dark:border-white/10 dark:bg-white/5">
        <div className="flex items-center gap-1.5">
          <h2 className="mr-auto py-0.5 text-sm font-semibold text-palette-900 dark:text-white" id="note-comments-title">
            {t('notes.comments.title')}
            {comments.length > 0 ? ` (${comments.length})` : ''}
          </h2>
          {general.length > 0 && groups.length > 0 && (
            <button
              aria-expanded={isGeneralShown}
              aria-label={`${t('notes.comments.general')} (${general.length})`}
              className="-my-1 inline-flex min-h-9 items-center gap-1 rounded-xl px-2 text-xs font-semibold text-slate-700 transition hover:bg-palette-100/70 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-slate-200 dark:hover:bg-white/10"
              onClick={() => setIsGeneralOpen((current) => !current)}
              title={t('notes.comments.general')}
              type="button"
            >
              {t('notes.comments.generalShort')} ({general.length})
              <ChevronDown aria-hidden="true" className={`size-4 transition ${isGeneralShown ? 'rotate-180' : ''}`} />
            </button>
          )}
          {canComment && groups.length > 0 && (
            <button
              aria-expanded={isFormInPanel}
              aria-label={t('notes.comments.add')}
              className="-my-1 grid size-9 place-items-center rounded-xl text-palette-900 transition hover:bg-palette-100/70 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-palette-100 dark:hover:bg-white/10"
              onClick={() => setIsFormOpen((current) => !current)}
              title={t('notes.comments.add')}
              type="button"
            >
              <MessageSquarePlus aria-hidden="true" className="size-4.5" />
            </button>
          )}
        </div>

        {general.length > 0 && isGeneralShown && (
          <ul className="space-y-2">
            {general.map((comment) => (
              <li className={`${cardClass} ${idleBorder}`} key={comment.id}>
                {comment.quote && (
                  <>
                    <p className="mb-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">{t('notes.comments.lostQuote')}</p>
                    {quoteBlock(comment.quote)}
                  </>
                )}
                <CommentEntry comment={comment} isDeleting={deletingCommentId === comment.id} onDelete={() => onDelete(comment.id)} />
              </li>
            ))}
          </ul>
        )}
        {isFormInPanel && form}
        {!isWide && groups.length > 0 && (
          <ul className="space-y-2">
            {groups.map((group) => (
              <li className={`${cardClass} ${group === activeGroup ? activeBorder : idleBorder}`} key={group.id}>{groupBody(group, true)}</li>
            ))}
          </ul>
        )}
      </div>

      {isWide && (
        <ul className="relative" ref={railRef} style={{ height: layout.height }}>
          {railItems.map(({ id }) => {
            const group = groups.find((item) => item.id === id)
            const isActive = id === DRAFT_ID || (group === activeGroup && !isDrafting)
            const top = layout.tops[id]
            return (
              <li
                className={`absolute inset-x-0 transition-[top,transform] duration-150 motion-reduce:transition-none ${cardClass} ${isActive ? `${activeBorder} z-10 -translate-x-1.5` : `${idleBorder} cursor-pointer`}`}
                data-comment-card={id}
                key={id}
                onClick={group && !isActive ? () => openGroup(group) : undefined}
                style={top === undefined ? { top: 0, opacity: 0 } : { top }}
              >
                {group ? groupBody(group, isActive) : form}
              </li>
            )
          })}
        </ul>
      )}

      {isSheetOpen && (
        <>
          <div aria-hidden="true" className="h-[45dvh]" />
          <NoteCommentSheet
            index={isDrafting ? -1 : activeIndex}
            onClose={closeSheet}
            onStep={(offset) => openGroup(groups[(activeIndex + offset + groups.length) % groups.length]!)}
            total={groups.length}
          >
            {isDrafting ? form : activeGroup && groupBody(activeGroup, true)}
          </NoteCommentSheet>
        </>
      )}
    </section>
  )
}
