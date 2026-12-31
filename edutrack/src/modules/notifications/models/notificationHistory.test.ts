import { describe, expect, it } from 'vitest'

import type { NotificationItem } from '@/modules/notifications/models/notification.types'
import { groupNotificationsByDay, notificationTarget } from '@/modules/notifications/models/notificationHistory'

const item = (overrides: Partial<NotificationItem>): NotificationItem => ({
  id: 'n', userId: 'u', type: 'system', title: 'T', message: 'M', isRead: false,
  createdAt: '', updatedAt: '', ...overrides,
})

describe('notificationHistory', () => {
  it('groups by local day and names today and yesterday', () => {
    const now = new Date(2027, 0, 1, 0, 30)
    const days = groupNotificationsByDay([
      item({ id: 'a', createdAt: new Date(2027, 0, 1, 0, 10).toISOString() }),
      item({ id: 'b', createdAt: new Date(2026, 11, 31, 23, 50).toISOString() }),
      item({ id: 'c', createdAt: new Date(2026, 11, 31, 8).toISOString() }),
      item({ id: 'd', createdAt: new Date(2026, 11, 30, 8).toISOString() }),
    ], now)
    expect(days.map((day) => [day.relative, day.items.map((entry) => entry.id)])).toEqual([
      ['today', ['a']],
      ['yesterday', ['b', 'c']],
      [null, ['d']],
    ])
  })

  it('opens the right screen for each notification', () => {
    expect(notificationTarget(item({ type: 'event_invitation', eventId: 'e 1', link: '/calendar' }))).toBe('/calendar?linkedEventId=e%201')
    expect(notificationTarget(item({ link: '/notes/n1' }))).toBe('/notes/n1')
    expect(notificationTarget(item({ type: 'event_update' }))).toBe('/calendar')
    expect(notificationTarget(item({}))).toBeNull()
  })
})
