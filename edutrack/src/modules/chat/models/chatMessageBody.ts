import { extractSharedLinks } from '@/modules/chat/models/chatGroupInteraction'
import {
  extractShareTokenFromEventPath,
  type SharedEventConflictHint,
} from '@/modules/chat/models/chatSharedEventConflict'

interface MessageBodySource {
  content: string
  poll?: { question: string }
  groupInvitation?: unknown
}

export interface ChatMessageBody {
  text: string
  cardTitle?: string
  eventPath?: string
  notePath?: string
  eventHint?: SharedEventConflictHint
}

// Tin do nút chia sẻ tạo có dạng "tiêu đề + đường dẫn": tiêu đề đưa vào thẻ, không lặp thành bong bóng chữ.
export const resolveChatMessageBody = (
  { content, poll, groupInvitation }: MessageBodySource,
  hints?: Readonly<Record<string, SharedEventConflictHint>>,
): ChatMessageBody => {
  if (groupInvitation) return { text: '' }
  const { eventPath, notePath, remainingText } = extractSharedLinks(content)
  if (poll && remainingText === poll.question) return { text: '' }
  const token = extractShareTokenFromEventPath(eventPath)
  const eventHint = token ? hints?.[token] : undefined
  const links = { eventPath, notePath, eventHint }
  const isSharedCard = Boolean(remainingText) && content.trim() === `${remainingText}\n${eventPath ?? notePath}`
  const eventTitle = eventHint?.status === 'unavailable' ? undefined : eventHint?.eventTitle?.trim()
  if (isSharedCard && (!eventTitle || eventTitle === remainingText)) {
    return { ...links, text: '', cardTitle: remainingText }
  }
  return { ...links, text: remainingText, ...(eventTitle ? { cardTitle: eventTitle } : {}) }
}
