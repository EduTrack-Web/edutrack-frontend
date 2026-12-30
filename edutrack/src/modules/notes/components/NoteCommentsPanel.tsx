import { useEffect, useRef } from 'react'

import '@/modules/calendar/styles/calendarScrollbar.css'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import type { NoteCommentItem } from '@/modules/notes/models/notes.types'
import { formatAvatarUrl } from '@/shared/api/httpClient'

interface NoteCommentsPanelProps {
  comments: NoteCommentItem[]
  canComment: boolean
  input: string
  pendingQuote: string
  focusToken: number
  fieldError: string | null
  isSubmitting: boolean
  deletingCommentId: string | null
  onChangeInput: (value: string) => void
  onClearQuote: () => void
  onSubmit: () => void
  onDelete: (commentId: string) => void
}

export function NoteCommentsPanel({
  comments,
  canComment,
  input,
  pendingQuote,
  focusToken,
  fieldError,
  isSubmitting,
  deletingCommentId,
  onChangeInput,
  onClearQuote,
  onSubmit,
  onDelete,
}: NoteCommentsPanelProps) {
  const { t, language } = useTranslation()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const locale = language === 'VI' ? 'vi-VN' : 'en-US'
  const errorId = 'note-comment-field-error'

  useEffect(() => {
    if (focusToken <= 0) return
    textareaRef.current?.focus()
    textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [focusToken])

  return (
    <section
      aria-labelledby="note-comments-title"
      className="space-y-2.5 rounded-2xl border border-palette-200/80 bg-white/70 p-3.5 shadow-2xs dark:border-white/10 dark:bg-white/5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-palette-900 dark:text-white" id="note-comments-title">
          {t('notes.comments.title')}
          {comments.length > 0 ? ` (${comments.length})` : ''}
        </h2>
      </div>

      {comments.length > 0 && (
        <ul className="auto-hide-scrollbar max-h-72 space-y-2 overflow-y-auto">
          {comments.map((comment) => {
            const avatarSrc = formatAvatarUrl(comment.author.avatarUrl)
            return (
              <li
                className="rounded-xl border border-palette-200/70 bg-white/75 p-2.5 text-xs dark:border-white/10 dark:bg-white/[0.04]"
                key={comment.id}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-palette-200 text-[10px] font-bold text-palette-900 dark:bg-white/15 dark:text-white">
                      {avatarSrc ? (
                        <img alt={comment.author.fullName} className="size-full rounded-full object-cover" src={avatarSrc} />
                      ) : (
                        <span aria-hidden="true">{comment.author.fullName.trim().charAt(0).toUpperCase() || '?'}</span>
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-palette-900 dark:text-white">{comment.author.fullName}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {new Date(comment.createdAt).toLocaleString(locale)}
                      </p>
                    </div>
                  </div>
                  {comment.canDelete && (
                    <button
                      aria-label={t('notes.comments.deleteAria')}
                      className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
                      disabled={deletingCommentId === comment.id}
                      onClick={() => onDelete(comment.id)}
                      type="button"
                    >
                      <NoteActionIcon className="size-4" name="trash" />
                    </button>
                  )}
                </div>
                {comment.quote && (
                  <blockquote className="mt-2 line-clamp-3 border-l-2 border-palette-600/70 bg-palette-100/55 px-2 py-1 text-[11px] italic text-slate-600 dark:border-palette-300/60 dark:bg-white/5 dark:text-slate-300">
                    “{comment.quote}”
                  </blockquote>
                )}
                <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-5 text-slate-700 dark:text-slate-200">
                  {comment.content}
                </p>
              </li>
            )
          })}
        </ul>
      )}

      {canComment && (
        <form
          className="space-y-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
        >
          {pendingQuote && (
            <div className="flex items-start justify-between gap-2 rounded-xl border-l-2 border-palette-600 bg-palette-100/70 px-2.5 py-1.5 text-[11px] dark:border-palette-300 dark:bg-white/10">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-palette-800 dark:text-palette-200">{t('notes.comments.quotingLabel')}</p>
                <p className="mt-0.5 line-clamp-2 italic text-slate-700 dark:text-slate-200">“{pendingQuote}”</p>
              </div>
              <button
                aria-label={t('notes.comments.clearQuoteAria')}
                className="grid size-6 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-black/5 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={onClearQuote}
                type="button"
              >
                <NoteActionIcon className="size-3.5" name="close" />
              </button>
            </div>
          )}
          <textarea
            aria-describedby={fieldError ? errorId : undefined}
            aria-invalid={Boolean(fieldError)}
            aria-label={t('notes.comments.placeholder')}
            className={`min-h-18 w-full resize-y rounded-xl border bg-white/80 p-2.5 text-xs text-palette-900 outline-none transition dark:bg-[#0b1424]/90 dark:text-white ${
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
          {fieldError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400" id={errorId} role="alert">
              {fieldError}
            </p>
          )}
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
      )}
    </section>
  )
}
