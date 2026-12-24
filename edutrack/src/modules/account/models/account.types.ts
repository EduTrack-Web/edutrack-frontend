import type { AuthUser, UserGender, UserType } from '@/modules/auth/models/AuthUser'

export interface AccountDeletionPreview {
  notes: { transfer: Array<{ name: string; to: string }>; remove: number }
  calendars: { transfer: Array<{ name: string; to: string }>; remove: number }
  events: { cancel: string[] }
  groups: { transfer: Array<{ name: string; to: string }>; dissolve: string[] }
  googleAccounts: number
}

export interface UpdateProfilePayload {
  fullName?: string
  username?: string
  phone?: string
  avatarUrl?: string
  userType?: UserType
  gender?: UserGender | ''
  dateOfBirth?: string
  organization?: string
  fieldOfStudy?: string
}

export interface ProfileSetupPayload {
  userType?: UserType
  username?: string
  organization?: string
  fieldOfStudy?: string
}

export interface CheckUsernameApiResponse {
  success: true
  data: {
    available: boolean
    message?: string
  }
}

export interface ProfileSetupUser {
  id: string
  fullName: string
  username: string
  userType?: UserType
  organization?: string
  fieldOfStudy?: string
  profileCompleted: boolean
}

export interface ProfileSetupApiResponse {
  success: true
  data: { user: ProfileSetupUser }
  message?: string
}

export interface UserProfile extends AuthUser {
  lastUsernameChangedAt?: string | null
  canChangeUsername?: boolean
  daysUntilNextUsernameChange?: number
  hasPassword?: boolean
  isGoogleLinked?: boolean
}

export interface UpdateProfileApiResponse {
  success: true
  data: { user: AuthUser }
  message?: string
}

export interface UploadAvatarApiResponse {
  success: true
  data: { avatarUrl: string }
  message?: string
}

export interface ChangePasswordPayload {
  currentPassword?: string
  newPassword: string
  confirmPassword: string
  logoutOtherDevices?: boolean
}

export interface ChangePasswordApiResponse {
  success: true
  message: string
}

export interface SessionItem {
  id: string
  userAgent?: string
  ipAddress?: string
  lastUsedAt: string
  createdAt: string
  isCurrent?: boolean
}

export interface SessionsApiResponse {
  success: true
  data: { sessions: SessionItem[] }
}

export interface RevokeSessionsApiResponse {
  success: true
  message: string
}

export interface Send2faOtpApiResponse {
  success: true
  data: { otpId: string }
  message: string
}

export interface Enable2faPayload {
  otpId: string
  code: string
  otp?: string
}

export interface Disable2faPayload {
  password?: string
  otpId?: string
  code?: string
  otp?: string
}

export interface DeleteAccountPayload {
  password?: string
  otpId?: string
  code?: string
  otp?: string
  confirmText?: string
}

export interface SimpleApiResponse {
  success: true
  message: string
}
