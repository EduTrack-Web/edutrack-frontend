import type { InterfaceLanguage } from '@/modules/i18n/models/i18n.types'
import { translate } from '@/modules/i18n/services/translator'
import {
  getPasswordMismatchMessage,
  getPasswordRuleMessage,
  isValidPasswordFormat,
} from '@/shared/models/credentialValidation'

export const VIETNAMESE_ACCENT_REGEX = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/
export const VIETNAM_PHONE_REGEX = /^0[35789][0-9]{8}$/

export type AccountFieldErrors = Readonly<Record<string, string>>

export function validateUsernameFormat(
  username: string,
  language: InterfaceLanguage = 'VI',
): string | null {
  const trimmed = username.trim()
  if (!trimmed) {
    return translate(language, 'account.validation.usernameEmpty')
  }

  const hasSpace = /\s/.test(username)
  const hasAccent = VIETNAMESE_ACCENT_REGEX.test(username)

  if (hasSpace && hasAccent) {
    return translate(language, 'account.validation.usernameSpaceAndAccent')
  }

  if (hasSpace) {
    return translate(language, 'account.validation.usernameSpace')
  }

  if (hasAccent) {
    return translate(language, 'account.validation.usernameAccent')
  }

  if (trimmed.length < 3 || trimmed.length > 30) {
    return translate(language, 'account.validation.usernameLength')
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return translate(language, 'account.validation.usernameChars')
  }

  return null
}

export interface ProfileFormData {
  fullName: string
  username: string
  phone?: string
  dateOfBirth?: string
  organization?: string
  fieldOfStudy?: string
  currentUsername?: string
}

/**
 * Kiểm tra toàn bộ form hồ sơ cá nhân.
 */
export function validateProfileForm(
  form: ProfileFormData,
  language: InterfaceLanguage = 'VI',
): AccountFieldErrors {
  const errors: Record<string, string> = {}

  const trimmedName = form.fullName.trim()
  if (!trimmedName) {
    errors.fullName = translate(language, 'account.validation.requiredFullName')
  } else if (trimmedName.length < 2 || trimmedName.length > 50) {
    errors.fullName = translate(language, 'account.validation.fullNameLength')
  }

  const keepsCurrentUsername = Boolean(form.currentUsername) && form.username === form.currentUsername
  const usernameError = keepsCurrentUsername ? null : validateUsernameFormat(form.username, language)
  if (usernameError) {
    errors.username = usernameError
  }

  if (form.phone) {
    const trimmedPhone = form.phone.trim()
    if (trimmedPhone && !VIETNAM_PHONE_REGEX.test(trimmedPhone)) {
      errors.phone = translate(language, 'account.validation.phoneInvalid')
    }
  }

  if (form.organization) {
    const trimmedOrg = form.organization.trim()
    if (trimmedOrg.length > 100) {
      errors.organization = translate(language, 'account.validation.orgMaxLength')
    }
  }

  if (form.fieldOfStudy) {
    const trimmedField = form.fieldOfStudy.trim()
    if (trimmedField.length > 100) {
      errors.fieldOfStudy = translate(language, 'account.validation.fieldOfStudyMaxLength')
    }
  }

  if (form.dateOfBirth) {
    const trimmedDob = form.dateOfBirth.trim()
    if (trimmedDob) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDob)) {
        errors.dateOfBirth = translate(language, 'account.validation.dobInvalid')
      } else {
        const [y, m, d] = trimmedDob.split('-').map(Number)
        const parsed = new Date(Date.UTC(y!, m! - 1, d!))
        if (
          parsed.getUTCFullYear() !== y
          || parsed.getUTCMonth() !== m! - 1
          || parsed.getUTCDate() !== d
          || y! < 1900
          || parsed.getTime() > Date.now()
        ) {
          errors.dateOfBirth = translate(language, 'account.validation.dobFutureOrRange')
        }
      }
    }
  }

  return errors
}

export interface ChangePasswordFormData {
  currentPassword?: string
  newPassword: string
  confirmPassword: string
}

/**
 * Kiểm tra toàn bộ form đổi mật khẩu.
 */
export function validateChangePasswordForm(
  form: ChangePasswordFormData,
  hasPassword = true,
  language: InterfaceLanguage = 'VI',
): AccountFieldErrors {
  const errors: Record<string, string> = {}

  if (hasPassword) {
    if (!form.currentPassword) {
      errors.currentPassword = translate(language, 'account.validation.requiredCurrentPassword')
    }
  }

  if (!form.newPassword) {
    errors.newPassword = translate(language, 'account.validation.requiredNewPassword')
  } else if (!isValidPasswordFormat(form.newPassword)) {
    errors.newPassword = getPasswordRuleMessage(language)
  } else if (hasPassword && form.currentPassword && form.newPassword === form.currentPassword) {
    errors.newPassword = translate(language, 'account.validation.newPasswordSameAsCurrent')
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = translate(language, 'account.validation.requiredConfirmNewPassword')
  } else if (form.confirmPassword !== form.newPassword) {
    errors.confirmPassword = getPasswordMismatchMessage(language)
  }

  return errors
}
