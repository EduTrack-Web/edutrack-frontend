import type { InterfaceLanguage } from '@/modules/i18n/models/i18n.types'
import { translate } from '@/modules/i18n/services/translator'

export const EMAIL_MAX_LENGTH = 254
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const isValidEmailFormat = (value: string): boolean => {
  const trimmed = value.trim()
  return trimmed.length > 0 && trimmed.length <= EMAIL_MAX_LENGTH && EMAIL_PATTERN.test(trimmed)
}

/**
 * Validate email format while the user is typing.
 * Only reports an error once '@' is typed or max length is exceeded.
 */
export const validateEmailWhileTyping = (
  value: string,
  invalidMessage?: string,
  maxLengthLabel?: string,
  language: InterfaceLanguage = 'VI',
): string | null => {
  const trimmed = value.trim()
  if (!trimmed) return null
  if (trimmed.length > EMAIL_MAX_LENGTH) {
    return translate(language, 'common.validation.emailMaxLength', {
      label: maxLengthLabel ?? translate(language, 'common.validation.emailDefaultLabel'),
      max: EMAIL_MAX_LENGTH,
    })
  }
  if (trimmed.includes('@') && !EMAIL_PATTERN.test(trimmed)) {
    return invalidMessage ?? translate(language, 'common.validation.emailInvalid')
  }
  return null
}
