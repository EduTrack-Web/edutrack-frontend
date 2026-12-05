export const CHAT_MESSAGE_TEXT_MAX_LENGTH = 5_000
export const CHAT_ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024
export const CHAT_ATTACHMENT_ACCEPT = 'image/*,.pdf,.docx,.pptx'

const ALLOWED_ATTACHMENT_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.pdf',
  '.docx',
  '.pptx',
])

export const countChatMessageCharacters = (value: string): number => Array.from(value).length

export const validateChatMessageContent = (value: string, hasAttachment = false): string | null => {
  const content = value.trim()
  if (!content && !hasAttachment) return 'Vui lòng nhập nội dung tin nhắn.'
  if (countChatMessageCharacters(content) > CHAT_MESSAGE_TEXT_MAX_LENGTH) {
    return `Nội dung tin nhắn không được vượt quá ${CHAT_MESSAGE_TEXT_MAX_LENGTH.toLocaleString('vi-VN')} ký tự.`
  }
  return null
}

export const validateChatAttachment = (file: File): string | null => {
  if (file.size <= 0) {
    return 'Tệp đính kèm rỗng hoặc không hợp lệ.'
  }
  if (file.size > CHAT_ATTACHMENT_MAX_BYTES) {
    return 'Dung lượng tệp không được vượt quá 25MB.'
  }
  const dotIndex = file.name.lastIndexOf('.')
  const ext = dotIndex >= 0 ? file.name.slice(dotIndex).toLowerCase() : ''
  if (!ALLOWED_ATTACHMENT_EXTENSIONS.has(ext)) {
    return 'Định dạng tệp không được hỗ trợ. Chỉ chấp nhận hình ảnh, PDF, DOCX hoặc PPTX.'
  }
  return null
}
