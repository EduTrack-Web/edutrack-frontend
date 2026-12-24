import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { Icon } from '@/shared/components/Icon'
import { AUTH_SUBMIT_BUTTON_CLASS, AuthCard } from '@/modules/auth/components/AuthCard'
import { ConsentNote } from '@/modules/auth/components/ConsentNote'
import { FormField } from '@/modules/auth/components/FormField'
import { GoogleAuthButton } from '@/modules/auth/components/GoogleAuthButton'
import { OtpResendButton } from '@/modules/auth/components/OtpResendButton'
import { useLoginViewModel } from '@/modules/auth/viewmodels/useLoginViewModel'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useToast } from '@/shared/viewmodels/useToast'

const googleErrorKeys: Readonly<Record<string, 'auth.login.oauth.GOOGLE_LINK_REQUIRED' | 'auth.login.oauth.GOOGLE_ACCESS_DENIED' | 'auth.login.oauth.GOOGLE_AUTH_SESSION_EXPIRED' | 'auth.login.oauth.GOOGLE_OAUTH_NOT_CONFIGURED' | 'auth.login.oauth.GOOGLE_PROVIDER_UNAVAILABLE'>> = {
  GOOGLE_LINK_REQUIRED: 'auth.login.oauth.GOOGLE_LINK_REQUIRED',
  GOOGLE_ACCESS_DENIED: 'auth.login.oauth.GOOGLE_ACCESS_DENIED',
  GOOGLE_AUTH_SESSION_EXPIRED: 'auth.login.oauth.GOOGLE_AUTH_SESSION_EXPIRED',
  GOOGLE_OAUTH_NOT_CONFIGURED: 'auth.login.oauth.GOOGLE_OAUTH_NOT_CONFIGURED',
  GOOGLE_PROVIDER_UNAVAILABLE: 'auth.login.oauth.GOOGLE_PROVIDER_UNAVAILABLE',
}

export function LoginPage() {
  const vm = useLoginViewModel()
  const { showToast } = useToast()
  const { t } = useTranslation()
  const oauthHandled = useRef(false)
  const [searchParams] = useSearchParams()
  const oauthError = searchParams.get('oauthError')
  const oauthMessage = oauthError
    ? t(googleErrorKeys[oauthError] ?? 'auth.login.oauth.fallback')
    : undefined
  useEffect(() => {
    if (oauthMessage && !oauthHandled.current) {
      oauthHandled.current = true
      showToast(oauthMessage, oauthError === 'GOOGLE_LINK_REQUIRED' ? 'warning' : 'error')
    }
  }, [oauthError, oauthMessage, showToast])
  return (
    <AuthCard title={t('auth.login.title')} description={t(vm.otpMode ? 'auth.login.otpDesc' : 'auth.login.desc')} footer={<>{t('auth.login.noAccount')} <Link className="font-bold text-palette-700 hover:underline dark:text-palette-200" to="/register">{t('auth.login.createNewAccount')}</Link></>}>
      <form className="space-y-4" noValidate onSubmit={(event) => void vm.submit(event)}>
        {vm.otpMode ? <><FormField id="otp" label={t('auth.login.otpLabel')} inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={vm.otp} error={vm.fieldErrors.otp} onChange={(event) => vm.setOtp(event.target.value.replace(/\D/g, ''))} />{vm.otpId && <OtpResendButton otpId={vm.otpId} purpose={vm.otpMode === 'two-factor' ? 'login-2fa' : 'registration'} onResent={vm.setOtpId} />}</> : <><FormField id="identifier" label={t('auth.login.identifierLabel')} autoComplete="username" value={vm.identifier} error={vm.fieldErrors.identifier} onChange={(event) => vm.setIdentifier(event.target.value)} /><FormField id="password" label={t('auth.login.passwordLabel')} type="password" autoComplete="current-password" value={vm.password} error={vm.fieldErrors.password} onChange={(event) => vm.setPassword(event.target.value)} /><div className="text-right"><Link className="text-sm font-bold text-palette-700 hover:underline dark:text-palette-200" to="/forgot-password">{t('auth.login.forgotPassword')}</Link></div></>}
        <button
          className={AUTH_SUBMIT_BUTTON_CLASS}
          disabled={vm.isSubmitting}
          type="submit"
        >
          {t(vm.isSubmitting ? 'auth.login.submitting' : vm.otpMode ? 'auth.login.confirmOtp' : 'auth.login.submit')}
          <Icon className="size-4.5" name="arrowRight" />
        </button>
      </form>
      {!vm.otpMode && <><div className="my-6 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400"><span className="h-px flex-1 bg-palette-200 dark:bg-white/10" />{t('auth.login.or')}<span className="h-px flex-1 bg-palette-200 dark:bg-white/10" /></div><GoogleAuthButton mode="login" /><ConsentNote action="google" /></>}
    </AuthCard>
  )
}
