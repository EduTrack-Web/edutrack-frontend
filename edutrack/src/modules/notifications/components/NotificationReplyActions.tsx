import type { MouseEvent } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NotificationItem } from '@/modules/notifications/models/notification.types'

interface NotificationReplyActionsProps {
  className?: string
  item: NotificationItem
  isBusy?: boolean
  onReply: (item: NotificationItem, isAccepted: boolean) => void
}

export function NotificationReplyActions({ className = '', item, isBusy = false, onReply }: NotificationReplyActionsProps) {
  const { t } = useTranslation()
  const isInvitation = item.type === 'event_invitation'
  const isJoinRequest = item.type === 'event_join_request' && typeof item.metadata?.requestId === 'string'
  if (!item.eventId || (!isInvitation && !isJoinRequest)) return null

  const status = item.metadata?.status
  const reply = (event: MouseEvent, isAccepted: boolean) => {
    event.stopPropagation()
    onReply(item, isAccepted)
  }

  return (
    <div className={`flex items-center gap-2 pt-1 ${className}`}>
      {status === (isInvitation ? 'accepted' : 'approved') ? (
        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
          {t(isInvitation ? 'header.notifications.invitationAccepted' : 'header.notifications.joinApproved')}
        </span>
      ) : status === (isInvitation ? 'declined' : 'rejected') ? (
        <span className="text-[11px] font-bold text-rose-500">
          {t(isInvitation ? 'header.notifications.invitationDeclined' : 'header.notifications.joinRejected')}
        </span>
      ) : (
        <>
          <button
            className="rounded-lg bg-palette-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-palette-950 active:scale-95 disabled:opacity-60 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
            disabled={isBusy}
            type="button"
            onClick={(event) => reply(event, true)}
          >
            {t(isInvitation ? 'header.notifications.accept' : 'header.notifications.approve')}
          </button>
          <button
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-palette-900 transition hover:bg-slate-100 disabled:opacity-60 dark:border-white/15 dark:bg-white/10 dark:text-palette-200 dark:hover:bg-white/15"
            disabled={isBusy}
            type="button"
            onClick={(event) => reply(event, false)}
          >
            {t(isInvitation ? 'header.notifications.decline' : 'header.notifications.reject')}
          </button>
        </>
      )}
    </div>
  )
}
