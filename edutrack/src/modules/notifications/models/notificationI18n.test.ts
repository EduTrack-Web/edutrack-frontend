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
    expect(
      formatNotificationTimeAgo(new Date(Date.now() - 10_000).toISOString(), 'EN', (k, p) => translate('EN', k, p)),
    ).toBe('Just now')
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString()
    expect(
      formatNotificationTimeAgo(fiveMinutesAgo, 'VI', (k, p) => translate('VI', k, p)),
    ).toBe('5 phút trước')
    expect(
      formatNotificationTimeAgo(fiveMinutesAgo, 'EN', (k, p) => translate('EN', k, p)),
    ).toBe('5m ago')
    expect(
      formatNotificationTimeAgo(new Date(Date.now() - 3 * 3600_000).toISOString(), 'EN', (k, p) => translate('EN', k, p)),
    ).toBe('3h ago')
    expect(
      formatNotificationTimeAgo(new Date(Date.now() - 2 * 86_400_000).toISOString(), 'EN', (k, p) => translate('EN', k, p)),
    ).toBe('2d ago')
    expect(
      formatNotificationTimeAgo('2026-01-15T08:00:00.000Z', 'EN', (k, p) => translate('EN', k, p)),
    ).toBeTruthy()
  })

  it('localizes task deadline reminders, responses, updates, join requests, shared calendars, and mentions to English', () => {
    const deadlineItem = makeNotif({
      type: 'event_reminder',
      title: 'Nhắc nhở hạn chót: Nộp báo cáo',
      message: 'Nhiệm vụ "Nộp báo cáo" sắp đến hạn chót sau 30 phút.',
    })
    const enDeadline = localizeNotification(deadlineItem, 'EN', (k, p) => translate('EN', k, p))
    expect(enDeadline.title).toBe('Deadline reminder: Nộp báo cáo')
    expect(enDeadline.message).toBe('Task "Nộp báo cáo" deadline is coming up.')

    const eventResponse = localizeNotification(
      makeNotif({
        type: 'event_response',
        title: 'Phản hồi lời mời: Họp tuần',
        message: 'Lan đã chấp nhận lời mời tham gia sự kiện Họp tuần.',
      }),
      'EN',
      (k, p) => translate('EN', k, p),
    )
    expect(eventResponse.message).toContain('accepted the invitation')

    const eventUpdate = localizeNotification(
      makeNotif({ type: 'event_update', title: 'Cập nhật sự kiện: Họp tuần', message: 'Thay đổi giờ' }),
      'EN',
      (k, p) => translate('EN', k, p),
    )
    expect(eventUpdate.title).toContain('Họp tuần')

    const joinReq = localizeNotification(
      makeNotif({ type: 'event_join_request', title: 'Yêu cầu tham gia: CLB', message: 'An đã yêu cầu tham gia sự kiện CLB' }),
      'EN',
      (k, p) => translate('EN', k, p),
    )
    expect(joinReq.message).toContain('requested to join')

    const joinRes = localizeNotification(
      makeNotif({ type: 'event_join_response', title: 'Phản hồi tham gia: CLB', message: 'Yêu cầu đã được chấp nhận' }),
      'EN',
      (k, p) => translate('EN', k, p),
    )
    expect(joinRes.message).toContain('was approved')

    const calShareItem = makeNotif({
      type: 'calendar_shared',
      title: 'Chia sẻ lịch: Lịch học',
      message: 'Minh đã chia sẻ lịch "Lịch học" với bạn.',
    })
    const enShare = localizeNotification(calShareItem, 'EN', (k, p) => translate('EN', k, p))
    expect(enShare.title).toBe('Calendar shared: Lịch học')
    expect(enShare.message).toBe('Minh shared calendar "Lịch học" with you.')

    const noteNotif = (title: string, message: string) => localizeNotification(
      makeNotif({ type: 'system', title, message }),
      'EN',
      (k, p) => translate('EN', k, p),
    )
    expect(noteNotif('Yêu cầu quyền xem ghi chú', 'Trần An yêu cầu quyền xem cho ghi chú "Đề cương".')).toEqual({
      title: 'Note access request',
      message: 'Trần An requested view access to note "Đề cương".',
    })
    expect(noteNotif('Yêu cầu truy cập ghi chú đã được chấp nhận', 'Bạn đã được cấp quyền chỉnh sửa cho ghi chú "Đề cương".')).toEqual({
      title: 'Note access request approved',
      message: 'You were given edit access to note "Đề cương".',
    })
    expect(noteNotif('Yêu cầu truy cập ghi chú bị từ chối', 'Yêu cầu quyền truy cập ghi chú "Đề cương" đã bị từ chối.')).toEqual({
      title: 'Note access request declined',
      message: 'Your request to access note "Đề cương" was declined.',
    })

    const friendRequest = localizeNotification(
      makeNotif({
        type: 'friend_request',
        title: 'Lời mời kết bạn: Trần An',
        message: 'Trần An (@tran-an) đã gửi cho bạn lời mời kết bạn.',
        metadata: { senderName: 'Trần An', senderUsername: 'tran-an' },
      }),
      'EN',
      (k, p) => translate('EN', k, p),
    )
    expect(friendRequest).toEqual({
      title: 'Friend request: Trần An',
      message: 'Trần An (@tran-an) sent you a friend request.',
    })

    const groupInvitation = localizeNotification(
      makeNotif({
        type: 'group_invitation',
        title: 'Lời mời vào nhóm: Nhóm: đồ án',
        message: 'Trần An đã mời bạn tham gia nhóm "Nhóm: đồ án".',
        metadata: { senderName: 'Trần An' },
      }),
      'EN',
      (k, p) => translate('EN', k, p),
    )
    expect(groupInvitation).toEqual({
      title: 'Group invitation: Nhóm: đồ án',
      message: 'Trần An invited you to join the group "Nhóm: đồ án".',
    })

    const mentionItem = localizeNotification(
      makeNotif({ type: 'chat_mention' as NotificationItem['type'], title: 'Nhắc đến bạn trong Nhóm 1', message: '@an xem giúp' }),
      'EN',
      (k, p) => translate('EN', k, p),
    )
    expect(mentionItem.title).toBe('Mentioned you in Nhóm 1')

    for (const [title, message, expectedTitle, expectedMessage] of [
      ['Ghi chú được chuyển vào thùng rác', 'An đã chuyển ghi chú "Đề cương" của bạn vào thùng rác. Bạn có thể khôi phục trong 30 ngày.', 'Note moved to trash', 'An moved your note "Đề cương" to trash. You can restore it within 30 days.'],
      ['Ghi chú được chuyển vào thùng rác', 'An đã chuyển 3 ghi chú của bạn vào thùng rác. Bạn có thể khôi phục trong 30 ngày.', 'Note moved to trash', 'An moved 3 of your notes to trash. You can restore them within 30 days.'],
      ['Ghi chú được khôi phục', 'An đã khôi phục ghi chú "Đề cương" của bạn từ thùng rác.', 'Note restored', 'An restored your note "Đề cương" from trash.'],
    ] as const) {
      expect(localizeNotification(makeNotif({ type: 'system', title, message }), 'EN', (k, p) => translate('EN', k, p)))
        .toEqual({ title: expectedTitle, message: expectedMessage })
    }
  })
})
