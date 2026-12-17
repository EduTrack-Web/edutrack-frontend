import { interfaceLocale, translate, type InterfaceLanguage } from '@/modules/i18n/services/translator'

export const CHAT_MESSAGE_TEXT_MAX_LENGTH = 5_000
export const CHAT_ATTACHMENT_MAX_COUNT = 10
export const CHAT_ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024
export const CHAT_ATTACHMENT_MAX_TOTAL_BYTES = 50 * 1024 * 1024
export const CHAT_ATTACHMENT_ACCEPT = 'image/*,.pdf,.docx,.pptx'
export const CHAT_MESSAGE_RECALL_WINDOW_HOURS = 12
export const CHAT_MESSAGE_RECALL_WINDOW_MS = CHAT_MESSAGE_RECALL_WINDOW_HOURS * 60 * 60 * 1_000

interface AllowedClientExtensionRule {
  acceptedMimeTypes: readonly string[]
  requireExplicitMime: boolean
}

const ALLOWED_ATTACHMENT_RULES: Readonly<Record<string, AllowedClientExtensionRule>> = {
  '.jpg': { acceptedMimeTypes: ['image/jpeg', 'image/pjpeg'], requireExplicitMime: true },
  '.jpeg': { acceptedMimeTypes: ['image/jpeg', 'image/pjpeg'], requireExplicitMime: true },
  '.png': { acceptedMimeTypes: ['image/png'], requireExplicitMime: true },
  '.webp': { acceptedMimeTypes: ['image/webp'], requireExplicitMime: true },
  '.gif': { acceptedMimeTypes: ['image/gif'], requireExplicitMime: true },
  '.pdf': { acceptedMimeTypes: ['application/pdf'], requireExplicitMime: true },
  '.docx': {
    acceptedMimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    requireExplicitMime: false,
  },
  '.pptx': {
    acceptedMimeTypes: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
    requireExplicitMime: false,
  },
}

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

export const validateChatMessageDraft = (
  value: string,
  language: InterfaceLanguage = 'VI',
): string | null => {
  const content = value.trim()
  if (content && countChatMessageCharacters(content) > CHAT_MESSAGE_TEXT_MAX_LENGTH) {
    return translate(language, 'chat.validation.messageMax', {
      max: CHAT_MESSAGE_TEXT_MAX_LENGTH.toLocaleString(interfaceLocale(language)),
    })
  }
  return null
}

export const validateChatMessageContent = (
  value: string,
  hasAttachment = false,
  language: InterfaceLanguage = 'VI',
): string | null => {
  const content = value.trim()
  if (!content && !hasAttachment) {
    return translate(language, 'chat.validation.messageRequired')
  }
  return validateChatMessageDraft(content, language)
}

export const validateChatAttachment = (
  file: File,
  language: InterfaceLanguage = 'VI',
): string | null => {
  if (file.size <= 0) {
    return translate(language, 'chat.validation.attachmentEmpty')
  }
  if (file.size > CHAT_ATTACHMENT_MAX_BYTES) {
    return translate(language, 'chat.validation.attachmentMaxSize')
  }
  const dotIndex = file.name.lastIndexOf('.')
  const ext = dotIndex >= 0 ? file.name.slice(dotIndex).toLowerCase() : ''
  const rule = ALLOWED_ATTACHMENT_RULES[ext]
  if (!rule) {
    return translate(language, 'chat.validation.attachmentInvalidType')
  }
  const normalizedMime = file.type.trim().toLowerCase()
  const isFallbackBinaryMime = !normalizedMime || normalizedMime === 'application/octet-stream'
  const isMimeValid = rule.requireExplicitMime
    ? rule.acceptedMimeTypes.includes(normalizedMime)
    : isFallbackBinaryMime || rule.acceptedMimeTypes.includes(normalizedMime)
  if (!isMimeValid) {
    return translate(language, 'chat.validation.attachmentInvalidType')
  }
  return null
}

export const validateChatAttachmentsBatch = (
  files: readonly File[],
  language: InterfaceLanguage = 'VI',
): string | null => {
  if (files.length > CHAT_ATTACHMENT_MAX_COUNT) {
    return translate(language, 'chat.validation.attachmentMaxCount', {
      max: CHAT_ATTACHMENT_MAX_COUNT,
    })
  }
  let totalBytes = 0
  for (const file of files) {
    const fileError = validateChatAttachment(file, language)
    if (fileError) return fileError
    totalBytes += file.size
  }
  if (totalBytes > CHAT_ATTACHMENT_MAX_TOTAL_BYTES) {
    return translate(language, 'chat.validation.attachmentMaxTotalSize')
  }
  return null
}
