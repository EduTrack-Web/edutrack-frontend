import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { useAdminHealthViewModel } from '@/modules/admin/viewmodels/useAdminHealthViewModel'
import { useAdminMaintenanceViewModel } from '@/modules/admin/viewmodels/useAdminMaintenanceViewModel'
import { useAdminReportsViewModel } from '@/modules/admin/viewmodels/useAdminReportsViewModel'
import { useAdminStatsViewModel } from '@/modules/admin/viewmodels/useAdminStatsViewModel'
import { useAdminUsersViewModel } from '@/modules/admin/viewmodels/useAdminUsersViewModel'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useToast } from '@/shared/viewmodels/useToast'

export type AdminTab = 'users' | 'reports' | 'stats' | 'maintenance' | 'health'

const VALID_ADMIN_TABS: readonly AdminTab[] = ['users', 'reports', 'stats', 'maintenance', 'health']
const ADMIN_LAST_TAB_STORAGE_KEY = 'edutrack_admin_last_tab'

const isAdminTab = (value: string | undefined): value is AdminTab =>
  Boolean(value && (VALID_ADMIN_TABS as readonly string[]).includes(value))

const getStoredAdminTab = (): AdminTab => {
  try {
    const raw = window.sessionStorage.getItem(ADMIN_LAST_TAB_STORAGE_KEY)
    return isAdminTab(raw ?? undefined) ? (raw as AdminTab) : 'users'
  } catch {
    return 'users'
  }
}

const saveStoredAdminTab = (tab: AdminTab): void => {
  try {
    window.sessionStorage.setItem(ADMIN_LAST_TAB_STORAGE_KEY, tab)
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function useAdminViewModel() {
  const { user: currentUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { tab: tabParam } = useParams<{ tab?: string }>()

  const activeTab: AdminTab = isAdminTab(tabParam)
    ? tabParam
    : tabParam
      ? 'users'
      : getStoredAdminTab()

  useEffect(() => {
    if (!isAdminTab(tabParam)) {
      const targetTab = tabParam ? 'users' : getStoredAdminTab()
      void navigate(`/admin/${targetTab}`, { replace: true })
      return
    }
    saveStoredAdminTab(tabParam)
  }, [navigate, tabParam])

  const [visitedTabs, setVisitedTabs] = useState<Record<AdminTab, boolean>>(() => ({
    users: activeTab === 'users',
    reports: activeTab === 'reports',
    stats: activeTab === 'stats',
    maintenance: activeTab === 'maintenance',
    health: activeTab === 'health',
  }))

  const setActiveTab = useCallback(
    (nextTab: AdminTab) => {
      saveStoredAdminTab(nextTab)
      setVisitedTabs((prev) => (prev[nextTab] ? prev : { ...prev, [nextTab]: true }))
      if (tabParam !== nextTab) {
        void navigate(`/admin/${nextTab}`)
      }
    },
    [navigate, tabParam],
  )

  const usersVm = useAdminUsersViewModel({
    enabled: visitedTabs.users || activeTab === 'users',
    showToast,
  })

  const reportsVm = useAdminReportsViewModel({
    enabled: visitedTabs.reports || activeTab === 'reports',
    showToast,
    onUserLocked: () => {
      if (visitedTabs.users || activeTab === 'users') {
        void usersVm.fetchUsers()
      }
    },
  })

  const statsVm = useAdminStatsViewModel({
    enabled: visitedTabs.stats || activeTab === 'stats',
    showToast,
  })

  const maintenanceVm = useAdminMaintenanceViewModel({
    enabled: visitedTabs.maintenance || activeTab === 'maintenance',
    showToast,
    onPendingUsersDeleted: () => {
      if (visitedTabs.users || activeTab === 'users') {
        void usersVm.fetchUsers()
      }
    },
  })

  const healthVm = useAdminHealthViewModel({
    enabled: visitedTabs.health || activeTab === 'health',
  })

  return {
    currentUserId: currentUser?.id,
    activeTab,
    setActiveTab,
    ...usersVm,
    ...healthVm,
    ...reportsVm,
    ...statsVm,
    ...maintenanceVm,
  }
}
