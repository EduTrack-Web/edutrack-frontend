import { useEffect, useMemo, useState } from 'react'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useChatUnread } from '@/modules/chat/viewmodels/chatUnreadContext'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useUnseenNoteAccessRequests } from '@/modules/notes/viewmodels/useUnseenNoteAccessRequests'
import type { NavigationItem } from '@/shared/models/navigation'

export function useAppShellViewModel() {
  const { user } = useAuth()
  const { unreadConversationCount, unseenRequestCount } = useChatUnread()
  const chatBadgeCount = unreadConversationCount + unseenRequestCount
  const noteRequestCount = useUnseenNoteAccessRequests()
  const { t } = useTranslation()

  const navigationItems = useMemo<readonly NavigationItem[]>(() => {
    const baseNavigationItems: readonly NavigationItem[] = [
      { label: t('common.nav.dashboard'), icon: 'dashboard', to: '/dashboard', available: true },
      { label: t('common.nav.calendar'), icon: 'calendar', to: '/calendar', available: true },
      { label: t('common.nav.notes'), icon: 'notes', to: '/notes', available: true },
      { label: t('common.nav.chat'), icon: 'chat', to: '/chat', available: true },
      { label: t('common.nav.account'), icon: 'account', to: '/account', available: true },
    ]
    const badges: Record<string, Pick<NavigationItem, 'badge' | 'badgeLabel'>> = {
      '/chat': { badge: chatBadgeCount, badgeLabel: t('common.sidebar.unreadAria', { count: chatBadgeCount }) },
      '/notes': { badge: noteRequestCount, badgeLabel: t('common.sidebar.noteRequestsAria', { count: noteRequestCount }) },
    }
    const withBadge = baseNavigationItems.map((item) => ({ ...item, ...badges[item.to] }))
    if (user?.role === 'admin') {
      return [
        ...withBadge,
        { label: t('common.nav.admin'), icon: 'admin', to: '/admin', available: true },
      ]
    }
    return withBadge
  }, [chatBadgeCount, noteRequestCount, t, user?.role])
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
