import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useCalendarEventLinkedNotes } from '@/modules/calendar/viewmodels/useCalendarEventLinkedNotes'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

export function CalendarEventLinkedNotes({ eventId, canCreateNote = false, compact = false, confirmBeforeLeave = false }: { eventId: string; canCreateNote?: boolean; compact?: boolean; confirmBeforeLeave?: boolean }) {
  const { notes, isLoading, hasError, retry } = useCalendarEventLinkedNotes(eventId)
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [isCreating, setIsCreating] = useState(false)
  const [isExpanded, setIsExpanded] = useState(!compact)
  const returnQuery = `?returnEventId=${encodeURIComponent(eventId)}`

  const canLeaveForm = () => !confirmBeforeLeave || window.confirm(t('notes.events.leaveEventForm'))

  const createNote = async () => {
    if (isCreating) return
    if (!canLeaveForm()) return
    setIsCreating(true)
    try {
      const result = await notesApi.createLinkedNote(eventId)
      navigate(`/notes/${result.data.note.id}${returnQuery}`)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.events.loadError'), 'error')
      setIsCreating(false)
    }
  }

  const renderContent = () => {
    if (isLoading) {
      return <p className="text-xs text-slate-500">…</p>
    }
    if (hasError) {
      return <div className="flex flex-wrap items-center gap-2 text-xs text-rose-600" role="alert"><span>{t('notes.events.loadError')}</span><button className="secondary-button min-h-10 px-3 py-2 text-xs" onClick={() => retry()} type="button">{t('notes.events.retry')}</button></div>
    }
    if (notes.length === 0) {
      return <p className="text-xs text-slate-500">{t('notes.events.notesEmpty')}</p>
    }
    return notes.map((note) => (
      <button
        aria-label={`${t('notes.events.openNote')}: ${note.title}`}
        className="flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-white/10"
        key={note.id}
        onClick={() => { if (canLeaveForm()) navigate(`/notes/${note.id}${returnQuery}`) }}
        type="button"
      >
        <span className="min-w-0 truncate font-medium">{note.title}</span>
        <span className="shrink-0 text-slate-500">{note.canEdit ? t('notes.events.editNote') : t('notes.events.viewNote')}</span>
      </button>
    ))
  }

  return (
    <section className="min-w-0 border-t border-slate-200 pt-3 dark:border-white/10" data-note-link-section aria-label={t('notes.events.notesTitle')}>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {compact ? (
          <button aria-expanded={isExpanded} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/10" onClick={() => setIsExpanded((value) => !value)} type="button">
            <span className="min-w-0 truncate">{t('notes.events.notesTitle')}</span>
            <span className="shrink-0 text-slate-500">{isLoading ? '…' : hasError ? '!' : notes.length}</span>
            <span aria-hidden="true" className="ml-auto shrink-0 text-slate-500">{isExpanded ? '⌃' : '⌄'}</span>
          </button>
        ) : <h3 className="min-h-10 flex-1 content-center text-sm font-semibold">{t('notes.events.notesTitle')}</h3>}
        {canCreateNote && <button className="secondary-button min-h-11 shrink-0 px-3 py-2 text-xs" disabled={isCreating} onClick={() => void createNote()} type="button">{t('notes.events.createNote')}</button>}
      </div>
      {isExpanded && <div className="mt-2 max-h-48 space-y-1 overflow-y-auto pr-1">{renderContent()}</div>}
    </section>
  )
}
