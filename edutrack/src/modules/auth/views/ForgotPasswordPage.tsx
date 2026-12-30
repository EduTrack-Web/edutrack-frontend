import { Link } from 'react-router-dom'

import { Icon } from '@/shared/components/Icon'
import { AUTH_SUBMIT_BUTTON_CLASS, AuthCard } from '@/modules/auth/components/AuthCard'
import { FormField } from '@/modules/auth/components/FormField'
import { OtpResendButton } from '@/modules/auth/components/OtpResendButton'
import { useForgotPasswordViewModel } from '@/modules/auth/viewmodels/useForgotPasswordViewModel'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function ForgotPasswordPage() {
  const vm = useForgotPasswordViewModel()
  const { t } = useTranslation()
  return (
    <AuthCard
      title={t('auth.forgot.title')}
      description={t(vm.otpId ? 'auth.forgot.otpDesc' : 'auth.forgot.desc')}
      footer={<Link className="font-bold text-palette-700 hover:underline dark:text-palette-200" to="/login">{t('auth.forgot.backToLogin')}</Link>}
    >
      {vm.complete ? (
        <div className="text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Icon className="size-8" name="check" /></span>
          <p className="mt-5 font-bold text-palette-950 dark:text-white">{t('auth.forgot.toast.resetSuccess')}</p>
          <Link className={`mt-6 ${AUTH_SUBMIT_BUTTON_CLASS}`} to="/login">
            {t('auth.forgot.loginNow')}
            <Icon className="size-4.5" name="arrowRight" />
          </Link>
        </div>
      ) : (
        <form className="space-y-4" noValidate onSubmit={(event) => void vm.submit(event)}>
          {vm.otpId ? (
            <>
              <FormField id="otp" label={t('auth.login.otpLabel')} inputMode="numeric" maxLength={6} value={vm.code} error={vm.fieldErrors.otp} onChange={(event) => vm.setCode(event.target.value.replace(/\D/g, ''))} />
              <OtpResendButton otpId={vm.otpId} purpose="password-reset" onResent={vm.setOtpId} />
              <FormField id="newPassword" label={t('auth.forgot.newPasswordLabel')} type="password" value={vm.newPassword} error={vm.fieldErrors.newPassword} onChange={(event) => vm.setNewPassword(event.target.value)} />
              <FormField id="confirmPassword" label={t('auth.forgot.confirmNewPasswordLabel')} type="password" value={vm.confirmPassword} error={vm.fieldErrors.confirmPassword} onChange={(event) => vm.setConfirmPassword(event.target.value)} />
            </>
          ) : (
            <FormField id="email" label={t('auth.register.emailLabel')} type="email" autoComplete="email" value={vm.email} error={vm.fieldErrors.email} onChange={(event) => vm.setEmail(event.target.value)} />
          )}
          <button className={AUTH_SUBMIT_BUTTON_CLASS} disabled={vm.isSubmitting} type="submit">
            {t(vm.isSubmitting ? 'auth.login.submitting' : vm.otpId ? 'auth.forgot.resetBtn' : 'auth.forgot.sendOtpBtn')}
            <Icon className="size-4.5" name="arrowRight" />
          </button>
        </form>
      )}
    </AuthCard>
  )
}
