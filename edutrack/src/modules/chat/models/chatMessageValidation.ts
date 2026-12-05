export const CHAT_MESSAGE_TEXT_MAX_LENGTH = 5_000
export const CHAT_MESSAGE_RECALL_WINDOW_HOURS = 12
export const CHAT_MESSAGE_RECALL_WINDOW_MS = CHAT_MESSAGE_RECALL_WINDOW_HOURS * 60 * 60 * 1_000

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

export const validateChatMessageContent = (value: string): string | null => {
  const content = value.trim()
  if (!content) return 'Vui lòng nhập nội dung tin nhắn.'
  return validateChatMessageDraft(content)
}
