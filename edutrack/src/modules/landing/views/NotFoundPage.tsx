import { Link } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { HeaderControls } from '@/shared/components/layout/HeaderControls'
import { Logo } from '@/shared/components/layout/Logo'
import { Footer } from '@/shared/components/layout/Footer'

/** Đường dẫn không tồn tại, dùng cho cả người đã và chưa đăng nhập. */
export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <main className="flex min-h-screen flex-col px-4 py-3">
      <header className="flex items-center justify-between gap-2">
        <Logo />
        <div className="flex items-center gap-2"><HeaderControls /></div>
      </header>
      <section className="grid flex-1 place-content-center justify-items-center gap-3 text-center">
        <p className="text-6xl font-black text-palette-700 dark:text-palette-200">404</p>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t('common.notFound.title')}</h1>
        <p className="max-w-sm text-sm text-slate-600 dark:text-slate-300">{t('common.notFound.description')}</p>
        <Link className="primary-button mt-2 h-11 px-5" to="/">{t('common.notFound.back')}</Link>
      </section>
      <Footer />
    </main>
  )
}
