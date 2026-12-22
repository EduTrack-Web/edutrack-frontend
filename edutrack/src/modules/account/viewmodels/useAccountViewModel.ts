import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import type { UserGender, UserType } from '@/modules/auth/models/AuthUser'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type { SessionItem, UserProfile } from '@/modules/account/models/account.types'
import { validateProfileForm } from '@/modules/account/models/accountValidation'
import { accountApi } from '@/modules/account/services/accountApi'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

const MAX_AVATAR_SIZE = 10 * 1024 * 1024 // 10MB
const ALLOWED_AVATAR_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
  'image/avif',
  'image/tiff',
  'image/bmp',
  'image/x-ms-bmp',
  'image/vnd.adobe.photoshop',
  'application/x-photoshop',
  'image/x-adobe-dng',
  'image/x-canon-cr2',
  'image/x-nikon-nef',
  'image/x-sony-arw',
])
const ALLOWED_AVATAR_EXT_REGEX = /\.(jpe?g|png|webp|gif|heic|heif|avif|tiff?|bmp|psd|dng|cr2|cr3|nef|arw|raf|orf|rw2)$/i

export function useAccountViewModel() {
  const { user, logout, setAuthenticatedUser } = useAuth()
  const { showToast } = useToast()
  const { language, t, tApi } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const [isEditing, setIsEditing] = useState(false)
  const [profileDetails, setProfileDetails] = useState<UserProfile | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  // Quản lý Modal đổi mật khẩu & đăng xuất
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)
  const [isConfirmLogoutOpen, setIsConfirmLogoutOpen] = useState(false)

  // Quản lý Modal xóa tài khoản (Danger Zone)
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false)
  const [isStartingDeleteAccount, setIsStartingDeleteAccount] = useState(false)
  const [deleteAccountOtpId, setDeleteAccountOtpId] = useState<string | null>(null)

  // Quản lý Modal 2FA
  const [is2faModalOpen, setIs2faModalOpen] = useState(false)
  const [isStarting2fa, setIsStarting2fa] = useState(false)
  const [active2faOtpId, setActive2faOtpId] = useState<string | null>(null)

  const [isDisable2faModalOpen, setIsDisable2faModalOpen] = useState(false)
  const [isStartingDisable2fa, setIsStartingDisable2fa] = useState(false)
  const [disableOtpId, setDisableOtpId] = useState<string | null>(null)

  // Quản lý Modal hủy liên kết Google
  const [isConfirmUnlinkGoogleOpen, setIsConfirmUnlinkGoogleOpen] = useState(false)
  const [isUnlinkingGoogle, setIsUnlinkingGoogle] = useState(false)

  // Quản lý danh sách phiên làm việc
  const [sessions, setSessions] = useState<SessionItem[]>([])
  const [isLoadingSessions, setIsLoadingSessions] = useState(false)
  const [isRevokingSessions, setIsRevokingSessions] = useState(false)
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null)

  // Form state
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [username, setUsername] = useState(user?.username ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [userType, setUserType] = useState<UserType>(user?.userType ?? 'student')
  const [gender, setGender] = useState<UserGender | ''>(user?.gender ?? '')
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth ?? '')
  const [organization, setOrganization] = useState(user?.organization ?? '')
  const [fieldOfStudy, setFieldOfStudy] = useState(user?.fieldOfStudy ?? '')
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Khôi phục form từ thông tin user
  const syncFormFromUser = useCallback(() => {
    if (user) {
      setFullName(user.fullName)
      setUsername(user.username)
      setPhone(user.phone ?? '')
      setUserType(user.userType ?? 'student')
      setGender(user.gender ?? '')
      setDateOfBirth(user.dateOfBirth ?? '')
      setOrganization(user.organization ?? '')
      setFieldOfStudy(user.fieldOfStudy ?? '')
      setAvatarPreview(null)
      setAvatarFile(null)
      setFieldErrors({})
    }
  }, [user])

  // Lấy thông tin chi tiết về profile (cooldown đổi username, hasPassword, isGoogleLinked)
  const fetchProfileDetails = useCallback(async () => {
    try {
      const response = await accountApi.getProfile()
      setProfileDetails(response.data.user)
    } catch {
      if (user) {
        setProfileDetails({
          ...user,
          canChangeUsername: true,
          daysUntilNextUsernameChange: 0,
          hasPassword: true,
          isGoogleLinked: false,
        })
      }
    }
  }, [user])

  // Tải danh sách phiên làm việc
  const fetchSessions = useCallback(async () => {
    setIsLoadingSessions(true)
    try {
      const response = await accountApi.getSessions()
      setSessions(response.data.sessions)
    } catch {
      setSessions([])
    } finally {
      setIsLoadingSessions(false)
    }
  }, [])

  // Tải dữ liệu ban đầu khi mount
  useEffect(() => {
    let active = true

    const loadInitialData = async () => {
      try {
        const [profileRes, sessionsRes] = await Promise.all([
          accountApi.getProfile().catch(() => null),
          accountApi.getSessions().catch(() => null),
        ])

        if (!active) return

        if (profileRes) {
          setProfileDetails(profileRes.data.user)
        } else if (user) {
          setProfileDetails({
            ...user,
            canChangeUsername: true,
            daysUntilNextUsernameChange: 0,
            hasPassword: true,
            isGoogleLinked: false,
          })
        }

        if (sessionsRes) {
          setSessions(sessionsRes.data.sessions)
        }
      } finally {
        if (active) {
          setIsLoadingSessions(false)
        }
      }
    }

    void loadInitialData()

    return () => {
      active = false
    }
  }, [user])

  // Xử lý Google OAuth Redirect Callback params (?oauthSuccess=GOOGLE_LINKED hoặc ?oauthError=...)
  useEffect(() => {
    const oauthSuccess = searchParams.get('oauthSuccess')
    const oauthError = searchParams.get('oauthError')

    if (oauthSuccess) {
      if (oauthSuccess === 'GOOGLE_LINKED') {
        showToast(t('account.toast.googleLinked'), 'success')
        window.setTimeout(() => {
          void fetchProfileDetails()
        }, 0)
      }
      searchParams.delete('oauthSuccess')
      setSearchParams(searchParams, { replace: true })
    } else if (oauthError) {
      let errorMessage = t('account.toast.googleLinkFailed')
      if (oauthError === 'GOOGLE_ALREADY_LINKED') {
        errorMessage = t('account.toast.googleAlreadyLinked')
      } else if (oauthError === 'GOOGLE_LINK_FAILED') {
        errorMessage = t('account.toast.googleCannotLink')
      } else if (oauthError === 'GOOGLE_AUTH_FAILED') {
        errorMessage = t('account.toast.googleAuthFailed')
      } else if (oauthError === 'GOOGLE_AUTH_SESSION_EXPIRED') {
        errorMessage = t('account.toast.googleSessionExpired')
      } else if (oauthError === 'GOOGLE_OAUTH_NOT_CONFIGURED') {
        errorMessage = t('account.toast.googleNotConfigured')
      } else if (oauthError === 'GOOGLE_PROVIDER_UNAVAILABLE') {
        errorMessage = t('account.toast.googleUnavailable')
      }
      showToast(errorMessage, 'error')
      searchParams.delete('oauthError')
      setSearchParams(searchParams, { replace: true })
    }
  }, [searchParams, setSearchParams, showToast, fetchProfileDetails, t])

  // Kiểm tra xem người dùng có thực hiện thay đổi nào so với dữ liệu gốc không
  const hasChanges = useMemo(() => {
    if (!user) return false
    const nameChanged = fullName.trim() !== user.fullName
    const usernameChanged = username.trim().toLowerCase() !== user.username
    const phoneChanged = phone.trim() !== (user.phone ?? '')
    const userTypeChanged = userType !== (user.userType ?? 'student')
    const genderChanged = gender !== (user.gender ?? '')
    const dobChanged = dateOfBirth.trim() !== (user.dateOfBirth ?? '')
    const orgChanged = organization.trim() !== (user.organization ?? '')
    const fieldChanged = fieldOfStudy.trim() !== (user.fieldOfStudy ?? '')
    const avatarChanged = avatarFile !== null
    return (
      nameChanged ||
      usernameChanged ||
      phoneChanged ||
      userTypeChanged ||
      genderChanged ||
      dobChanged ||
      orgChanged ||
      fieldChanged ||
      avatarChanged
    )
  }, [user, fullName, username, phone, userType, gender, dateOfBirth, organization, fieldOfStudy, avatarFile])

  // Bắt đầu chỉnh sửa
  const handleStartEdit = () => {
    syncFormFromUser()
    setIsEditing(true)
  }

  // Hủy chỉnh sửa
  const handleCancelEdit = () => {
    syncFormFromUser()
    setIsEditing(false)
  }

  // Xóa ảnh đại diện preview đã chọn để quay lại ảnh cũ
  const handleResetAvatar = () => {
    setAvatarFile(null)
    setAvatarPreview(null)
  }

  // Xóa lỗi của từng trường khi người dùng gõ
  const handleFieldChange = (
    field: 'fullName' | 'username' | 'phone' | 'userType' | 'gender' | 'dateOfBirth' | 'organization' | 'fieldOfStudy',
    value: string,
  ) => {
    if (field === 'fullName') setFullName(value)
    if (field === 'username') setUsername(value)
    if (field === 'phone') setPhone(value)
    if (field === 'userType') setUserType(value as UserType)
    if (field === 'gender') setGender(value as UserGender | '')
    if (field === 'dateOfBirth') setDateOfBirth(value)
    if (field === 'organization') setOrganization(value)
    if (field === 'fieldOfStudy') setFieldOfStudy(value)

    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
  }

  // Chọn ảnh đại diện mới
  const handleAvatarSelect = (file: File) => {
    const mime = file.type.toLowerCase()
    if (!ALLOWED_AVATAR_MIMES.has(mime) && !ALLOWED_AVATAR_EXT_REGEX.test(file.name)) {
      showToast(t('account.toast.avatarInvalidType'), 'error')
      return
    }

    if (file.size > MAX_AVATAR_SIZE) {
      showToast(t('account.toast.avatarTooLarge'), 'error')
      return
    }

    setAvatarFile(file)
    const previewUrl = URL.createObjectURL(file)
    setAvatarPreview(previewUrl)
  }

  // Submit cập nhật thông tin cá nhân
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!hasChanges) {
      showToast(t('account.toast.noChanges'), 'info')
      setIsEditing(false)
      return
    }

    const errors = validateProfileForm(
      {
        fullName,
        username,
        phone,
        dateOfBirth,
        organization,
        fieldOfStudy,
      },
      language,
    )

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      showToast(t('account.toast.invalidFields'), 'warning')
      return
    }

    const trimmedName = fullName.trim()
    const trimmedUsername = username.trim().toLowerCase()
    const trimmedPhone = phone.trim()

    setIsSaving(true)
    try {
      let uploadedAvatarUrl = user?.avatarUrl

      if (avatarFile) {
        setIsUploadingAvatar(true)
        try {
          const avatarResult = await accountApi.uploadAvatar(avatarFile)
          uploadedAvatarUrl = avatarResult.data.avatarUrl
        } finally {
          setIsUploadingAvatar(false)
        }
      }

      const updateResult = await accountApi.updateProfile({
        fullName: trimmedName,
        username: trimmedUsername,
        phone: trimmedPhone,
        avatarUrl: uploadedAvatarUrl,
        userType,
        gender,
        dateOfBirth: dateOfBirth.trim(),
        organization: organization.trim() || undefined,
        fieldOfStudy: fieldOfStudy.trim() || undefined,
      })

      const successText = avatarFile
        ? t('account.toast.avatarAndProfileUpdated')
        : tApi(updateResult.message, 'account.toast.profileUpdated')

      setAuthenticatedUser(updateResult.data.user)
      setIsEditing(false)
      showToast(successText, 'success')
      void fetchProfileDetails()
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors)
        }
        showToast(err.message, 'error')
      } else {
        showToast(t('account.toast.saveError'), 'error')
      }
    } finally {
      setIsSaving(false)
    }
  }

  // Đăng xuất các thiết bị khác
  const handleRevokeOtherSessions = async () => {
    setIsRevokingSessions(true)
    try {
      const response = await accountApi.revokeOtherSessions()
      showToast(tApi(response.message, 'account.toast.logoutOthersSuccess'), 'success')
      void fetchSessions()
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : t('account.toast.logoutOthersError'), 'error')
    } finally {
      setIsRevokingSessions(false)
    }
  }

  // Đăng xuất một phiên cụ thể
  const handleRevokeSession = async (sessionId: string) => {
    setRevokingSessionId(sessionId)
    try {
      const response = await accountApi.revokeSession(sessionId)
      setSessions((prev) => prev.filter((item) => item.id !== sessionId))
      showToast(tApi(response.message, 'account.toast.logoutSessionSuccess'), 'success')
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : t('account.toast.logoutSessionError'), 'error')
    } finally {
      setRevokingSessionId(null)
    }
  }

  // Modal đổi mật khẩu
  const openChangePasswordModal = () => setIsChangePasswordOpen(true)
  const closeChangePasswordModal = () => setIsChangePasswordOpen(false)

  // Modal xác nhận đăng xuất
  const openLogoutModal = () => setIsConfirmLogoutOpen(true)
  const closeLogoutModal = () => setIsConfirmLogoutOpen(false)

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
      closeLogoutModal()
    } catch {
      setIsLoggingOut(false)
      showToast(t('account.toast.logoutError'), 'error')
    }
  }

  // Luồng Kích hoạt 2FA: Gửi OTP trước rồi mở modal
  const open2faModal = async () => {
    setIsStarting2fa(true)
    try {
      const response = await accountApi.send2faOtp()
      setActive2faOtpId(response.data.otpId)
      setIs2faModalOpen(true)
      showToast(tApi(response.message, 'account.toast.otpSentEmail'), 'info')
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('account.toast.otpSendError')
      showToast(msg, 'error')
    } finally {
      setIsStarting2fa(false)
    }
  }

  const close2faModal = () => {
    setIs2faModalOpen(false)
    setActive2faOtpId(null)
  }

  const handle2faSuccess = () => {
    if (user) {
      setAuthenticatedUser({ ...user, twoFactorEnabled: true })
    }
    setProfileDetails((prev) => (prev ? { ...prev, twoFactorEnabled: true } : null))
  }

  // Luồng Tắt 2FA: Nếu không có mật khẩu thì gửi OTP trước
  const openDisable2faModal = async () => {
    if (profileDetails && !profileDetails.hasPassword) {
      setIsStartingDisable2fa(true)
      try {
        const response = await accountApi.send2faOtp()
        setDisableOtpId(response.data.otpId)
        setIsDisable2faModalOpen(true)
        showToast(tApi(response.message, 'account.toast.otpSentEmail'), 'info')
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : t('account.toast.otpSendErrorShort')
        showToast(msg, 'error')
      } finally {
        setIsStartingDisable2fa(false)
      }
    } else {
      setIsDisable2faModalOpen(true)
    }
  }

  const closeDisable2faModal = () => {
    setIsDisable2faModalOpen(false)
    setDisableOtpId(null)
  }

  const handleDisable2faSuccess = () => {
    if (user) {
      setAuthenticatedUser({ ...user, twoFactorEnabled: false })
    }
    setProfileDetails((prev) => (prev ? { ...prev, twoFactorEnabled: false } : null))
  }

  // Google Account Linking / Unlinking
  const handleStartGoogleLink = () => {
    window.location.href = accountApi.getGoogleLinkUrl()
  }

  const openConfirmUnlinkGoogleModal = () => setIsConfirmUnlinkGoogleOpen(true)
  const closeConfirmUnlinkGoogleModal = () => setIsConfirmUnlinkGoogleOpen(false)

  const handleConfirmUnlinkGoogle = async () => {
    if (profileDetails && !profileDetails.hasPassword) {
      showToast(t('account.toast.needPasswordBeforeUnlink'), 'warning')
      closeConfirmUnlinkGoogleModal()
      return
    }

    setIsUnlinkingGoogle(true)
    try {
      const response = await accountApi.unlinkGoogle()
      setProfileDetails((prev) => (prev ? { ...prev, isGoogleLinked: false } : null))
      showToast(tApi(response.message, 'account.toast.googleUnlinked'), 'success')
      closeConfirmUnlinkGoogleModal()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('account.toast.googleUnlinkError')
      showToast(msg, 'error')
    } finally {
      setIsUnlinkingGoogle(false)
    }
  }

  // Quản lý Xóa tài khoản vĩnh viễn (Danger Zone)
  const openDeleteAccountModal = async () => {
    if (profileDetails && !profileDetails.hasPassword) {
      setIsStartingDeleteAccount(true)
      try {
        const response = await accountApi.sendDeleteAccountOtp()
        setDeleteAccountOtpId(response.data.otpId)
        setIsDeleteAccountOpen(true)
        showToast(tApi(response.message, 'account.toast.deleteOtpSent'), 'info')
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : t('account.toast.deleteOtpError')
        showToast(msg, 'error')
      } finally {
        setIsStartingDeleteAccount(false)
      }
    } else {
      setIsDeleteAccountOpen(true)
    }
  }

  const closeDeleteAccountModal = () => {
    setIsDeleteAccountOpen(false)
    setDeleteAccountOtpId(null)
  }

  const handleDeleteAccountSuccess = async (customMessage?: string) => {
    try {
      await logout()
    } finally {
      showToast(customMessage || t('account.toast.accountDeleted'), 'success')
      navigate('/login', { replace: true })
    }
  }

  return {
    user,
    isEditing,
    profileDetails,
    fetchProfileDetails,
    isSaving,
    isUploadingAvatar,
    isLoggingOut,
    hasChanges,
    formData: {
      fullName,
      username,
      phone,
      userType,
      gender,
      dateOfBirth,
      organization,
      fieldOfStudy,
    },
    avatarPreview,
    fieldErrors,
    // Sessions
    sessions,
    isLoadingSessions,
    isRevokingSessions,
    revokingSessionId,
    handleRevokeOtherSessions,
    handleRevokeSession,
    fetchSessions,
    // Modals
    isChangePasswordOpen,
    openChangePasswordModal,
    closeChangePasswordModal,
    isConfirmLogoutOpen,
    openLogoutModal,
    closeLogoutModal,
    handleConfirmLogout,
    // 2FA
    is2faModalOpen,
    isStarting2fa,
    active2faOtpId,
    open2faModal,
    close2faModal,
    handle2faSuccess,
    isDisable2faModalOpen,
    isStartingDisable2fa,
    disableOtpId,
    openDisable2faModal,
    closeDisable2faModal,
    handleDisable2faSuccess,
    // Google Linking
    isConfirmUnlinkGoogleOpen,
    isUnlinkingGoogle,
    openConfirmUnlinkGoogleModal,
    closeConfirmUnlinkGoogleModal,
    handleStartGoogleLink,
    handleConfirmUnlinkGoogle,
    // Delete Account (Danger Zone)
    isDeleteAccountOpen,
    isStartingDeleteAccount,
    deleteAccountOtpId,
    openDeleteAccountModal,
    closeDeleteAccountModal,
    handleDeleteAccountSuccess,
    // Form actions
    handleStartEdit,
    handleCancelEdit,
    handleResetAvatar,
    handleFieldChange,
    handleAvatarSelect,
    handleSubmit,
  }
}
