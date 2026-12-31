import { useCallback } from 'react'

import { calendarApi } from '@/modules/calendar/services/calendarApi'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NotificationItem } from '@/modules/notifications/models/notification.types'
import { useToast } from '@/shared/viewmodels/useToast'

export type NotificationReplyStatus = 'accepted' | 'declined' | 'approved' | 'rejected'

export function useNotificationReply() {
  const { t } = useTranslation()
  const { showToast } = useToast()

  return useCallback(async (item: NotificationItem, isAccepted: boolean): Promise<NotificationReplyStatus | null> => {
    if (!item.eventId) return null
    const isInvitation = item.type === 'event_invitation'
    try {
      let status: NotificationReplyStatus
      if (isInvitation) {
        status = isAccepted ? 'accepted' : 'declined'
        await calendarApi.respondInvite(item.eventId, status)
        showToast(t(isAccepted ? 'notifications.toast.inviteAccepted' : 'notifications.toast.inviteDeclined'), isAccepted ? 'success' : 'info')
      } else {
        status = isAccepted ? 'approved' : 'rejected'
        await calendarApi.respondJoinRequest(item.eventId, String(item.metadata?.requestId), status)
        showToast(t(isAccepted ? 'notifications.toast.joinApproved' : 'notifications.toast.joinRejected'), isAccepted ? 'success' : 'info')
      }
      window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
      return status
    } catch (error) {
      showToast(error instanceof Error ? error.message : t(isInvitation ? 'notifications.toast.inviteError' : 'notifications.toast.joinError'), 'error')
      return null
    }
  }, [showToast, t])
}
