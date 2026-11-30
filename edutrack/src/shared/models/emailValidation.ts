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
  invalidMessage = 'Email không đúng định dạng. Ví dụ: ten@example.com.',
  maxLengthLabel = 'Email',
): string | null => {
  const trimmed = value.trim()
  if (!trimmed) return null
  if (trimmed.length > EMAIL_MAX_LENGTH) {
    return `${maxLengthLabel} không được vượt quá ${EMAIL_MAX_LENGTH} ký tự.`
  }
  if (trimmed.includes('@') && !EMAIL_PATTERN.test(trimmed)) {
    return invalidMessage
  }
  return null
}
