import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import { validateOtp, validateRegistration } from '@/modules/auth/models/authValidation'
import { authApi } from '@/modules/auth/services/authApi'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function useRegisterViewModel() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { language, t, tApi } = useTranslation()
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' })
  const [otp, setOtp] = useState('')
  const [otpId, setOtpId] = useState<string>()
  const [fieldErrors, setFieldErrors] = useState<Readonly<Record<string, string>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const update = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    setFieldErrors((current) => {
      const remaining: Record<string, string> = { ...current }
      delete remaining[field]
      return remaining
    })
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const validationErrors = otpId ? validateOtp(otp, language) : validateRegistration(form, language)
    setFieldErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return
    setIsSubmitting(true)
    try {
      if (otpId) {
        await authApi.verifyRegistration(otpId, otp)
        showToast(t('auth.register.toast.success'), 'success')
        navigate('/login', { replace: true })
        return
      }
      const result = await authApi.register(form)
      setOtpId(result.data.otpId)
      showToast(tApi(result.message, 'auth.register.toast.otpSent'), 'info')
    } catch (error) {
      if (error instanceof ApiError) {
        const errors = error.fieldErrors ?? {}
        setFieldErrors(errors)
        if (Object.keys(errors).length === 0) showToast(error.message, 'error')
      } else showToast(t('auth.login.toast.networkError'), 'error')
    } finally { setIsSubmitting(false) }
  }
  const updateOtp = (value: string) => { setOtp(value); setFieldErrors({}) }
  return { form, otp, otpId, fieldErrors, isSubmitting, update, setOtp: updateOtp, setOtpId, submit }
}
