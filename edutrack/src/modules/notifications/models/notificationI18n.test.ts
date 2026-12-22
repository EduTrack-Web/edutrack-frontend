import { describe, expect, it } from 'vitest'

import { translate } from '@/modules/i18n/services/translator'
import {
  formatNotificationTimeAgo,
  localizeNotification,
} from '@/modules/notifications/models/notificationI18n'
import type { NotificationItem } from '@/modules/notifications/models/notification.types'

const makeNotif = (overrides: Partial<NotificationItem> = {}): NotificationItem => ({
  id: 'n-1',
  userId: 'u-1',
  type: 'event_invitation',
  title: 'Lời mời tham gia sự kiện: Họp nhóm đồ án',
  message: 'Nguyễn Văn A đã mời bạn tham gia sự kiện "Họp nhóm đồ án".',
  link: '/calendar',
  isRead: false,
  eventId: 'ev-1',
  metadata: {},
  createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  updatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  ...overrides,
})

describe('notificationI18n', () => {
  it('translates notification title and message to English while preserving Vietnamese', () => {
    const item = makeNotif()
    const vi = localizeNotification(item, 'VI', (k, p) => translate('VI', k, p))
    expect(vi.title).toBe('Lời mời tham gia sự kiện: Họp nhóm đồ án')

    const en = localizeNotification(item, 'EN', (k, p) => translate('EN', k, p))
    expect(en.title).toBe('Event invitation: Họp nhóm đồ án')
    expect(en.message).toBe('You were invited to "Họp nhóm đồ án".')
  })

  it('formats relative notification timestamps per language', () => {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()
    expect(
      formatNotificationTimeAgo(fiveMinutesAgo, 'VI', (k, p) => translate('VI', k, p)),
    ).toBe('5 phút trước')
    expect(
      formatNotificationTimeAgo(fiveMinutesAgo, 'EN', (k, p) => translate('EN', k, p)),
    ).toBe('5m ago')
  })

  it('localizes task deadline reminders, shared calendars, and mentions to English', () => {
    const deadlineItem = makeNotif({
      type: 'event_reminder',
      title: 'Nhắc nhở hạn chót: Nộp báo cáo',
      message: 'Nhiệm vụ "Nộp báo cáo" sắp đến hạn chót sau 30 phút.',
    })
    const enDeadline = localizeNotification(deadlineItem, 'EN', (k, p) => translate('EN', k, p))
    expect(enDeadline.title).toBe('Deadline reminder: Nộp báo cáo')
    expect(enDeadline.message).toBe('Task "Nộp báo cáo" deadline is coming up.')

    const calShareItem = makeNotif({
      type: 'calendar_shared',
      title: 'Chia sẻ lịch: Lịch học',
      message: 'Minh đã chia sẻ lịch "Lịch học" với bạn.',
    })
    const enShare = localizeNotification(calShareItem, 'EN', (k, p) => translate('EN', k, p))
    expect(enShare.title).toBe('Calendar shared: Lịch học')
    expect(enShare.message).toBe('Minh shared calendar "Lịch học" with you.')
  })
})
