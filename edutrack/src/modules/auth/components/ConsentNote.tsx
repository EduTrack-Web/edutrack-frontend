import { Link } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

const LINK_CLASS = 'font-semibold text-palette-700 hover:underline dark:text-palette-200'

export function ConsentNote({ action }: { action: 'register' | 'google' }) {
  const { t } = useTranslation()
  return (
    <p className="mt-3 text-center text-[11px] leading-5 text-slate-500 dark:text-slate-400">
      {t(action === 'register' ? 'auth.consent.register' : 'auth.consent.google')}{' '}
      <Link className={LINK_CLASS} target="_blank" to="/terms">{t('auth.consent.terms')}</Link>{' '}
      {t('auth.consent.and')}{' '}
      <Link className={LINK_CLASS} target="_blank" to="/privacy-policy">{t('auth.consent.privacy')}</Link>{' '}
      {t('auth.consent.suffix')}
    </p>
  )
}
