import { Link } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function Footer({ hasFloatingButton = false }: { hasFloatingButton?: boolean }) {
  const { t } = useTranslation()

  return (
    <footer className={`flex shrink-0 flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 px-3 py-1 text-center text-[11px] text-slate-500 dark:text-slate-400 sm:gap-x-4 sm:px-6 ${hasFloatingButton ? 'max-lg:min-h-12 max-lg:content-center max-lg:justify-start max-lg:pr-17 max-lg:pb-[env(safe-area-inset-bottom)] max-lg:text-left' : ''}`}>
      <span>© {new Date().getFullYear()} EduTrack</span>
      <Link aria-label={t('common.footer.privacy')} className="transition hover:text-palette-900 hover:underline dark:hover:text-white" to="/privacy-policy">
        <span className="sm:hidden">{t('common.footer.privacyShort')}</span>
        <span className="hidden sm:inline">{t('common.footer.privacy')}</span>
      </Link>
      <Link aria-label={t('common.footer.terms')} className="transition hover:text-palette-900 hover:underline dark:hover:text-white" to="/terms">
        <span className="sm:hidden">{t('common.footer.termsShort')}</span>
        <span className="hidden sm:inline">{t('common.footer.terms')}</span>
      </Link>
    </footer>
  )
}
