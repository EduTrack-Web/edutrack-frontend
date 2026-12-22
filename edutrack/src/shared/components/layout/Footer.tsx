import { Link } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function Footer() {
  const { language } = useTranslation()
  const isEn = language === 'EN'

  return (
    <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-4 text-center text-xs text-slate-500 dark:text-slate-400 sm:px-6">
      <span>© {new Date().getFullYear()} EduTrack</span>
      <Link className="transition hover:text-palette-900 hover:underline dark:hover:text-white" to="/privacy-policy">
        {isEn ? 'Privacy Policy' : 'Chính sách quyền riêng tư'}
      </Link>
      <Link className="transition hover:text-palette-900 hover:underline dark:hover:text-white" to="/terms">
        {isEn ? 'Terms of Service' : 'Điều khoản dịch vụ'}
      </Link>
    </footer>
  )
}
