import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import type { UserType } from '@/modules/auth/models/AuthUser'
import { authApi } from '@/modules/auth/services/authApi'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type { ProfileSetupPayload, ProfileSetupUser } from '@/modules/account/models/account.types'
import { accountApi } from '@/modules/account/services/accountApi'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import {
  createUsernameAvailabilityChecker,
  mergeProfileSetupUser,
} from '@/modules/onboarding/models/profileSetupHelpers'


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
  const [returnToReview, setReturnToReview] = useState(false)
  const [isAdvancingStep, setIsAdvancingStep] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)

  const editSnapshotRef = useRef<{
    userType: UserType
    username: string
    organization: string
  } | null>(null)
  const usernameCheckerRef = useRef(createUsernameAvailabilityChecker())
  const latestUsernameRef = useRef((user?.username || '').trim().toLowerCase())

  useEffect(() => {
    latestUsernameRef.current = username.trim().toLowerCase()
  }, [username])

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

  // Kiểm tra tính hợp lệ và khả dụng của username (tự động cache & khử gọi trùng lặp)
  const handleCheckUsername = async (candidate: string): Promise<boolean> => {
    const clean = candidate.trim().toLowerCase()
    latestUsernameRef.current = clean
    setUsernameError(null)
    setUsernameAvailable(null)
    setIsCheckingUsername(true)

    try {
      const outcome = await usernameCheckerRef.current.check({
        candidate,
        ownUsername: user?.username,
        language,
        fetcher: async (normalized) => {
          const res = await accountApi.checkUsername(normalized)
          return res.data
        },
        defaultTakenMessage: t('onboarding.error.usernameTaken'),
        extractErrorMessage: (err) =>
          err instanceof ApiError ? err.message : t('onboarding.error.usernameCheckFailed'),
      })

      // Bỏ qua kết quả cũ nếu người dùng đã nhập giá trị khác trong lúc chờ
      if (latestUsernameRef.current !== outcome.normalized) {
        return false
      }

      if (outcome.available) {
        setUsernameAvailable(true)
        return true
      }

      setUsernameAvailable(outcome.source === 'api' || outcome.source === 'cache' ? false : null)
      setUsernameError(outcome.error ?? t('onboarding.error.usernameTaken'))
      return false
    } finally {
      if (latestUsernameRef.current === clean) {
        setIsCheckingUsername(false)
      }
    }
  }

  // Chuyển từ Bước 4 về đúng bước cần sửa và quay thẳng lại Bước 4 sau khi xong
  const handleEditStep = (targetStep: 1 | 2 | 3) => {
    setGeneralError(null)
    editSnapshotRef.current = { userType, username, organization }
    setReturnToReview(true)
    setStep(targetStep)
  }

  // Chuyển sang bước tiếp theo
  const handleNext = async () => {
    if (isAdvancingStep || isSubmitting) return
    setGeneralError(null)

    if (step === 1) {
      if (returnToReview) {
        editSnapshotRef.current = null
        setReturnToReview(false)
        setStep(4)
        return
      }
      setStep(2)
      return
    }

    if (step === 2) {
      setIsAdvancingStep(true)
      try {
        // US-07.AC3: kiểm tra đúng giá trị người dùng nhập; khoảng trắng đầu/cuối cũng bị từ chối.
        const isOk = await handleCheckUsername(username)
        if (!isOk) return
        const normalized = username.toLowerCase()
        latestUsernameRef.current = normalized
        setUsername(normalized)
        if (returnToReview) {
          editSnapshotRef.current = null
          setReturnToReview(false)
          setStep(4)
          return
        }
        setStep(3)
      } finally {
        setIsAdvancingStep(false)
      }
      return
    }

    if (step === 3) {
      editSnapshotRef.current = null
      setReturnToReview(false)
      setStep(4)
      return
    }

    if (step === 4) {
      await handleComplete()
    }
  }

  // Quay lại bước trước (nếu đang sửa từ Bước 4 thì khôi phục giá trị cũ và về thẳng Bước 4)
  const handleBack = () => {
    setGeneralError(null)
    if (returnToReview) {
      const snapshot = editSnapshotRef.current
      if (snapshot) {
        if (step === 1) setUserType(snapshot.userType)
        if (step === 2) {
          setUsername(snapshot.username)
          latestUsernameRef.current = snapshot.username.trim().toLowerCase()
          setUsernameError(null)
          setUsernameAvailable(null)
        }
        if (step === 3) setOrganization(snapshot.organization)
      }
      editSnapshotRef.current = null
      setReturnToReview(false)
      setStep(4)
      return
    }
    if (step > 1) {
      setStep((prev) => (prev - 1) as SetupStep)
    }
  }

  // Bỏ qua một bước cụ thể
  const handleSkip = () => {
    setGeneralError(null)
    if (step === 1) {
      setUserType('student')
      setStep(returnToReview ? 4 : 2)
    } else if (step === 2) {
      if (user?.username) setUsername(user.username)
      setUsernameError(null)
      setUsernameAvailable(null)
      setStep(returnToReview ? 4 : 3)
    } else if (step === 3) {
      setOrganization('')
      setStep(4)
    }
    if (returnToReview) {
      editSnapshotRef.current = null
      setReturnToReview(false)
    }
  }

  const applyCompletedSetupUser = async (setupUser: ProfileSetupUser) => {
    if (user) {
      setAuthenticatedUser(mergeProfileSetupUser(user, setupUser))
      return
    }
    const meRes = await authApi.me()
    setAuthenticatedUser(meRes.data.user)
  }

  // Hoàn tất lưu toàn bộ thông tin
  const handleComplete = async () => {
    if (isSubmitting) return
    setIsSubmitting(true)
    setGeneralError(null)

    const payload: ProfileSetupPayload = {
      userType,
      username: username.trim().toLowerCase() || user?.username,
      organization: organization.trim() || undefined,
    }

    try {
      const res = await accountApi.setupProfile(payload)
      await applyCompletedSetupUser(res.data.user)
      showToast(t('onboarding.toast.success'), 'success')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await logout()
        showToast(t('onboarding.toast.sessionExpired'), 'warning')
        navigate('/login', { replace: true })
        return
      }
      // US-07.AC3: lỗi tên đăng nhập từ máy chủ hiện ngay dưới ô nhập ở bước 2.
      const usernameFieldError = err instanceof ApiError ? err.fieldErrors?.username : undefined
      if (usernameFieldError) {
        setUsernameAvailable(false)
        setUsernameError(usernameFieldError)
        setReturnToReview(true)
        setStep(2)
        showToast(usernameFieldError, 'error')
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
    if (isSubmitting) return
    setIsSubmitting(true)
    setGeneralError(null)
    try {
      const res = await accountApi.setupProfile({})
      await applyCompletedSetupUser(res.data.user)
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
    returnToReview,
    isAdvancingStep,
    isSubmitting,
    generalError,
    user,
    // Actions
    setUserType,
    setUsername: (val: string) => {
      latestUsernameRef.current = val.trim().toLowerCase()
      setUsername(val)
      setUsernameError(null)
      setUsernameAvailable(null)
    },
    setOrganization,
    setStep,
    handleEditStep,
    handleCheckUsername,
    handleNext,
    handleBack,
    handleSkip,
    handleComplete,
    handleSkipAll,
    handleCancelAndLogout,
  }
}
