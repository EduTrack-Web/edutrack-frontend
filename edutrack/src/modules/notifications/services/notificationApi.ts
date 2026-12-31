import { request } from '@/shared/api/httpClient'
import type { ApiSuccess } from '@/modules/auth/models/AuthUser'
import type { NotificationItem } from '../models/notification.types'
import type { NotificationTab, NotificationUnreadCounts } from '../models/notificationHistory'

const groupOf = (tab: NotificationTab) => (tab === 'all' ? undefined : tab)

export const notificationApi = {
  getNotifications: () =>
    request<ApiSuccess<{ notifications: NotificationItem[]; unreadCount: number }>>('/notifications'),

  getHistory: ({ tab, unreadOnly, before, limit }: { tab: NotificationTab; unreadOnly: boolean; before?: string; limit?: number }) => {
    const query = new URLSearchParams()
    if (tab !== 'all') query.set('group', tab)
    if (unreadOnly) query.set('unread', 'true')
    if (before) query.set('before', before)
    if (limit) query.set('limit', String(limit))
    return request<ApiSuccess<{
      notifications: NotificationItem[]
      nextCursor: string | null
      unreadCounts: NotificationUnreadCounts
    }>>(`/notifications/history?${query}`)
  },

  setReadState: (notificationIds: string[], isRead: boolean) =>
    request<ApiSuccess<null>>('/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ notificationIds, isRead }),
    }),

  markTabAsRead: (tab: NotificationTab) =>
    request<ApiSuccess<null>>('/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ isRead: true, group: groupOf(tab) }),
    }),

  deleteMany: (notificationIds: string[]) =>
    request<ApiSuccess<{ deletedCount: number }>>('/notifications/delete', {
      method: 'POST',
      body: JSON.stringify({ notificationIds }),
    }),

  deleteRead: (tab: NotificationTab) =>
    request<ApiSuccess<{ deletedCount: number }>>(`/notifications/read${tab === 'all' ? '' : `?group=${tab}`}`, {
      method: 'DELETE',
    }),

  markAsRead: (notificationId: string) =>
    request<ApiSuccess<{ notification: NotificationItem }>>(`/notifications/${notificationId}`, {
      method: 'PATCH',
      body: JSON.stringify({ isRead: true }),
    }),

  markAllAsRead: () =>
    request<ApiSuccess<null>>('/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ isRead: true }),
    }),

  deleteNotification: (notificationId: string) =>
    request<ApiSuccess<null>>(`/notifications/${notificationId}`, {
      method: 'DELETE',
    }),
}
