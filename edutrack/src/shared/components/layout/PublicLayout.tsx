import { Outlet, Link, useLocation } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import { HeaderControls } from '@/shared/components/layout/HeaderControls'
import { Logo } from '@/shared/components/layout/Logo'
import { Footer } from '@/shared/components/layout/Footer'

export function PublicLayout() {
  const { pathname } = useLocation()
  const { t } = useTranslation()
  const onLogin = pathname === '/login'
  // Các trang này tự có footer riêng ở cuối nội dung.
  const hasOwnFooter = pathname === '/' || pathname === '/privacy-policy' || pathname === '/terms'

  return (
    <div className="min-h-screen">
      <header className="glass-header fixed inset-x-3 top-3 z-40 flex min-h-16 items-center rounded-[22px] px-4 sm:inset-x-4 sm:px-6">
        <Logo hideTextOnMobile />
        <div className="ml-auto flex items-center gap-2">
          <HeaderControls />
          {onLogin ? (
            <Link className="secondary-button h-11 px-3 sm:px-4" to="/register">
              <span className="hidden sm:inline">{t('common.public.createAccount')}</span>
              <span className="sm:hidden">{t('common.public.registerShort')}</span>
            </Link>
          ) : (
            <Link className="primary-button h-11 px-3 sm:px-4" to="/login">
              <Icon name="login" />
              <span className="hidden sm:inline">{t('common.public.login')}</span>
            </Link>
          )}
        </div>
      </header>
      <main className={`pt-24 ${hasOwnFooter ? 'min-h-screen' : ''}`}><Outlet /></main>
      {!hasOwnFooter && <Footer />}
    </div>
  )
}
