import type { InterfaceLanguage } from '@/modules/i18n/models/i18n.types'
import { translate } from '@/modules/i18n/services/translator'

export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])\S{8,64}$/
export const PASSWORD_RULE_MESSAGE =
  'Mật khẩu phải dài 8–64 ký tự, có chữ hoa, chữ thường, số, ký tự đặc biệt và không có khoảng trắng.'
export const PASSWORD_MISMATCH_MESSAGE = 'Mật khẩu xác nhận không khớp.'

export const getPasswordRuleMessage = (language: InterfaceLanguage = 'VI'): string =>
  translate(language, 'common.validation.passwordRule')

export const getPasswordMismatchMessage = (language: InterfaceLanguage = 'VI'): string =>
  translate(language, 'common.validation.passwordMismatch')

export const USERNAME_REGEX = /^[a-z0-9_-]{3,30}$/

export const isValidPasswordFormat = (password: string): boolean => PASSWORD_PATTERN.test(password)

export const isValidUsernameFormat = (username: string): boolean =>
  USERNAME_REGEX.test(username.trim().toLocaleLowerCase('vi'))
