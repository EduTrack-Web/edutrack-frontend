import { useEffect, useMemo, useState } from 'react'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useChatUnread } from '@/modules/chat/viewmodels/chatUnreadContext'
import type { NavigationItem } from '@/shared/models/navigation'

const baseNavigationItems: readonly NavigationItem[] = [
  { label: 'Tổng quan', icon: 'dashboard', to: '/dashboard', available: true },
  { label: 'Lịch trình', icon: 'calendar', to: '/calendar', available: true },
  { label: 'Ghi chú', icon: 'notes', to: '/notes', available: true },
  { label: 'Trò chuyện', icon: 'chat', to: '/chat', available: true },
  { label: 'Tài khoản', icon: 'account', to: '/account', available: true },
]

export function useAppShellViewModel() {
  const { user } = useAuth()
  const { unreadConversationCount } = useChatUnread()
  const navigationItems = useMemo<readonly NavigationItem[]>(() => {
    const withBadge = baseNavigationItems.map((item) =>
      item.to === '/chat' && unreadConversationCount > 0
        ? { ...item, badge: unreadConversationCount }
        : item,
    )
    if (user?.role === 'admin') {
      return [
        ...withBadge,
        { label: 'Quản trị', icon: 'admin', to: '/admin', available: true },
      ]
    }
    return withBadge
  }, [unreadConversationCount, user?.role])
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const stored = localStorage.getItem('edutrack-sidebar')
    if (stored) return stored === 'collapsed'
    return false
  })
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)

  useEffect(() => { localStorage.setItem('edutrack-sidebar', isCollapsed ? 'collapsed' : 'expanded') }, [isCollapsed])
  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)')
    const handleChange = (event: MediaQueryListEvent) => {
      setIsMobile(event.matches)
      if (!event.matches) setIsMobileSidebarOpen(false)
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  return {
    isCollapsed: isMobile ? false : isCollapsed,
    isMobileSidebarOpen,
    navigationItems,
    toggleCollapsed: () => setIsCollapsed((current) => !current),
    openMobileSidebar: () => setIsMobileSidebarOpen(true),
    closeMobileSidebar: () => setIsMobileSidebarOpen(false),
  }
}
