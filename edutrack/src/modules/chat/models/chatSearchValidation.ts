import { isValidUsernameFormat } from '@/shared/models/credentialValidation'
import { EMAIL_MAX_LENGTH, EMAIL_PATTERN } from '@/shared/models/emailValidation'

export const CHAT_SEARCH_QUERY_MAX_LENGTH = EMAIL_MAX_LENGTH

export interface ChatSearchValidationResult {
  query: string
  error: string | null
  canSearchAccount: boolean
}

export const validateChatSearchQuery = (value: string): ChatSearchValidationResult => {
  const query = value.trim()
  if (!query) return { query, error: null, canSearchAccount: false }
  if (query.length > CHAT_SEARCH_QUERY_MAX_LENGTH) {
    return {
      query,
      error: `Từ khóa không được vượt quá ${CHAT_SEARCH_QUERY_MAX_LENGTH} ký tự.`,
      canSearchAccount: false,
    }
  }
  if (query.includes('@')) {
    return EMAIL_PATTERN.test(query)
      ? { query, error: null, canSearchAccount: true }
      : {
        query,
        error: 'Email không đúng định dạng. Ví dụ: ten@example.com.',
        canSearchAccount: false,
      }
  }
  return {
    query,
    error: null,
    canSearchAccount: isValidUsernameFormat(query),
  }
}
