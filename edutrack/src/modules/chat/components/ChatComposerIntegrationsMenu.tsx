import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import type { CalendarEvent } from '@/modules/calendar/models/calendar.types'
import { calendarApi } from '@/modules/calendar/services/calendarApi'
import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatCreatePollDialog } from '@/modules/chat/components/ChatCreatePollDialog'
import type { CreateChatMessagePollInput } from '@/modules/chat/models/chat.types'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NoteListItem } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

interface ChatComposerIntegrationsMenuProps {
  disabled?: boolean
  onShareLink: (content: string) => Promise<void>
  onCreatePoll?: (poll: CreateChatMessagePollInput) => Promise<void>
}

export function ChatComposerIntegrationsMenu({
  disabled = false,
  onShareLink,
  onCreatePoll,
}: ChatComposerIntegrationsMenuProps) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const menuRef = useRef<HTMLDivElement>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isPollOpen, setIsPollOpen] = useState(false)
  const [pickerKind, setPickerKind] = useState<'event' | 'note' | null>(null)
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [notes, setNotes] = useState<NoteListItem[]>([])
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
    setIsLoadingItems(true)
    try {
      if (kind === 'event') {
        const res = await calendarApi.getEvents()
        setEvents(res.data.events.slice(0, 30))
      } else {
        const res = await notesApi.getNotes()
        setNotes(res.data.notes.slice(0, 30))
      }
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể tải danh sách.', 'error')
      setPickerKind(null)
    } finally {
      setIsLoadingItems(false)
    }
  }

  const shareEvent = async (eventItem: CalendarEvent) => {
    if (isSharingId) return
    setIsSharingId(eventItem.id)
    try {
      const shareRes = await calendarApi.enableEventShare(eventItem.id, false)
      const token = shareRes.data.shareToken
      await onShareLink(`${eventItem.title}\n/calendar/shared/${token}`)
      setPickerKind(null)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể chia sẻ sự kiện này.', 'error')
    } finally {
      setIsSharingId(null)
    }
  }

  const shareNote = async (note: NoteListItem) => {
    if (isSharingId) return
    setIsSharingId(note.id)
    try {
      await onShareLink(`${note.title || 'Ghi chú'}\n/notes/${note.id}`)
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
        className="grid size-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:opacity-45 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
        disabled={disabled}
        onClick={() => setIsMenuOpen((current) => !current)}
        title={t('chat.integrations.plusLabel')}
        type="button"
      >
        <ChatActionIcon className="size-4.5" name="plus" />
      </button>

      {isMenuOpen && (
        <div
          className="absolute bottom-[calc(100%+8px)] left-0 z-30 w-56 max-w-[calc(100vw-1rem)] rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-[#343740] dark:bg-[#27292E]"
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
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-[#343740] dark:bg-[#1C1D20]"
            onMouseDown={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-black text-[#052659] dark:text-white" id="share-picker-title">
                {pickerKind === 'event'
                  ? t('chat.integrations.shareEventTitle')
                  : t('chat.integrations.shareNoteTitle')}
              </h2>
              <button
                aria-label="Đóng"
                className="grid size-9 place-items-center rounded-full text-slate-500 hover:bg-palette-50 dark:text-white/65 dark:hover:bg-white/10"
                onClick={() => setPickerKind(null)}
                type="button"
              >
                <ChatActionIcon className="size-4" name="close" />
              </button>
            </div>

            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
              {isLoadingItems ? (
                <p className="py-6 text-center text-xs font-semibold text-slate-500">Đang tải…</p>
              ) : pickerKind === 'event' ? (
                events.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">{t('chat.integrations.noEvents')}</p>
                ) : events.map((ev) => (
                  <button
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-palette-50 disabled:opacity-50 dark:border-[#343740] dark:bg-[#27292E] dark:hover:bg-[#30333A]"
                    disabled={isSharingId === ev.id}
                    key={ev.id}
                    onClick={() => void shareEvent(ev)}
                    type="button"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-[#052659] dark:text-white">{ev.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-white/60">
                        {new Date(ev.startDate).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-palette-900 px-2.5 py-1 text-[11px] font-bold text-white dark:ring-1 dark:ring-palette-500/40">
                      Chia sẻ
                    </span>
                  </button>
                ))
              ) : notes.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">{t('chat.integrations.noNotes')}</p>
              ) : notes.map((note) => (
                <button
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:bg-palette-50 disabled:opacity-50 dark:border-[#343740] dark:bg-[#27292E] dark:hover:bg-[#30333A]"
                  disabled={isSharingId === note.id}
                  key={note.id}
                  onClick={() => void shareNote(note)}
                  type="button"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-extrabold text-[#052659] dark:text-white">
                      {note.title || 'Ghi chú không tiêu đề'}
                    </p>
                    {note.preview && (
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-300">{note.preview}</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white">
                    Chia sẻ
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
