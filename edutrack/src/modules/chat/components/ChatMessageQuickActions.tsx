import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { eventMessageState } from '@/modules/calendar/models/eventFromMessage'
import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import type { RenderableChatMessage } from '@/modules/chat/components/ChatMessageBubble'
import { buildTextNoteContentNode } from '@/modules/chat/models/chatGroupInteraction'
import { resolveChatMessageBody } from '@/modules/chat/models/chatMessageBody'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { noteMessageState } from '@/modules/notes/models/noteFromMessage'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

interface ChatMessageExtraActionsProps {
  message: RenderableChatMessage
  hasUnsentFiles: boolean
  onAfterAction?: () => void
}

export function ChatMessageExtraActions({ message, hasUnsentFiles, onAfterAction }: ChatMessageExtraActionsProps) {
  const { language, t } = useTranslation()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [isSavingNote, setIsSavingNote] = useState(false)
  const createdNoteIdRef = useRef<string | null>(null)
  const text = (resolveChatMessageBody(message).text || message.content).trim()

  if (message.isDeletedByAdmin || message.isRecalled || !text) return null

  const createEvent = () => {
    onAfterAction?.()
    if (hasUnsentFiles) {
      showToast(t('chat.quickActions.unsentFiles'), 'warning')
      return
    }
    navigate('/calendar?create=1', { state: eventMessageState(text) })
  }

  const saveToNote = async () => {
    if (isSavingNote) return
    setIsSavingNote(true)
    const startedAt = window.location.pathname
    try {
      createdNoteIdRef.current ??= (await notesApi.createNote()).data.note.id
      const noteId = createdNoteIdRef.current
      const title = text.split('\n')[0]?.trim().slice(0, 80) || t('chat.quickActions.noteTitleFallback')
      await notesApi.updateNote(noteId, {
        title,
        content: buildTextNoteContentNode(text, message.sender.fullName, language),
        background: 'default',
      })
      createdNoteIdRef.current = null
      showToast(t('chat.integrations.savedToNote'), 'success')
      onAfterAction?.()
      if (!hasUnsentFiles && window.location.pathname === startedAt) {
        navigate(`/notes/${noteId}`, { state: noteMessageState(text, title) })
      }
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.quickActions.saveNoteError'), 'error')
    } finally {
      setIsSavingNote(false)
    }
  }

  const buttonClass = 'flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-[#052659] transition hover:bg-palette-50 disabled:opacity-45 dark:text-white dark:hover:bg-white/10'
  return (
    <>
      <button className={buttonClass} disabled={isSavingNote} onClick={createEvent} role="menuitem" type="button">
        <ChatActionIcon className="size-3.5 shrink-0 text-palette-900 dark:text-palette-200" name="calendar" />
        <span>{t('chat.integrations.createCalendarAction')}</span>
      </button>
      <button className={buttonClass} disabled={isSavingNote} onClick={() => void saveToNote()} role="menuitem" type="button">
        <ChatActionIcon className="size-3.5 shrink-0 text-amber-600 dark:text-amber-300" name="stickyNote" />
        <span>{t('chat.integrations.saveNoteAction')}</span>
      </button>
    </>
  )
}
