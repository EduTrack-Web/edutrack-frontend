import { useCallback, useEffect, useRef, useState } from 'react'
import type { NotificationItem } from '../models/notification.types'
import { notificationApi } from '../services/notificationApi'
import { calendarApi } from '@/modules/calendar/services/calendarApi'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useToast } from '@/shared/viewmodels/useToast'

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const { showToast } = useToast()
  const { t } = useTranslation()

  const isFirstLoadRef = useRef(true)
  const knownUnreadEventIdsRef = useRef<Set<string>>(new Set())

  const fetchNotifications = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true)
    try {
      const res = await notificationApi.getNotifications()
      if (res.data) {
        setNotifications(res.data.notifications)
        setUnreadCount(res.data.unreadCount)

        const currentUnreadEventNotifs = res.data.notifications.filter(
          (n) =>
            (n.type === 'event_update' || n.type === 'event_invitation' || n.type === 'event_response') &&
            !n.isRead,
        )

        if (isFirstLoadRef.current) {
          isFirstLoadRef.current = false
          knownUnreadEventIdsRef.current = new Set(currentUnreadEventNotifs.map((n) => n.id))
        } else {
          const hasNewCalendarNotif = currentUnreadEventNotifs.some(
            (n) => !knownUnreadEventIdsRef.current.has(n.id),
          )
          if (hasNewCalendarNotif) {
            window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
          }
          knownUnreadEventIdsRef.current = new Set(currentUnreadEventNotifs.map((n) => n.id))
        }
      }
    } catch {
      if (!silent) showToast(t('notifications.toast.loadError'), 'error')
    } finally {
      if (!silent) setIsLoading(false)
    }
  }, [showToast, t])

  useEffect(() => {
    let active = true
    const initTimer = window.setTimeout(() => {
      if (active) void fetchNotifications()
    }, 0)

    const timer = setInterval(() => {
      if (active) void fetchNotifications(true)
    }, 15000)

    return () => {
      active = false
      window.clearTimeout(initTimer)
      clearInterval(timer)
    }
  }, [fetchNotifications])

  const markAsRead = async (notificationId: string) => {
    try {
      await notificationApi.markAsRead(notificationId)
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)),
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch {
      showToast(t('notifications.toast.markReadError'), 'error')
    }
  }

  const markAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      setUnreadCount(0)
      showToast(t('notifications.toast.markAllSuccess'), 'info')
    } catch {
      showToast(t('notifications.toast.markAllError'), 'error')
    }
  }

  const deleteNotification = async (notificationId: string) => {
    try {
      await notificationApi.deleteNotification(notificationId)
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId))
      setUnreadCount((prev) => {
        const item = notifications.find((n) => n.id === notificationId)
        return item && !item.isRead ? Math.max(0, prev - 1) : prev
      })
    } catch {
      showToast(t('notifications.toast.deleteError'), 'error')
    }
  }

  const respondInvitation = async (
    notificationId: string,
    eventId: string,
    status: 'accepted' | 'declined',
  ) => {
    try {
      await calendarApi.respondInvite(eventId, status)
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId || n.eventId === eventId
            ? {
              ...n,
              isRead: true,
              metadata: {
                ...n.metadata,
                status,
                responded: true,
              },
            }
            : n,
        ),
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
      showToast(
        status === 'accepted'
          ? t('notifications.toast.inviteAccepted')
          : t('notifications.toast.inviteDeclined'),
        status === 'accepted' ? 'success' : 'info',
      )
      window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('notifications.toast.inviteError'), 'error')
    }
  }

  const respondJoinRequest = async (
    notificationId: string,
    eventId: string,
    requestId: string,
    decision: 'approved' | 'rejected',
  ) => {
    try {
      await calendarApi.respondJoinRequest(eventId, requestId, decision)
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notificationId
            ? {
                ...n,
                isRead: true,
                metadata: {
                  ...n.metadata,
                  status: decision,
                },
              }
            : n,
        ),
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
      showToast(
        decision === 'approved'
          ? t('notifications.toast.joinApproved')
          : t('notifications.toast.joinRejected'),
        decision === 'approved' ? 'success' : 'info',
      )
      window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('notifications.toast.joinError'), 'error')
    }
  }

  return {
    notifications,
    unreadCount,
    isLoading,
    refresh: fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    respondInvitation,
    respondJoinRequest,
  }
}
