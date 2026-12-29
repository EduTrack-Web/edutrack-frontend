import { useState } from 'react'
import { Link } from 'react-router-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import type { ChatGroupInvitationCard } from '@/modules/chat/models/chat.types'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatAvatarUrl } from '@/shared/api/httpClient'

interface ChatInvitationCardProps {
  invitation: ChatGroupInvitationCard
  isOwnMessage: boolean
  onRespond?: (invitation: ChatGroupInvitationCard, accept: boolean) => Promise<void>
}

export function ChatInvitationCard({ invitation, isOwnMessage, onRespond }: ChatInvitationCardProps) {
  const { t } = useTranslation()
  const [isResponding, setIsResponding] = useState(false)
  const avatarUrl = formatAvatarUrl(invitation.groupAvatarUrl)

  const respond = async (accept: boolean) => {
    if (!onRespond || isResponding) return
    setIsResponding(true)
    try {
      await onRespond(invitation, accept)
    } finally {
      setIsResponding(false)
    }
  }

  const statusText = invitation.status === 'unavailable'
    ? t('chat.invitationCard.unavailable')
    : invitation.status === 'accepted'
      ? t(isOwnMessage ? 'chat.invitationCard.acceptedByOther' : 'chat.invitationCard.accepted')
      : isOwnMessage ? t('chat.invitationCard.waiting') : null
  const mutedClass = 'text-slate-500 dark:text-white/65'

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        {avatarUrl
          ? <img alt="" className="size-11 shrink-0 rounded-full object-cover" src={avatarUrl} />
          : <span className="grid size-11 shrink-0 place-items-center rounded-full bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon className="size-5" name="group" /></span>}
        <div className="min-w-0 flex-1">
          <p className={`text-[11px] font-semibold ${mutedClass}`}>
            {t(isOwnMessage ? 'chat.invitationCard.titleSent' : 'chat.invitationCard.titleReceived')}
          </p>
          <p className="text-sm leading-5 font-extrabold break-words">{invitation.groupName}</p>
        </div>
      </div>

      {invitation.status === 'pending' && !isOwnMessage && onRespond && (
        <div className="flex gap-2">
          <button
            className="min-h-9 flex-1 rounded-xl bg-palette-900 px-3 text-xs font-bold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
            disabled={isResponding}
            onClick={() => void respond(true)}
            type="button"
          >
            {t('chat.invitePage.joinGroup')}
          </button>
          <button
            className="min-h-9 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:bg-[#172642]"
            disabled={isResponding}
            onClick={() => void respond(false)}
            type="button"
          >
            {t('chat.groupPanel.reject')}
          </button>
        </div>
      )}

      {statusText && <p className={`text-xs font-semibold ${mutedClass}`}>{statusText}</p>}
      {invitation.status === 'accepted' && !isOwnMessage && (
        <Link className="inline-block text-xs font-bold text-palette-900 underline-offset-2 hover:underline dark:text-palette-200" to={`/chat/groups/${invitation.groupId}`}>
          {t('chat.invitationCard.openGroup')}
        </Link>
      )}
    </div>
  )
}
