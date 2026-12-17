import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type { CalendarEvent } from '@/modules/calendar/models/calendar.types'
import { resolveEventBaseId } from '@/modules/calendar/models/calendarHelpers'
import { calendarApi } from '@/modules/calendar/services/calendarApi'
import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatCreatePollDialog } from '@/modules/chat/components/ChatCreatePollDialog'
import type { CreateChatMessagePollInput } from '@/modules/chat/models/chat.types'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { resolveNoteDisplayTitle } from '@/modules/notes/config/notes.config'
import type { NoteListItem } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

interface ChatComposerIntegrationsMenuProps {
  disabled?: boolean
  onShareLink: (content: string) => Promise<void>
  onCreatePoll?: (poll: CreateChatMessagePollInput) => Promise<void>
}

const normalizeFilterText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()

export function ChatComposerIntegrationsMenu({
  disabled = false,
  onShareLink,
  onCreatePoll,
}: ChatComposerIntegrationsMenuProps) {
  const { user } = useAuth()
  const { language, t } = useTranslation()
  const { showToast } = useToast()
  const menuRef = useRef<HTMLDivElement>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isPollOpen, setIsPollOpen] = useState(false)
  const [pickerKind, setPickerKind] = useState<'event' | 'note' | null>(null)
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [notes, setNotes] = useState<NoteListItem[]>([])
  const [pickerQuery, setPickerQuery] = useState('')
  const [eventFilter, setEventFilter] = useState<'all' | 'upcoming'>('all')
  const [pickerOpenedAtMs, setPickerOpenedAtMs] = useState(0)
  const [isLoadingItems, setIsLoadingItems] = useState(false)
  const [isSharingId, setIsSharingId] = useState<string | null>(null)

  useEffect(() => {
    if (!isMenuOpen) return undefined
    const closeOnOutside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsMenuOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isMenuOpen])

  const openPicker = async (kind: 'event' | 'note') => {
    setIsMenuOpen(false)
    setPickerKind(kind)
    setPickerQuery('')
    setEventFilter('all')
    const nowMs = Date.now()
    setPickerOpenedAtMs(nowMs)
    setIsLoadingItems(true)
    try {
      if (kind === 'event') {
        const res = await calendarApi.getEvents()
        const seenBaseIds = new Set<string>()
        const ownedEvents: CalendarEvent[] = []
        for (const ev of res.data.events) {
          if (ev.entryType !== 'event' || !user?.id || ev.userId !== user.id) continue
          const baseId = resolveEventBaseId(ev) ?? ev.id
          if (seenBaseIds.has(baseId)) continue
          seenBaseIds.add(baseId)
          ownedEvents.push(baseId === ev.id ? ev : { ...ev, id: baseId })
        }
        ownedEvents.sort((a, b) => {
          const aEnd = Date.parse(a.endDate || a.startDate) || 0
          const bEnd = Date.parse(b.endDate || b.startDate) || 0
          const aUpcoming = aEnd >= nowMs
          const bUpcoming = bEnd >= nowMs
          if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1
          const aStart = Date.parse(a.startDate) || 0
          const bStart = Date.parse(b.startDate) || 0
          return aUpcoming ? aStart - bStart : bStart - aStart
        })
        setEvents(ownedEvents)
      } else {
        const res = await notesApi.getNotes()
        setNotes(res.data.notes)
      }
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.integrations.loadListError'), 'error')
      setPickerKind(null)
    } finally {
      setIsLoadingItems(false)
    }
  }

  const upcomingEventsCount = useMemo(
    () => events.filter((ev) => (Date.parse(ev.endDate || ev.startDate) || 0) >= pickerOpenedAtMs).length,
    [events, pickerOpenedAtMs],
  )

  const filteredEvents = useMemo(() => {
    const normalizedQuery = normalizeFilterText(pickerQuery)
    return events.filter((ev) => {
      if (eventFilter === 'upcoming' && (Date.parse(ev.endDate || ev.startDate) || 0) < pickerOpenedAtMs) {
        return false
      }
      if (!normalizedQuery) return true
      return (
        normalizeFilterText(ev.title).includes(normalizedQuery)
        || normalizeFilterText(ev.location ?? '').includes(normalizedQuery)
      )
    })
  }, [eventFilter, events, pickerOpenedAtMs, pickerQuery])

  const filteredNotes = useMemo(() => {
    const normalizedQuery = normalizeFilterText(pickerQuery)
    if (!normalizedQuery) return notes
    return notes.filter((note) => {
      const displayTitle = resolveNoteDisplayTitle(note.title, t('chat.integrations.untitledNote'))
      return (
        normalizeFilterText(displayTitle).includes(normalizedQuery)
        || normalizeFilterText(note.preview ?? '').includes(normalizedQuery)
      )
    })
  }, [notes, pickerQuery, t])

  const shareEvent = async (eventItem: CalendarEvent) => {
    if (isSharingId) return
    const targetEventId = resolveEventBaseId(eventItem) ?? eventItem.id
    setIsSharingId(eventItem.id)
    try {
      const shareRes = await calendarApi.enableEventShare(targetEventId, false)
      const token = shareRes.data.shareToken
      await onShareLink(`${eventItem.title}\n/calendar/shared/${token}`)
      setPickerKind(null)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.integrations.shareEventError'), 'error')
    } finally {
      setIsSharingId(null)
    }
  }

  const shareNote = async (note: NoteListItem) => {
    if (isSharingId) return
    setIsSharingId(note.id)
    try {
      await onShareLink(`${resolveNoteDisplayTitle(note.title, t('chat.integrations.untitledNote'))}\n/notes/${note.id}`)
      setPickerKind(null)
    } finally {
      setIsSharingId(null)
    }
  }

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        aria-expanded={isMenuOpen}
        aria-label={t('chat.integrations.plusLabel')}
        className="grid size-11 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:opacity-45 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
        disabled={disabled}
        onClick={() => setIsMenuOpen((current) => !current)}
        title={t('chat.integrations.plusLabel')}
        type="button"
      >
        <ChatActionIcon className="size-4.5" name="plus" />
      </button>

      {isMenuOpen && (
        <div
          className="absolute bottom-[calc(100%+8px)] left-0 z-30 w-56 max-w-[calc(100vw-1rem)] rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-[#213352] dark:bg-[#111d33]"
          role="menu"
        >
          {onCreatePoll && (
            <button
              className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#052659] transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10"
              onClick={() => {
                setIsMenuOpen(false)
                setIsPollOpen(true)
              }}
              role="menuitem"
              type="button"
            >
              <ChatActionIcon className="size-4 text-palette-900 dark:text-palette-200" name="barChart" />
              {t('chat.poll.createButton')}
            </button>
          )}
          <button
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#052659] transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10"
            onClick={() => void openPicker('event')}
            role="menuitem"
            type="button"
          >
            <ChatActionIcon className="size-4 text-palette-900 dark:text-palette-200" name="calendar" />
            {t('chat.integrations.shareEvent')}
          </button>
          <button
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#052659] transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10"
            onClick={() => void openPicker('note')}
            role="menuitem"
            type="button"
          >
            <ChatActionIcon className="size-4 text-amber-600 dark:text-amber-400" name="stickyNote" />
            {t('chat.integrations.shareNote')}
          </button>
        </div>
      )}

      {onCreatePoll && (
        <ChatCreatePollDialog
          isOpen={isPollOpen}
          isSubmitting={disabled}
          onClose={() => setIsPollOpen(false)}
          onSubmit={onCreatePoll}
        />
      )}

      {pickerKind && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onMouseDown={() => setPickerKind(null)}
          role="presentation"
        >
          <div
            aria-labelledby="share-picker-title"
            aria-modal="true"
            className="flex max-h-[85dvh] min-h-[28rem] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#213352] dark:bg-[#0b1424]"
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="flex shrink-0 items-center justify-between gap-3">
              <h2 className="text-lg font-black text-[#052659] dark:text-white" id="share-picker-title">
                {pickerKind === 'event'
                  ? t('chat.integrations.shareEventTitle')
                  : t('chat.integrations.shareNoteTitle')}
              </h2>
              <button
                aria-label={t('chat.common.close')}
                className="grid size-9 place-items-center rounded-full text-slate-500 hover:bg-palette-50 dark:text-white/65 dark:hover:bg-white/10"
                onClick={() => setPickerKind(null)}
                type="button"
              >
                <ChatActionIcon className="size-4" name="close" />
              </button>
            </div>

            <div className="mt-4 shrink-0 space-y-2.5">
              <div className="relative">
                <ChatActionIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400 dark:text-white/45" name="search" />
                <input
                  aria-label={
                    pickerKind === 'event'
                      ? t('chat.integrations.searchEventPlaceholder')
                      : t('chat.integrations.searchNotePlaceholder')
                  }
                  className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-palette-900 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:placeholder:text-white/45 dark:focus:border-palette-500"
                  onChange={(event) => setPickerQuery(event.target.value)}
                  placeholder={
                    pickerKind === 'event'
                      ? t('chat.integrations.searchEventPlaceholder')
                      : t('chat.integrations.searchNotePlaceholder')
                  }
                  type="text"
                  value={pickerQuery}
                />
                {pickerQuery && (
                  <button
                    aria-label={t('chat.common.close')}
                    className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-slate-800 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
                    onClick={() => setPickerQuery('')}
                    type="button"
                  >
                    <ChatActionIcon className="size-3.5" name="close" />
                  </button>
                )}
              </div>

              {pickerKind === 'event' && events.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      eventFilter === 'all'
                        ? 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 dark:bg-white/8 dark:text-slate-300 dark:hover:bg-white/12'
                    }`}
                    onClick={() => setEventFilter('all')}
                    type="button"
                  >
                    {t('chat.integrations.filterAll', { count: events.length })}
                  </button>
                  <button
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      eventFilter === 'upcoming'
                        ? 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 dark:bg-white/8 dark:text-slate-300 dark:hover:bg-white/12'
                    }`}
                    onClick={() => setEventFilter('upcoming')}
                    type="button"
                  >
                    {t('chat.integrations.filterUpcoming', { count: upcomingEventsCount })}
                  </button>
                </div>
              )}
            </div>

            <div className="gcal-scrollbar mt-3.5 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
              {isLoadingItems ? (
                <p className="py-6 text-center text-xs font-semibold text-slate-500">{t('chat.common.loading')}</p>
              ) : pickerKind === 'event' ? (
                events.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">{t('chat.integrations.noEvents')}</p>
                ) : filteredEvents.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">{t('chat.integrations.noMatchingEvents')}</p>
                ) : filteredEvents.map((ev) => (
                  <button
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:bg-palette-50 disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:hover:bg-[#172642]"
                    disabled={isSharingId === ev.id}
                    key={ev.id}
                    onClick={() => void shareEvent(ev)}
                    type="button"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-[#052659] dark:text-white">{ev.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-white/60">
                        {new Date(ev.startDate).toLocaleString(interfaceLocale(language), { dateStyle: 'short', timeStyle: 'short' })}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-palette-900 px-3 py-1.5 text-xs font-bold text-white dark:ring-1 dark:ring-palette-500/40">
                      {t('chat.integrations.shareButton')}
                    </span>
                  </button>
                ))
              ) : notes.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">{t('chat.integrations.noNotes')}</p>
              ) : filteredNotes.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">{t('chat.integrations.noMatchingNotes')}</p>
              ) : filteredNotes.map((note) => (
                <button
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left transition hover:bg-palette-50 disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:hover:bg-[#172642]"
                  disabled={isSharingId === note.id}
                  key={note.id}
                  onClick={() => void shareNote(note)}
                  type="button"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-[#052659] dark:text-white">
                      {resolveNoteDisplayTitle(note.title, t('chat.integrations.untitledNote'))}
                    </p>
                    {note.preview && (
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-300">{note.preview}</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white">
                    {t('chat.integrations.shareButton')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
