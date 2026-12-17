import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import type { UserType } from '@/modules/auth/models/AuthUser'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type { ProfileSetupPayload } from '@/modules/account/models/account.types'
import { validateUsernameFormat } from '@/modules/account/models/accountValidation'
import { accountApi } from '@/modules/account/services/accountApi'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'


export type SetupStep = 1 | 2 | 3 | 4

export const USER_ROLE_DEFINITIONS: readonly {
  type: UserType
  titleKey:
    | 'onboarding.role.student.title'
    | 'onboarding.role.pupil.title'
    | 'onboarding.role.worker.title'
    | 'onboarding.role.teacher.title'
    | 'onboarding.role.other.title'
  subtitleKey:
    | 'onboarding.role.student.subtitle'
    | 'onboarding.role.pupil.subtitle'
    | 'onboarding.role.worker.subtitle'
    | 'onboarding.role.teacher.subtitle'
    | 'onboarding.role.other.subtitle'
  icon: string
}[] = [
  {
    type: 'student',
    titleKey: 'onboarding.role.student.title',
    subtitleKey: 'onboarding.role.student.subtitle',
    icon: '🎓',
  },
  {
    type: 'pupil',
    titleKey: 'onboarding.role.pupil.title',
    subtitleKey: 'onboarding.role.pupil.subtitle',
    icon: '🎒',
  },
  {
    type: 'worker',
    titleKey: 'onboarding.role.worker.title',
    subtitleKey: 'onboarding.role.worker.subtitle',
    icon: '💼',
  },
  {
    type: 'teacher',
    titleKey: 'onboarding.role.teacher.title',
    subtitleKey: 'onboarding.role.teacher.subtitle',
    icon: '👨‍🏫',
  },
  {
    type: 'other',
    titleKey: 'onboarding.role.other.title',
    subtitleKey: 'onboarding.role.other.subtitle',
    icon: '📖',
  },
]

export function useProfileSetupViewModel() {
  const { user, setAuthenticatedUser, logout } = useAuth()
  const { showToast } = useToast()
  const { language, t } = useTranslation()
  const navigate = useNavigate()

  const [step, setStep] = useState<SetupStep>(1)
  const [userType, setUserType] = useState<UserType>(() => user?.userType || 'student')
  const [username, setUsername] = useState(() => user?.username || '')
  const [usernameError, setUsernameError] = useState<string | null>(null)
  const [isCheckingUsername, setIsCheckingUsername] = useState(false)
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null)

  const [organization, setOrganization] = useState(() => user?.organization || '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)

  // Đồng bộ ban đầu nếu user load trễ hơn render lần đầu
  const [prevUser, setPrevUser] = useState(user)
  if (user && user !== prevUser) {
    setPrevUser(user)
    if (!username && user.username) {
      setUsername(user.username)
    }
    if (user.userType) {
      setUserType(user.userType)
    }
    if (!organization && user.organization) {
      setOrganization(user.organization)
    }
  }

  // Kiểm tra tính hợp lệ và khả dụng của username khi người dùng chỉnh sửa
  const handleCheckUsername = async (candidate: string) => {
    const raw = candidate.trim()
    setUsernameError(null)
    setUsernameAvailable(null)

    const formatError = validateUsernameFormat(candidate, language)
    if (formatError) {
      setUsernameError(formatError)
      return false
    }

    const clean = raw.toLowerCase()

    // Nếu trùng với username hiện tại của chính user
    if (user && clean === user.username.toLowerCase()) {
      setUsernameAvailable(true)
      return true
    }

    setIsCheckingUsername(true)
    try {
      const res = await accountApi.checkUsername(clean)
      if (res.data.available) {
        setUsernameAvailable(true)
        return true
      } else {
        setUsernameAvailable(false)
        setUsernameError(res.data.message || t('onboarding.error.usernameTaken'))
        return false
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('onboarding.error.usernameCheckFailed')
      setUsernameError(msg)
      return false
    } finally {
      setIsCheckingUsername(false)
    }
  }

  // Chuyển sang bước tiếp theo
  const handleNext = async () => {
    setGeneralError(null)

    if (step === 1) {
      setStep(2)
      return
    }

    if (step === 2) {
      const raw = username.trim()
      const isOk = await handleCheckUsername(raw)
      if (!isOk) return
      setUsername(raw.toLowerCase())
      setStep(3)
      return
    }

    if (step === 3) {
      setStep(4)
      return
    }

    if (step === 4) {
      await handleComplete()
    }
  }

  // Quay lại bước trước
  const handleBack = () => {
    setGeneralError(null)
    if (step > 1) {
      setStep((prev) => (prev - 1) as SetupStep)
    }
  }

  // Bỏ qua một bước cụ thể
  const handleSkip = () => {
    setGeneralError(null)
    if (step === 1) {
      setUserType('student')
      setStep(2)
    } else if (step === 2) {
      if (user?.username) setUsername(user.username)
      setUsernameError(null)
      setUsernameAvailable(null)
      setStep(3)
    } else if (step === 3) {
      setOrganization('')
      setStep(4)
    }
  }

  // Hoàn tất lưu toàn bộ thông tin
  const handleComplete = async () => {
    setIsSubmitting(true)
    setGeneralError(null)

    const payload: ProfileSetupPayload = {
      userType,
      username: username.trim().toLowerCase() || user?.username,
      organization: organization.trim() || undefined,
    }

    try {
      const res = await accountApi.setupProfile(payload)
      setAuthenticatedUser(res.data.user)
      showToast(t('onboarding.toast.success'), 'success')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logout()
        showToast(t('onboarding.toast.sessionExpired'), 'warning')
        navigate('/login', { replace: true })
        return
      }
      const msg = err instanceof ApiError ? err.message : t('onboarding.toast.saveFailed')
      setGeneralError(msg)
      showToast(msg, 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Bỏ qua toàn bộ và vào thẳng Dashboard
  const handleSkipAll = async () => {
    setIsSubmitting(true)
    setGeneralError(null)
    try {
      const res = await accountApi.setupProfile({})
      setAuthenticatedUser(res.data.user)
      showToast(t('onboarding.toast.skipAllInfo'), 'info')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logout()
        showToast(t('onboarding.toast.sessionExpired'), 'warning')
        navigate('/login', { replace: true })
        return
      }
      const msg = err instanceof ApiError ? err.message : t('onboarding.toast.skipAllFailed')
      setGeneralError(msg)
      showToast(msg, 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Hủy tiến trình thiết lập và đăng xuất quay về trang đăng nhập
  const handleCancelAndLogout = async () => {
    try {
      await logout()
    } finally {
      showToast(t('onboarding.toast.cancelled'), 'info')
      navigate('/login', { replace: true })
    }
  }

  return {
    step,
    userType,
    username,
    usernameError,
    isCheckingUsername,
    usernameAvailable,
    organization,
    isSubmitting,
    generalError,
    user,
    // Actions
    setUserType,
    setUsername: (val: string) => {
      setUsername(val)
      setUsernameError(null)
      setUsernameAvailable(null)
    },
    setOrganization,
    setStep,
    handleCheckUsername,
    handleNext,
    handleBack,
    handleSkip,
    handleComplete,
    handleSkipAll,
    handleCancelAndLogout,
  }
}
