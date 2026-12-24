 import { Link } from 'react-router-dom'

import { Icon } from '@/shared/components/Icon'
import { AUTH_SUBMIT_BUTTON_CLASS, AuthCard } from '@/modules/auth/components/AuthCard'
import { ConsentNote } from '@/modules/auth/components/ConsentNote'
import { FormField } from '@/modules/auth/components/FormField'
import { GoogleAuthButton } from '@/modules/auth/components/GoogleAuthButton'
import { OtpResendButton } from '@/modules/auth/components/OtpResendButton'
import { useRegisterViewModel } from '@/modules/auth/viewmodels/useRegisterViewModel'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function RegisterPage() {
  const vm = useRegisterViewModel()
  const { t } = useTranslation()
  return (
    <AuthCard title={t(vm.otpId ? 'auth.register.verifyTitle' : 'auth.register.title')} description={t(vm.otpId ? 'auth.register.verifyDesc' : 'auth.register.desc')} footer={<>{t('auth.register.hasAccount')} <Link className="font-bold text-palette-700 hover:underline dark:text-palette-200" to="/login">{t('auth.register.loginLink')}</Link></>}>
      <form className="space-y-3" noValidate onSubmit={(event) => void vm.submit(event)}>
        {vm.otpId ? <><FormField id="otp" label={t('auth.login.otpLabel')} inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={vm.otp} error={vm.fieldErrors.otp} onChange={(event) => vm.setOtp(event.target.value.replace(/\D/g, ''))} /><OtpResendButton otpId={vm.otpId} purpose="registration" onResent={vm.setOtpId} /></> : <><FormField id="fullName" label={t('auth.register.fullNameLabel')} autoComplete="name" value={vm.form.fullName} error={vm.fieldErrors.fullName} onChange={(event) => vm.update('fullName', event.target.value)} /><FormField id="email" label={t('auth.register.emailLabel')} type="email" autoComplete="email" value={vm.form.email} error={vm.fieldErrors.email} onChange={(event) => vm.update('email', event.target.value)} /><FormField id="password" label={t('auth.register.passwordLabel')} type="password" autoComplete="new-password" value={vm.form.password} error={vm.fieldErrors.password} onChange={(event) => vm.update('password', event.target.value)} /><FormField id="confirmPassword" label={t('auth.register.confirmPasswordLabel')} type="password" autoComplete="new-password" value={vm.form.confirmPassword} error={vm.fieldErrors.confirmPassword} onChange={(event) => vm.update('confirmPassword', event.target.value)} /><p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{t('auth.register.passwordHint')}</p></>}
        <button
          className={AUTH_SUBMIT_BUTTON_CLASS}
          disabled={vm.isSubmitting}
          type="submit"
        >
          {t(vm.isSubmitting ? 'auth.login.submitting' : vm.otpId ? 'auth.register.verifyBtn' : 'auth.register.submit')}
          <Icon className="size-4.5 shrink-0" name="arrowRight" />
        </button>
      </form>
      {!vm.otpId && <><div className="my-4 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400"><span className="h-px flex-1 bg-palette-200 dark:bg-white/10" />{t('auth.login.or')}<span className="h-px flex-1 bg-palette-200 dark:bg-white/10" /></div><GoogleAuthButton mode="register" /><ConsentNote action="register" /></>}
    </AuthCard>
  )
}
