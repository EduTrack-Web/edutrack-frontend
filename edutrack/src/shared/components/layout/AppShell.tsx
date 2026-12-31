import type { PropsWithChildren } from 'react'
import { useLocation } from 'react-router-dom'

import { useAppShellViewModel } from '@/shared/viewmodels/useAppShellViewModel'
import { Footer } from '@/shared/components/layout/Footer'
import { Header } from '@/shared/components/layout/Header'
import { RouteProgress } from '@/shared/components/layout/RouteProgress'
import { Sidebar } from '@/shared/components/layout/Sidebar'

export function AppShell({ children }: PropsWithChildren) {
  const viewModel = useAppShellViewModel()
  const location = useLocation()
  const isChatWorkspace = location.pathname === '/chat' || location.pathname.startsWith('/chat/')
  const isListWithBottomBar = /^\/(?:notes|notifications)\/?$/u.test(location.pathname)
  const isCalendarWorkspace = location.pathname === '/calendar' || location.pathname.startsWith('/calendar/')

  return (
    <div className={`${isChatWorkspace ? 'h-dvh min-h-0 overflow-clip' : isCalendarWorkspace ? 'min-h-dvh lg:h-dvh lg:min-h-0 lg:overflow-hidden' : 'min-h-dvh'} transition-[padding] duration-300 ${viewModel.isCollapsed ? 'md:pl-23' : 'md:pl-73'}`}>
      <RouteProgress />
      <Sidebar collapsed={viewModel.isCollapsed} items={viewModel.navigationItems} mobileOpen={viewModel.isMobileSidebarOpen} onCloseMobile={viewModel.closeMobileSidebar} onToggleCollapsed={viewModel.toggleCollapsed} />
      <div className={`flex flex-col ${isChatWorkspace ? 'h-dvh min-h-0' : isCalendarWorkspace ? 'min-h-dvh lg:h-dvh lg:min-h-0' : 'min-h-dvh'}`}>
        <Header onOpenSidebar={viewModel.openMobileSidebar} />
        <main className={isChatWorkspace ? 'min-h-0 flex-1 overflow-hidden p-3 pb-0 sm:pb-1' : isCalendarWorkspace ? 'flex-1 p-3 lg:min-h-0 lg:overflow-hidden lg:pb-1' : isListWithBottomBar ? 'flex flex-1 flex-col p-3' : 'flex-1 p-3'}>{children}</main>
        <Footer hasFloatingButton={isCalendarWorkspace} />
      </div>
    </div>
  )
}
