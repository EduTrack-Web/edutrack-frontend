import { Link } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

/** `compact`: bản mỏng cho màn làm việc cao đúng bằng cửa sổ (Lịch, Trò chuyện). */
export function Footer({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation()

  return (
    <footer className={`flex shrink-0 flex-wrap items-center justify-center gap-x-4 gap-y-0.5 px-4 text-center text-slate-500 dark:text-slate-400 sm:px-6 ${compact ? 'py-1 text-[11px]' : 'py-4 text-xs'}`}>
      <span>© {new Date().getFullYear()} EduTrack</span>
      <Link className="transition hover:text-palette-900 hover:underline dark:hover:text-white" to="/privacy-policy">
        {t('common.footer.privacy')}
      </Link>
      <Link className="transition hover:text-palette-900 hover:underline dark:hover:text-white" to="/terms">
        {t('common.footer.terms')}
      </Link>
    </footer>
  )
}
