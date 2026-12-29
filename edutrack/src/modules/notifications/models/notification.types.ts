export type NotificationType =
  | 'event_invitation'
  | 'event_reminder'
  | 'event_update'
  | 'event_response'
  | 'calendar_shared'
  | 'event_join_request'
  | 'event_join_response'
  | 'chat_mention'
  | 'friend_request'
  | 'group_invitation'
  | 'system'

export interface NotificationItem {
  id: string
  userId: string
  type: NotificationType
  title: string
  message: string
  link?: string
  isRead: boolean
  eventId?: string | null
  metadata?: {
    status?: 'pending' | 'accepted' | 'declined' | 'approved' | 'rejected'
    requestId?: string
    startDate?: string
    location?: string
    [key: string]: unknown
  }
  createdAt: string
  updatedAt: string
}
