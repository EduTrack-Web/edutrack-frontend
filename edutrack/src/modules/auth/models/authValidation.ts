import type { InterfaceLanguage } from '@/modules/i18n/models/i18n.types'
import { translate } from '@/modules/i18n/services/translator'
import {
  getPasswordMismatchMessage,
  getPasswordRuleMessage,
  isValidPasswordFormat,
} from '@/shared/models/credentialValidation'
import { isValidEmailFormat } from '@/shared/models/emailValidation'

export type FieldErrors = Readonly<Record<string, string>>

export function validateLogin(
  identifier: string,
  password: string,
  language: InterfaceLanguage = 'VI',
): FieldErrors {
  const errors: Record<string, string> = {}
  if (!identifier.trim()) errors.identifier = translate(language, 'auth.validation.requiredIdentifier')
  if (!password) errors.password = translate(language, 'auth.validation.requiredPassword')
  return errors
}

export function validateRegistration(
  form: {
    fullName: string
    email: string
    password: string
    confirmPassword: string
  },
  language: InterfaceLanguage = 'VI',
): FieldErrors {
  const errors: Record<string, string> = {}
  const fullName = form.fullName.trim()
  const email = form.email.trim()

  if (!fullName) errors.fullName = translate(language, 'auth.validation.requiredFullName')
  else if (fullName.length < 2 || fullName.length > 50) {
    errors.fullName = translate(language, 'auth.validation.fullNameLength')
  }

  if (!email) errors.email = translate(language, 'auth.validation.requiredEmail')
  else if (!isValidEmailFormat(email)) errors.email = translate(language, 'auth.validation.invalidEmail')

  if (!form.password) errors.password = translate(language, 'auth.validation.requiredPassword')
  else if (!isValidPasswordFormat(form.password)) errors.password = getPasswordRuleMessage(language)

  if (!form.confirmPassword) {
    errors.confirmPassword = translate(language, 'auth.validation.requiredConfirmPassword')
  } else if (form.password !== form.confirmPassword) {
    errors.confirmPassword = getPasswordMismatchMessage(language)
  }
  return errors
}

export function validateEmail(emailInput: string, language: InterfaceLanguage = 'VI'): FieldErrors {
  const email = emailInput.trim()
  if (!email) return { email: translate(language, 'auth.validation.requiredEmail') }
  if (!isValidEmailFormat(email)) return { email: translate(language, 'auth.validation.invalidEmail') }
  return {}
}

export function validateOtp(code: string, language: InterfaceLanguage = 'VI'): FieldErrors {
  return /^\d{6}$/.test(code) ? {} : { otp: translate(language, 'auth.validation.otpFormat') }
}

export function validatePasswordReset(
  code: string,
  password: string,
  confirmPassword: string,
  language: InterfaceLanguage = 'VI',
): FieldErrors {
  const errors: Record<string, string> = { ...validateOtp(code, language) }
  if (!password) errors.newPassword = translate(language, 'auth.validation.requiredNewPassword')
  else if (!isValidPasswordFormat(password)) errors.newPassword = getPasswordRuleMessage(language)
  if (!confirmPassword) {
    errors.confirmPassword = translate(language, 'auth.validation.requiredConfirmPassword')
  } else if (password !== confirmPassword) {
    errors.confirmPassword = getPasswordMismatchMessage(language)
  }
  return errors
}
