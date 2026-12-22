import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  CleanupTarget,
  MaintenanceDetailResult,
  MaintenanceDetailTarget,
  MaintenanceSummary,
} from '@/modules/admin/models/admin.types'
import { adminApi } from '@/modules/admin/services/admin.api'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'

interface UseAdminMaintenanceViewModelParams {
  enabled: boolean
  showToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void
  onPendingUsersDeleted?: () => void
}

export function useAdminMaintenanceViewModel({
  enabled,
  showToast,
  onPendingUsersDeleted,
}: UseAdminMaintenanceViewModelParams) {
  const { t, tApi } = useTranslation()
  const [maintenanceSummary, setMaintenanceSummary] = useState<MaintenanceSummary | null>(null)
  const [pendingDays, setPendingDays] = useState(7)
  const [notificationDays, setNotificationDays] = useState(30)
  const [isLoadingMaintenance, setIsLoadingMaintenance] = useState(false)
  const [maintenanceError, setMaintenanceError] = useState<string | null>(null)
  const [confirmCleanupTarget, setConfirmCleanupTarget] = useState<CleanupTarget | null>(null)
  const [isRunningCleanup, setIsRunningCleanup] = useState(false)
  const [maintenanceDetail, setMaintenanceDetail] = useState<MaintenanceDetailResult | null>(null)
  const [isLoadingMaintenanceDetail, setIsLoadingMaintenanceDetail] = useState(false)

  const requestSeqRef = useRef(0)

  const fetchMaintenance = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoadingMaintenance(true)
    setMaintenanceError(null)
    try {
      const response = await adminApi.getMaintenanceSummary(pendingDays, notificationDays)
      if (seq !== requestSeqRef.current) return
      setMaintenanceSummary(response.data)
    } catch (error: unknown) {
      if (seq !== requestSeqRef.current) return
      setMaintenanceError(
        error instanceof ApiError
          ? error.message
          : t('admin.maintenance.errorLoad'),
      )
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoadingMaintenance(false)
      }
    }
  }, [notificationDays, pendingDays, t])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchMaintenance()
    })
    return () => {
      cancelled = true
    }
  }, [enabled, fetchMaintenance])

  const handlePendingDaysChange = (days: number) => {
    setPendingDays(days)
  }

  const handleNotificationDaysChange = (days: number) => {
    setNotificationDays(days)
  }

  const submitCleanup = async () => {
    if (!confirmCleanupTarget || isRunningCleanup) return
    setIsRunningCleanup(true)
    try {
      const response = await adminApi.runMaintenanceCleanup({
        target: confirmCleanupTarget,
        pendingDays,
        notificationDays,
      })
      setMaintenanceSummary(response.data.summary)
      setConfirmCleanupTarget(null)
      showToast(tApi(response.message, 'admin.maintenance.toastCleanSuccess'), 'success')
      if (response.data.deleted.pendingUsers > 0) {
        onPendingUsersDeleted?.()
      }
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : t('admin.maintenance.errorClean'),
        'error',
      )
    } finally {
      setIsRunningCleanup(false)
    }
  }

  const openMaintenanceDetail = async (target: MaintenanceDetailTarget) => {
    setIsLoadingMaintenanceDetail(true)
    setMaintenanceDetail(null)
    try {
      const response = await adminApi.getMaintenanceItems(target, pendingDays, notificationDays)
      setMaintenanceDetail(response.data)
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError
          ? error.message
          : t('admin.maintenance.errorDetail'),
        'error',
      )
    } finally {
      setIsLoadingMaintenanceDetail(false)
    }
  }

  const closeMaintenanceDetail = () => {
    setMaintenanceDetail(null)
  }

  return {
    maintenanceSummary,
    pendingDays,
    notificationDays,
    isLoadingMaintenance,
    maintenanceError,
    confirmCleanupTarget,
    setConfirmCleanupTarget,
    isRunningCleanup,
    fetchMaintenance,
    handlePendingDaysChange,
    handleNotificationDaysChange,
    submitCleanup,
    maintenanceDetail,
    isLoadingMaintenanceDetail,
    openMaintenanceDetail,
    closeMaintenanceDetail,
  }
}
