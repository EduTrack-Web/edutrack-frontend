import { authApi } from '@/modules/auth/services/authApi'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface GoogleAuthButtonProps { mode: 'login' | 'register' }

export function GoogleAuthButton({ mode }: GoogleAuthButtonProps) {
  const { t } = useTranslation()
  return <a className="google-auth-button" href={authApi.googleLoginUrl}><img alt="" className="size-5" src="/google-g-logo.png" />{t(mode === 'login' ? 'auth.google.login' : 'auth.google.register')}</a>
}
