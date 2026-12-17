import { useState } from 'react'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import type { RenderableChatMessage } from '@/modules/chat/components/ChatMessageBubble'
import { buildTextNoteContentNode } from '@/modules/chat/models/chatGroupInteraction'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

interface ChatMessageExtraActionsProps {
  message: RenderableChatMessage
  onOpenCalendarDialog: (messageContent: string) => void
  onAfterAction?: () => void
}

export function ChatMessageExtraActions({
  message,
  onOpenCalendarDialog,
  onAfterAction,
}: ChatMessageExtraActionsProps) {
  const { language, t } = useTranslation()
  const { showToast } = useToast()
  const [isSavingNote, setIsSavingNote] = useState(false)

  if (message.isDeletedByAdmin || message.isRecalled || !message.content.trim()) return null

  const saveToNote = async () => {
    const cleanText = message.content.trim()
    if (!cleanText || isSavingNote) return
    setIsSavingNote(true)
    try {
      const created = await notesApi.createNote()
      const note = created.data.note
      const title = cleanText.split('\n')[0]?.trim().slice(0, 80) || t('chat.quickActions.noteTitleFallback')
      await notesApi.updateNote(note.id, {
        title,
        content: buildTextNoteContentNode(cleanText, message.sender.fullName, language),
        background: note.background,
      })
      showToast(t('chat.integrations.savedToNote'), 'success')
      onAfterAction?.()
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.quickActions.saveNoteError'), 'error')
    } finally {
      setIsSavingNote(false)
    }
  }

  return (
    <>
      <button
        className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-[#052659] transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10"
        onClick={() => {
          onOpenCalendarDialog(message.content)
          onAfterAction?.()
        }}
        role="menuitem"
        type="button"
      >
        <ChatActionIcon className="size-3.5 shrink-0 text-palette-900 dark:text-palette-200" name="calendar" />
        <span>{t('chat.integrations.createCalendarAction')}</span>
      </button>
      <button
        className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-[#052659] transition hover:bg-palette-50 disabled:opacity-45 dark:text-white dark:hover:bg-white/10"
        disabled={isSavingNote}
        onClick={() => void saveToNote()}
        role="menuitem"
        type="button"
      >
        <ChatActionIcon className="size-3.5 shrink-0 text-amber-600 dark:text-amber-300" name="stickyNote" />
        <span>{t('chat.integrations.saveNoteAction')}</span>
      </button>
    </>
  )
}
