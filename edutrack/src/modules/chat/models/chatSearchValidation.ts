import { translate, type InterfaceLanguage } from '@/modules/i18n/services/translator'
import { EMAIL_MAX_LENGTH, EMAIL_PATTERN } from '@/shared/models/emailValidation'

export const CHAT_SEARCH_QUERY_MAX_LENGTH = EMAIL_MAX_LENGTH
// Tên đăng nhập tự sinh trước đây dài tới 35 ký tự, cơ sở dữ liệu cho phép 40.
const SEARCHABLE_USERNAME_PATTERN = /^[a-z0-9_-]{3,40}$/i

export interface ChatSearchValidationResult {
  query: string
  error: string | null
  canSearchAccount: boolean
}

export const validateChatSearchQuery = (
  value: string,
  language: InterfaceLanguage = 'VI',
): ChatSearchValidationResult => {
  const query = value.trim()
  if (!query) return { query, error: null, canSearchAccount: false }
  if (query.length > CHAT_SEARCH_QUERY_MAX_LENGTH) {
    return {
      query,
      error: translate(language, 'chat.validation.searchQueryMax', {
        max: CHAT_SEARCH_QUERY_MAX_LENGTH,
      }),
      canSearchAccount: false,
    }
  }
  if (query.includes('@')) {
    return EMAIL_PATTERN.test(query)
      ? { query, error: null, canSearchAccount: true }
      : {
        query,
        error: translate(language, 'chat.validation.searchEmailFormat'),
        canSearchAccount: false,
      }
  }
  return {
    query,
    error: null,
    canSearchAccount: SEARCHABLE_USERNAME_PATTERN.test(query),
  }
}
