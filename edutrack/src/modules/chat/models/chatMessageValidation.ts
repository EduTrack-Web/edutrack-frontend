export const CHAT_MESSAGE_TEXT_MAX_LENGTH = 5_000
export const CHAT_ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024
export const CHAT_ATTACHMENT_ACCEPT = 'image/*,.pdf,.docx,.pptx'
export const CHAT_MESSAGE_RECALL_WINDOW_HOURS = 12
export const CHAT_MESSAGE_RECALL_WINDOW_MS = CHAT_MESSAGE_RECALL_WINDOW_HOURS * 60 * 60 * 1_000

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

export const canSubmitChatMessage = (value: string): boolean => value.trim().length > 0

export const isWithinChatRecallWindow = (createdAt: string, nowMs = Date.now()): boolean => {
  const sentAtMs = Date.parse(createdAt)
  if (Number.isNaN(sentAtMs)) return false
  return nowMs - sentAtMs <= CHAT_MESSAGE_RECALL_WINDOW_MS
}

export const splitChatMessageIntoChunks = (
  value: string,
  maxLength = CHAT_MESSAGE_TEXT_MAX_LENGTH,
): string[] => {
  const trimmed = value.trim()
  if (!trimmed) return []

  const chars = Array.from(trimmed)
  if (chars.length <= maxLength) return [trimmed]

  const chunks: string[] = []
  let start = 0

  while (start < chars.length) {
    while (start < chars.length && /\s/u.test(chars[start]!)) {
      start += 1
    }
    if (start >= chars.length) break

    const remaining = chars.length - start
    if (remaining <= maxLength) {
      const tail = chars.slice(start).join('').trimEnd()
      if (tail) chunks.push(tail)
      break
    }

    const hardEnd = start + maxLength
    const minPreferredBreak = start + Math.floor(maxLength * 0.5)
    let splitAt = -1

    for (let idx = hardEnd - 1; idx >= minPreferredBreak; idx -= 1) {
      if (chars[idx] === '\n') {
        splitAt = idx
        break
      }
    }

    if (splitAt === -1) {
      for (let idx = hardEnd - 1; idx >= minPreferredBreak; idx -= 1) {
        if (/\s/u.test(chars[idx]!)) {
          splitAt = idx
          break
        }
      }
    }

    if (splitAt === -1) {
      splitAt = hardEnd
    }

    const piece = chars.slice(start, splitAt).join('').trimEnd()
    if (piece) {
      chunks.push(piece)
      start = splitAt
    } else {
      const fallback = chars.slice(start, hardEnd).join('').trim()
      if (fallback) chunks.push(fallback)
      start = hardEnd
    }
  }

  return chunks
}

export const validateChatMessageDraft = (value: string): string | null => {
  const content = value.trim()
  if (content && countChatMessageCharacters(content) > CHAT_MESSAGE_TEXT_MAX_LENGTH) {
    return `Nội dung tin nhắn không được vượt quá ${CHAT_MESSAGE_TEXT_MAX_LENGTH.toLocaleString('vi-VN')} ký tự.`
  }
  return null
}

export const validateChatMessageContent = (value: string, hasAttachment = false): string | null => {
  const content = value.trim()
  if (!content && !hasAttachment) return 'Vui lòng nhập nội dung tin nhắn.'
  return validateChatMessageDraft(content)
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
