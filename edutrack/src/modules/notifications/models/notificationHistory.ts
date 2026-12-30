import type { NotificationItem } from '@/modules/notifications/models/notification.types'

export const NOTIFICATION_GROUPS = ['calendar', 'chat', 'notes', 'system'] as const
export type NotificationGroup = typeof NOTIFICATION_GROUPS[number]
export type NotificationTab = NotificationGroup | 'all'
export type NotificationUnreadCounts = Record<NotificationTab, number>

export const isNotificationGroup = (value: string | null): value is NotificationGroup =>
  NOTIFICATION_GROUPS.includes(value as NotificationGroup)

const dayKey = (date: Date): string => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`

export interface NotificationDay {
  key: string
  date: Date
  relative: 'today' | 'yesterday' | null
  items: NotificationItem[]
}

export const groupNotificationsByDay = (items: readonly NotificationItem[], now = new Date()): NotificationDay[] => {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const days = new Map<string, NotificationDay>()
  for (const item of items) {
    const date = new Date(item.createdAt)
    const key = dayKey(date)
    const day = days.get(key) ?? {
      key,
      date,
      relative: key === dayKey(now) ? 'today' : key === dayKey(yesterday) ? 'yesterday' : null,
      items: [],
    }
    day.items.push(item)
    days.set(key, day)
  }
  return [...days.values()]
}

export const notificationIcon = (item: NotificationItem): 'account' | 'chat' | 'clock' => {
  if (item.type === 'event_invitation' || item.type === 'friend_request') return 'account'
  return item.type === 'chat_mention' || item.type === 'group_invitation' ? 'chat' : 'clock'
}

export const notificationTarget = (item: NotificationItem): string | null => {
  if ((item.type === 'event_invitation' || item.type === 'event_join_request') && item.eventId) {
    return `/calendar?linkedEventId=${encodeURIComponent(item.eventId)}`
  }
  if (item.link) return item.link
  return item.type.startsWith('event_') || item.eventId ? '/calendar' : null
}
