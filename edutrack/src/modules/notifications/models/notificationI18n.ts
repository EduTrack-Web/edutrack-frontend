import type { InterfaceLanguage, TranslationParameters } from '@/modules/i18n/models/i18n.types'
import type { TranslationKey } from '@/modules/i18n/services/translator'
import type { NotificationItem } from '@/modules/notifications/models/notification.types'

type TranslatorFn = (key: TranslationKey, params?: TranslationParameters) => string

const extractAfterColon = (text: string): string => {
  const idx = text.indexOf(':')
  return idx >= 0 ? text.slice(idx + 1).trim() : text
}

export const formatNotificationTimeAgo = (
  dateStr: string,
  language: InterfaceLanguage,
  t: TranslatorFn,
): string => {
  const diffMs = Date.now() - new Date(dateStr).getTime()
  const diffSec = Math.max(0, Math.floor(diffMs / 1000))
  if (diffSec < 60) return t('notifications.time.justNow')
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return t('notifications.time.minutesAgo', { count: diffMin })
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return t('notifications.time.hoursAgo', { count: diffHours })
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return t('notifications.time.daysAgo', { count: diffDays })
  return new Date(dateStr).toLocaleDateString(language === 'EN' ? 'en-US' : 'vi-VN', {
    day: '2-digit',
    month: '2-digit',
  })
}

const NOTE_PERMISSION_EN: Record<string, string> = { xem: 'view', 'nhận xét': 'comment', 'chỉnh sửa': 'edit' }

export const localizeNotification = (
  item: NotificationItem,
  language: InterfaceLanguage,
  t: TranslatorFn,
): { title: string; message: string } => {
  if (language === 'VI') {
    return { title: item.title, message: item.message }
  }

  const subject = extractAfterColon(item.title)

  switch (item.type) {
    case 'event_invitation':
      return {
        title: t('notifications.item.invitationTitle', { event: subject }),
        message: item.message.includes('mời bạn tham gia')
          ? t('notifications.item.invitationFallback', { event: subject })
          : item.message,
      }
    case 'event_response':
      return {
        title: t('notifications.item.responseTitle', { event: subject }),
        message: item.message
          .replace(' đã chấp nhận lời mời tham gia sự kiện ', ' accepted the invitation to ')
          .replace(' đã từ chối lời mời tham gia sự kiện ', ' declined the invitation to '),
      }
    case 'event_reminder':
      return {
        title: item.title.startsWith('Nhắc nhở hạn chót:')
          ? `Deadline reminder: ${subject}`
          : t('notifications.item.reminderTitle', { event: subject }),
        message: item.message.includes('sắp diễn ra')
          ? t('notifications.item.reminderFallback', { event: subject })
          : item.message.includes('sắp đến hạn chót')
            ? `Task "${subject}" deadline is coming up.`
            : item.message,
      }
    case 'event_update':
      if (item.title.startsWith('Sự kiện đã bị hủy:')) {
        return {
          title: t('notifications.item.cancelTitle', { event: subject }),
          message: t('notifications.item.cancelFallback', { event: subject }),
        }
      }
      return {
        title: t('notifications.item.updateTitle', { event: subject }),
        message: t('notifications.item.updateFallback', { event: subject }),
      }
    case 'event_join_request':
      return {
        title: t('notifications.item.joinRequestTitle', { event: subject }),
        message: item.message.replace(
          ' đã yêu cầu tham gia sự kiện ',
          ' requested to join ',
        ),
      }
    case 'event_join_response':
      return {
        title: t('notifications.item.joinResponseTitle', { event: subject }),
        message: item.message
          .replace('đã được chấp nhận', 'was approved')
          .replace('đã bị từ chối', 'was rejected'),
      }
    case 'friend_request':
      return {
        title: t('notifications.item.friendRequestTitle', { name: subject }),
        message: t('notifications.item.friendRequestMessage', {
          name: String(item.metadata?.senderName ?? subject),
          username: String(item.metadata?.senderUsername ?? ''),
        }),
      }
    case 'group_invitation':
      return {
        title: t('notifications.item.groupInvitationTitle', { group: subject }),
        message: t('notifications.item.groupInvitationMessage', {
          name: String(item.metadata?.senderName ?? ''),
          group: subject,
        }),
      }
    case 'calendar_shared':
      return {
        title: t('notifications.item.calendarSharedTitle', { calendar: subject }),
        message: item.message
          .replace(' đã chia sẻ lịch ', ' shared calendar ')
          .replace(' với bạn.', ' with you.'),
      }
    default:
      return {
        title: item.title
          .replace(/^Nhắc đến bạn trong\s+/i, 'Mentioned you in ')
          .replace(/^Yêu cầu quyền truy cập ghi chú:/i, 'Note access request:')
          .replace(/^Yêu cầu quyền (xem|nhận xét|chỉnh sửa) ghi chú$/i, 'Note access request')
          .replace(/^Yêu cầu truy cập ghi chú đã được chấp nhận$/i, 'Note access request approved')
          .replace(/^Yêu cầu truy cập ghi chú bị từ chối$/i, 'Note access request declined')
          .replace(/^Phản hồi yêu cầu truy cập ghi chú:/i, 'Note access update:')
          .replace(/^Chia sẻ ghi chú:/i, 'Shared note:')
          .replace(/^Chia sẻ danh mục:/i, 'Shared folder:')
          .replace(/^Ghi chú được chuyển vào thùng rác$/i, 'Note moved to trash')
          .replace(/^Ghi chú được khôi phục$/i, 'Note restored')
          .replace(/^Bình luận mới:/i, 'New comment:'),
        message: item.message
          .replace(' đã nhắc đến bạn trong ', ' mentioned you in ')
          .replace(' đã chia sẻ ghi chú ', ' shared note ')
          .replace(' đã chia sẻ danh mục ', ' shared folder ')
          .replace(/ đã chuyển ghi chú (".*") của bạn vào thùng rác\./, ' moved your note $1 to trash.')
          .replace(/ đã chuyển (\d+) ghi chú của bạn vào thùng rác\. Bạn có thể khôi phục trong 30 ngày\.$/, ' moved $1 of your notes to trash. You can restore them within 30 days.')
          .replace(/ Bạn có thể khôi phục trong 30 ngày\.$/, ' You can restore it within 30 days.')
          .replace(/ đã khôi phục ghi chú (".*") của bạn từ thùng rác\.$/, ' restored your note $1 from trash.')
          .replace(' với bạn.', ' with you.')
          .replace(/ yêu cầu quyền (xem|nhận xét|chỉnh sửa) cho ghi chú /, (_match, level: string) =>
            ` requested ${NOTE_PERMISSION_EN[level]} access to note `)
          .replace(/^Bạn đã được cấp quyền (xem|nhận xét|chỉnh sửa) cho ghi chú /, (_match, level: string) =>
            `You were given ${NOTE_PERMISSION_EN[level]} access to note `)
          .replace(/^Yêu cầu quyền truy cập ghi chú (".*") đã bị từ chối\.$/, 'Your request to access note $1 was declined.')
          .replace(' đã yêu cầu quyền ', ' requested ')
          .replace(' cho ghi chú ', ' access to note '),
      }
  }
}
