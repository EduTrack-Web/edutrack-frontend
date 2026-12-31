import { useCallback, useEffect, useRef, useState } from 'react'
import type { NotificationItem } from '../models/notification.types'
import { notificationApi } from '../services/notificationApi'
import { NOTIFICATIONS_REFRESH_EVENT, requestNotificationsRefresh } from '../services/notificationEvents'
import { useNotificationReply } from './useNotificationReply'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useToast } from '@/shared/viewmodels/useToast'

const POLL_INTERVAL_MS = 90_000
const MIN_FETCH_GAP_MS = 30_000

let sharedLastFetchAt = 0
let sharedInFlightFetch: Promise<NotificationItem[] | null> | null = null

export function useNotifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const unreadCount = notifications.filter((item) => !item.isRead).length
  const [isLoading, setIsLoading] = useState(false)
  const { showToast } = useToast()
  const { t } = useTranslation()
  const reply = useNotificationReply()

  const showToastRef = useRef(showToast)
  const tRef = useRef(t)
  useEffect(() => {
    showToastRef.current = showToast
    tRef.current = t
  }, [showToast, t])

  const isFirstLoadRef = useRef(true)
  const knownUnreadEventIdsRef = useRef<Set<string>>(new Set())

  const fetchNotifications = useCallback(async (silent = false, force = false) => {
    const now = Date.now()
    if (!force && silent && now - sharedLastFetchAt < MIN_FETCH_GAP_MS) {
      return
    }
    if (!silent) setIsLoading(true)
    try {
      if (!sharedInFlightFetch) {
        sharedLastFetchAt = now
        sharedInFlightFetch = notificationApi
          .getNotifications()
          .then((res) => res.data?.notifications ?? null)
          .finally(() => {
            sharedInFlightFetch = null
          })
      }
      const fetchedList = await sharedInFlightFetch
      if (fetchedList) {
        setNotifications(fetchedList)

        const currentUnreadEventNotifs = fetchedList.filter(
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
      if (!silent) showToastRef.current(tRef.current('notifications.toast.loadError'), 'error')
    } finally {
      if (!silent) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const initTimer = window.setTimeout(() => {
      if (active) void fetchNotifications(false, true)
    }, 0)

    const timer = window.setInterval(() => {
      if (active && document.visibilityState === 'visible') {
        void fetchNotifications(true)
      }
    }, POLL_INTERVAL_MS)

    const handleVisibilityChange = () => {
      if (active && document.visibilityState === 'visible') {
        void fetchNotifications(true)
      }
    }
    const handleRefresh = (event: Event) => {
      if (active && (event as CustomEvent).detail !== 'bell') void fetchNotifications(true, true)
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener(NOTIFICATIONS_REFRESH_EVENT, handleRefresh)

    return () => {
      active = false
      window.clearTimeout(initTimer)
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener(NOTIFICATIONS_REFRESH_EVENT, handleRefresh)
    }
  }, [fetchNotifications])

  const markAsRead = async (notificationId: string) => {
    try {
      await notificationApi.markAsRead(notificationId)
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n)),
      )
      requestNotificationsRefresh('bell')
    } catch {
      showToast(t('notifications.toast.markReadError'), 'error')
    }
  }

  const markAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))
      requestNotificationsRefresh('bell')
      showToast(t('notifications.toast.markAllSuccess'), 'info')
    } catch {
      showToast(t('notifications.toast.markAllError'), 'error')
    }
  }

  const deleteNotification = async (notificationId: string) => {
    try {
      await notificationApi.deleteNotification(notificationId)
      setNotifications((prev) => prev.filter((n) => n.id !== notificationId))
    } catch {
      showToast(t('notifications.toast.deleteError'), 'error')
    }
  }

  const replyTo = async (item: NotificationItem, isAccepted: boolean) => {
    const status = await reply(item, isAccepted)
    if (!status) return
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === item.id || (item.type === 'event_invitation' && n.eventId === item.eventId)
          ? { ...n, isRead: true, metadata: { ...n.metadata, status } }
          : n,
      ),
    )
    requestNotificationsRefresh('bell')
  }

  return {
    notifications,
    unreadCount,
    isLoading,
    refresh: fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    replyTo,
  }
}
