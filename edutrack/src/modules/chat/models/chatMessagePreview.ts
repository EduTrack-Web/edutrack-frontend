import type { ChatAttachmentPreview } from '@/modules/chat/models/chat.types'
import { extractSharedLinks } from '@/modules/chat/models/chatGroupInteraction'
import type { TranslationKey } from '@/modules/i18n/services/translator'

const POLL_PREFIX = '[Bình chọn] '

// Đổi nội dung tin nhắn thành dòng xem trước có biểu tượng.
export const formatChatPreview = (
  content: string,
  attachment: ChatAttachmentPreview | undefined,
  t: (key: TranslationKey) => string,
): string => {
  const text = content.replace(/\s+/g, ' ').trim()
  if (attachment?.kind === 'image') return `🖼️ ${text || t('chat.preview.image')}`
  if (attachment) return `📎 ${text || `${t('chat.preview.file')}: ${attachment.originalName}`}`
  if (text.startsWith(POLL_PREFIX)) return `📊 ${t('chat.preview.poll')}: ${text.slice(POLL_PREFIX.length)}`
  const { eventPath, notePath, remainingText } = extractSharedLinks(content)
  if (eventPath || notePath) {
    const label = t(eventPath ? 'chat.preview.event' : 'chat.preview.note')
    const title = remainingText.replace(/\s+/g, ' ').trim()
    return `${eventPath ? '📅' : '📝'} ${title ? `${label}: ${title}` : label}`
  }
  return /https?:\/\//.test(text) ? `🔗 ${text}` : text
}
