import { useCallback, useEffect, useState } from 'react'

import type {
  AdminReportDetail,
  AdminReportListItem,
  AdminReportsSummary,
  AdminStatsOverview,
  AdminStatsQueryParams,
  AdminUserItem,
  AdminUserRole,
  AdminUserRoleFilter,
  AdminUserStatusFilter,
  AdminUsersPagination,
  AdminUsersSummary,
  CleanupTarget,
  MaintenanceDetailResult,
  MaintenanceDetailTarget,
  MaintenanceSummary,
  ResolveReportPayload,
  StatsPreset,
  SystemHealthReport,
  ViolationReportReasonFilter,
  ViolationReportStatusFilter,
} from '@/modules/admin/models/admin.types'
import { adminApi } from '@/modules/admin/services/admin.api'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

export type AdminTab = 'users' | 'reports' | 'stats' | 'maintenance' | 'health'

const DEFAULT_PAGINATION: AdminUsersPagination = {
  page: 1,
  limit: 15,
  totalItems: 0,
  totalPages: 1,
}

const DEFAULT_SUMMARY: AdminUsersSummary = {
  total: 0,
  active: 0,
  pending: 0,
  locked: 0,
}

export function useAdminViewModel() {
  const { user: currentUser } = useAuth()
  const { showToast } = useToast()

  const [activeTab, setActiveTab] = useState<AdminTab>('users')

  // Users state
  const [users, setUsers] = useState<AdminUserItem[]>([])
  const [pagination, setPagination] = useState<AdminUsersPagination>(DEFAULT_PAGINATION)
  const [summary, setSummary] = useState<AdminUsersSummary>(DEFAULT_SUMMARY)
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<AdminUserStatusFilter>('all')
  const [roleFilter, setRoleFilter] = useState<AdminUserRoleFilter>('all')
  const [page, setPage] = useState(1)
  const [isLoadingUsers, setIsLoadingUsers] = useState(true)
  const [usersError, setUsersError] = useState<string | null>(null)

  // Modals state
  const [detailUser, setDetailUser] = useState<AdminUserItem | null>(null)
  const [lockTarget, setLockTarget] = useState<AdminUserItem | null>(null)
  const [lockReason, setLockReason] = useState('')
  const [lockReasonError, setLockReasonError] = useState<string | null>(null)
  const [unlockTarget, setUnlockTarget] = useState<AdminUserItem | null>(null)
  const [roleChangeTarget, setRoleChangeTarget] = useState<{
    user: AdminUserItem
    nextRole: AdminUserRole
  } | null>(null)
  const [revokeSessionsTarget, setRevokeSessionsTarget] = useState<AdminUserItem | null>(null)
  const [isSubmittingAction, setIsSubmittingAction] = useState(false)

  // System health state
  const [healthReport, setHealthReport] = useState<SystemHealthReport | null>(null)
  const [isLoadingHealth, setIsLoadingHealth] = useState(true)
  const [healthError, setHealthError] = useState<string | null>(null)

  // Reports state
  const [reports, setReports] = useState<AdminReportListItem[]>([])
  const [reportsPagination, setReportsPagination] = useState<AdminUsersPagination>(DEFAULT_PAGINATION)
  const [reportsSummary, setReportsSummary] = useState<AdminReportsSummary>({
    total: 0,
    pending: 0,
    resolved: 0,
    dismissed: 0,
  })
  const [reportStatusFilter, setReportStatusFilter] =
    useState<ViolationReportStatusFilter>('pending')
  const [reportReasonFilter, setReportReasonFilter] = useState<ViolationReportReasonFilter>('all')
  const [reportPage, setReportPage] = useState(1)
  const [isLoadingReports, setIsLoadingReports] = useState(true)
  const [reportsError, setReportsError] = useState<string | null>(null)
  const [selectedReportDetail, setSelectedReportDetail] = useState<AdminReportDetail | null>(null)
  const [isLoadingReportDetail, setIsLoadingReportDetail] = useState(false)
  const [isResolvingReport, setIsResolvingReport] = useState(false)
  const [reportFieldErrors, setReportFieldErrors] = useState<Record<string, string>>({})

  // Stats state
  const [statsOverview, setStatsOverview] = useState<AdminStatsOverview | null>(null)
  const [statsPreset, setStatsPreset] = useState<StatsPreset>('30d')
  const [statsFromDate, setStatsFromDate] = useState('')
  const [statsToDate, setStatsToDate] = useState('')
  const [appliedStatsQuery, setAppliedStatsQuery] = useState<AdminStatsQueryParams>({
    preset: '30d',
  })
  const [statsDateErrors, setStatsDateErrors] = useState<Record<string, string>>({})
  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [isExportingStats, setIsExportingStats] = useState(false)
  const [statsError, setStatsError] = useState<string | null>(null)

  // Maintenance state
  const [maintenanceSummary, setMaintenanceSummary] = useState<MaintenanceSummary | null>(null)
  const [pendingDays, setPendingDays] = useState(7)
  const [notificationDays, setNotificationDays] = useState(30)
  const [isLoadingMaintenance, setIsLoadingMaintenance] = useState(true)
  const [maintenanceError, setMaintenanceError] = useState<string | null>(null)
  const [confirmCleanupTarget, setConfirmCleanupTarget] = useState<CleanupTarget | null>(null)
  const [isRunningCleanup, setIsRunningCleanup] = useState(false)
  const [maintenanceDetail, setMaintenanceDetail] = useState<MaintenanceDetailResult | null>(null)
  const [isLoadingMaintenanceDetail, setIsLoadingMaintenanceDetail] = useState(false)

  const fetchUsers = useCallback(async () => {
    setIsLoadingUsers(true)
    setUsersError(null)
    try {
      const response = await adminApi.getUsers({
        page,
        limit: 15,
        search: appliedSearch,
        status: statusFilter,
        role: roleFilter,
      })
      setUsers(response.data.items)
      setPagination(response.data.pagination)
      setSummary(response.data.summary)
    } catch (error: unknown) {
      const message = error instanceof ApiError ? error.message : 'Không thể tải danh sách người dùng.'
      setUsersError(message)
    } finally {
      setIsLoadingUsers(false)
    }
  }, [appliedSearch, page, roleFilter, statusFilter])

  const fetchHealth = useCallback(async () => {
    setIsLoadingHealth(true)
    setHealthError(null)
    try {
      const response = await adminApi.getSystemHealth()
      setHealthReport(response.data)
    } catch (error: unknown) {
      const message = error instanceof ApiError ? error.message : 'Không thể kiểm tra sức khỏe hệ thống.'
      setHealthError(message)
    } finally {
      setIsLoadingHealth(false)
    }
  }, [])

  const fetchReports = useCallback(async () => {
    setIsLoadingReports(true)
    setReportsError(null)
    try {
      const response = await adminApi.getReports({
        page: reportPage,
        limit: 15,
        status: reportStatusFilter,
        reasonCategory: reportReasonFilter,
      })
      setReports(response.data.items)
      setReportsPagination(response.data.pagination)
      setReportsSummary(response.data.summary)
    } catch (error: unknown) {
      const message =
        error instanceof ApiError ? error.message : 'Không thể tải danh sách báo cáo vi phạm.'
      setReportsError(message)
    } finally {
      setIsLoadingReports(false)
    }
  }, [reportPage, reportReasonFilter, reportStatusFilter])

  useEffect(() => {
    let cancelled = false
    adminApi
      .getReports({
        page: reportPage,
        limit: 15,
        status: reportStatusFilter,
        reasonCategory: reportReasonFilter,
      })
      .then((response) => {
        if (cancelled) return
        setReports(response.data.items)
        setReportsPagination(response.data.pagination)
        setReportsSummary(response.data.summary)
        setReportsError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setReportsError(
          error instanceof ApiError ? error.message : 'Không thể tải danh sách báo cáo vi phạm.',
        )
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingReports(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [reportPage, reportReasonFilter, reportStatusFilter])

  const fetchStats = useCallback(async () => {
    setIsLoadingStats(true)
    setStatsError(null)
    try {
      const response = await adminApi.getStatsOverview(appliedStatsQuery)
      setStatsOverview(response.data)
      setStatsFromDate(response.data.range.from)
      setStatsToDate(response.data.range.to)
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.fieldErrors) {
          setStatsDateErrors(error.fieldErrors)
        }
        setStatsError(error.message)
      } else {
        setStatsError('Không thể tải dữ liệu thống kê hệ thống.')
      }
    } finally {
      setIsLoadingStats(false)
    }
  }, [appliedStatsQuery])

  useEffect(() => {
    let cancelled = false
    adminApi
      .getStatsOverview(appliedStatsQuery)
      .then((response) => {
        if (cancelled) return
        setStatsOverview(response.data)
        setStatsFromDate(response.data.range.from)
        setStatsToDate(response.data.range.to)
        setStatsError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (error instanceof ApiError) {
          if (error.fieldErrors) {
            setStatsDateErrors(error.fieldErrors)
          }
          setStatsError(error.message)
        } else {
          setStatsError('Không thể tải dữ liệu thống kê hệ thống.')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingStats(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [appliedStatsQuery])

  const fetchMaintenance = useCallback(async () => {
    setIsLoadingMaintenance(true)
    setMaintenanceError(null)
    try {
      const response = await adminApi.getMaintenanceSummary(pendingDays, notificationDays)
      setMaintenanceSummary(response.data)
    } catch (error: unknown) {
      setMaintenanceError(
        error instanceof ApiError
          ? error.message
          : 'Không thể tải thông tin dọn dẹp dữ liệu.',
      )
    } finally {
      setIsLoadingMaintenance(false)
    }
  }, [notificationDays, pendingDays])

  useEffect(() => {
    let cancelled = false
    adminApi
      .getMaintenanceSummary(pendingDays, notificationDays)
      .then((response) => {
        if (cancelled) return
        setMaintenanceSummary(response.data)
        setMaintenanceError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setMaintenanceError(
          error instanceof ApiError
            ? error.message
            : 'Không thể tải thông tin dọn dẹp dữ liệu.',
        )
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingMaintenance(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [notificationDays, pendingDays])

  useEffect(() => {
    let cancelled = false
    adminApi
      .getUsers({
        page,
        limit: 15,
        search: appliedSearch,
        status: statusFilter,
        role: roleFilter,
      })
      .then((response) => {
        if (cancelled) return
        setUsers(response.data.items)
        setPagination(response.data.pagination)
        setSummary(response.data.summary)
        setUsersError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setUsersError(
          error instanceof ApiError ? error.message : 'Không thể tải danh sách người dùng.',
        )
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingUsers(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [appliedSearch, page, roleFilter, statusFilter])

  useEffect(() => {
    let cancelled = false
    adminApi
      .getSystemHealth()
      .then((response) => {
        if (cancelled) return
        setHealthReport(response.data)
        setHealthError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setHealthError(
          error instanceof ApiError ? error.message : 'Không thể kiểm tra sức khỏe hệ thống.',
        )
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingHealth(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  const applySearch = () => {
    setIsLoadingUsers(true)
    setPage(1)
    setAppliedSearch(searchInput.trim())
  }

  const resetFilters = () => {
    setIsLoadingUsers(true)
    setSearchInput('')
    setAppliedSearch('')
    setStatusFilter('all')
    setRoleFilter('all')
    setPage(1)
  }

  const handleStatusFilterChange = (nextStatus: AdminUserStatusFilter) => {
    setIsLoadingUsers(true)
    setStatusFilter(nextStatus)
    setPage(1)
  }

  const handleRoleFilterChange = (nextRole: AdminUserRoleFilter) => {
    setIsLoadingUsers(true)
    setRoleFilter(nextRole)
    setPage(1)
  }

  const handlePageChange = (nextPage: number) => {
    setIsLoadingUsers(true)
    setPage(nextPage)
  }

  const openLockModal = (target: AdminUserItem) => {
    setLockTarget(target)
    setLockReason('')
    setLockReasonError(null)
  }

  const closeLockModal = () => {
    if (isSubmittingAction) return
    setLockTarget(null)
    setLockReason('')
    setLockReasonError(null)
  }

  const handleLockReasonChange = (value: string) => {
    setLockReason(value)
    if (lockReasonError) {
      setLockReasonError(null)
    }
  }

  const submitLockUser = async () => {
    if (!lockTarget || isSubmittingAction) return
    const trimmed = lockReason.trim()
    if (!trimmed) {
      setLockReasonError('Vui lòng nhập lý do khóa tài khoản.')
      return
    }
    if (trimmed.length < 5 || trimmed.length > 500) {
      setLockReasonError('Lý do khóa tài khoản phải từ 5 đến 500 ký tự.')
      return
    }

    setIsSubmittingAction(true)
    try {
      const response = await adminApi.lockUser(lockTarget.id, trimmed)
      const updatedUser = response.data.user
      setUsers((prev) => prev.map((item) => (item.id === updatedUser.id ? updatedUser : item)))
      if (detailUser?.id === updatedUser.id) {
        setDetailUser(updatedUser)
      }
      setSummary((prev) => ({
        ...prev,
        active: Math.max(0, prev.active - 1),
        locked: prev.locked + 1,
      }))
      showToast(response.message ?? 'Đã khóa tài khoản người dùng.', 'success')
      setLockTarget(null)
      setLockReason('')
      setLockReasonError(null)
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.fieldErrors?.reason) {
          setLockReasonError(error.fieldErrors.reason)
          return
        }
        showToast(error.message, 'error')
      } else {
        showToast('Không thể khóa tài khoản lúc này.', 'error')
      }
    } finally {
      setIsSubmittingAction(false)
    }
  }

  const submitUnlockUser = async () => {
    if (!unlockTarget || isSubmittingAction) return
    setIsSubmittingAction(true)
    try {
      const response = await adminApi.unlockUser(unlockTarget.id)
      const updatedUser = response.data.user
      setUsers((prev) => prev.map((item) => (item.id === updatedUser.id ? updatedUser : item)))
      if (detailUser?.id === updatedUser.id) {
        setDetailUser(updatedUser)
      }
      setSummary((prev) => ({
        ...prev,
        locked: Math.max(0, prev.locked - 1),
        active: prev.active + 1,
      }))
      showToast(response.message ?? 'Đã mở khóa tài khoản thành công.', 'success')
      setUnlockTarget(null)
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : 'Không thể mở khóa tài khoản lúc này.',
        'error',
      )
    } finally {
      setIsSubmittingAction(false)
    }
  }

  const submitUpdateUserRole = async () => {
    if (!roleChangeTarget || isSubmittingAction) return
    setIsSubmittingAction(true)
    try {
      const response = await adminApi.updateUserRole(
        roleChangeTarget.user.id,
        roleChangeTarget.nextRole,
      )
      const updatedUser = response.data.user
      setUsers((prev) => prev.map((item) => (item.id === updatedUser.id ? updatedUser : item)))
      if (detailUser?.id === updatedUser.id) {
        setDetailUser(updatedUser)
      }
      showToast(response.message ?? 'Đã cập nhật vai trò người dùng.', 'success')
      setRoleChangeTarget(null)
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : 'Không thể cập nhật vai trò lúc này.',
        'error',
      )
    } finally {
      setIsSubmittingAction(false)
    }
  }

  const submitRevokeUserSessions = async () => {
    if (!revokeSessionsTarget || isSubmittingAction) return
    setIsSubmittingAction(true)
    try {
      const response = await adminApi.revokeUserSessions(revokeSessionsTarget.id)
      const updatedUser = response.data.user
      setUsers((prev) => prev.map((item) => (item.id === updatedUser.id ? updatedUser : item)))
      if (detailUser?.id === updatedUser.id) {
        setDetailUser(updatedUser)
      }
      showToast(response.message ?? 'Đã thu hồi toàn bộ phiên đăng nhập.', 'success')
      setRevokeSessionsTarget(null)
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : 'Không thể thu hồi phiên lúc này.',
        'error',
      )
    } finally {
      setIsSubmittingAction(false)
    }
  }

  const handleReportStatusChange = (nextStatus: ViolationReportStatusFilter) => {
    setIsLoadingReports(true)
    setReportStatusFilter(nextStatus)
    setReportPage(1)
  }

  const handleReportReasonChange = (nextReason: ViolationReportReasonFilter) => {
    setIsLoadingReports(true)
    setReportReasonFilter(nextReason)
    setReportPage(1)
  }

  const handleReportPageChange = (nextPage: number) => {
    setIsLoadingReports(true)
    setReportPage(nextPage)
  }

  const openReportDetail = async (reportId: string) => {
    setIsLoadingReportDetail(true)
    setSelectedReportDetail(null)
    setReportFieldErrors({})
    try {
      const response = await adminApi.getReportDetail(reportId)
      setSelectedReportDetail(response.data.report)
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : 'Không thể tải chi tiết báo cáo.',
        'error',
      )
    } finally {
      setIsLoadingReportDetail(false)
    }
  }

  const closeReportDetail = () => {
    if (isResolvingReport) return
    setSelectedReportDetail(null)
    setReportFieldErrors({})
  }

  const clearReportFieldError = (field: string) => {
    setReportFieldErrors((prev) => {
      if (!(field in prev)) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const submitResolveReport = async (
    reportId: string,
    payload: ResolveReportPayload,
  ): Promise<boolean> => {
    setIsResolvingReport(true)
    setReportFieldErrors({})
    try {
      const response = await adminApi.resolveReport(reportId, payload)
      showToast(response.message ?? 'Đã xử lý báo cáo vi phạm.', 'success')
      setSelectedReportDetail(null)
      await Promise.all([
        fetchReports(),
        payload.action === 'lock_user' ? fetchUsers() : Promise.resolve(),
      ])
      return true
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.fieldErrors) {
          setReportFieldErrors(error.fieldErrors)
          return false
        }
        showToast(error.message, 'error')
      } else {
        showToast('Không thể xử lý báo cáo lúc này.', 'error')
      }
      return false
    } finally {
      setIsResolvingReport(false)
    }
  }

  const handleSelectStatsPreset = (nextPreset: Exclude<StatsPreset, 'custom'>) => {
    setStatsDateErrors({})
    setIsLoadingStats(true)
    setStatsPreset(nextPreset)
    setAppliedStatsQuery({ preset: nextPreset })
  }

  const handleStatsFromDateChange = (value: string) => {
    setStatsFromDate(value)
    if (statsDateErrors.from) {
      setStatsDateErrors((prev) => ({ ...prev, from: '' }))
    }
  }

  const handleStatsToDateChange = (value: string) => {
    setStatsToDate(value)
    if (statsDateErrors.to) {
      setStatsDateErrors((prev) => ({ ...prev, to: '' }))
    }
  }

  const applyCustomStatsRange = () => {
    const errors: Record<string, string> = {}
    if (!statsFromDate) {
      errors.from = 'Vui lòng chọn ngày bắt đầu.'
    }
    if (!statsToDate) {
      errors.to = 'Vui lòng chọn ngày kết thúc.'
    }
    if (statsFromDate && statsToDate) {
      const fromMs = new Date(`${statsFromDate}T00:00:00Z`).getTime()
      const toMs = new Date(`${statsToDate}T00:00:00Z`).getTime()
      if (fromMs > toMs) {
        errors.from = 'Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc.'
        errors.to = 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.'
      } else {
        const diffDays = Math.floor((toMs - fromMs) / (24 * 60 * 60 * 1000)) + 1
        if (diffDays > 365) {
          errors.to = 'Khoảng thời gian thống kê tối đa là 365 ngày.'
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setStatsDateErrors(errors)
      return
    }

    setStatsDateErrors({})
    setIsLoadingStats(true)
    setStatsPreset('custom')
    setAppliedStatsQuery({
      preset: 'custom',
      from: statsFromDate,
      to: statsToDate,
    })
  }

  const handleExportStatsCsv = async () => {
    if (isExportingStats) return
    setIsExportingStats(true)
    try {
      await adminApi.exportStatsCsv(appliedStatsQuery)
      showToast('Đã tải xuống báo cáo thống kê CSV.', 'success')
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : 'Không thể xuất báo cáo CSV.',
        'error',
      )
    } finally {
      setIsExportingStats(false)
    }
  }

  const handlePendingDaysChange = (days: number) => {
    setIsLoadingMaintenance(true)
    setPendingDays(days)
  }

  const handleNotificationDaysChange = (days: number) => {
    setIsLoadingMaintenance(true)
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
      showToast(response.message ?? 'Đã dọn dẹp dữ liệu thừa thành công.', 'success')
      if (response.data.deleted.pendingUsers > 0) {
        void fetchUsers()
      }
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : 'Không thể dọn dẹp dữ liệu lúc này.',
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
          : 'Không thể tải danh sách chi tiết lúc này.',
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
    currentUserId: currentUser?.id,
    activeTab,
    setActiveTab,
    users,
    pagination,
    summary,
    searchInput,
    setSearchInput,
    appliedSearch,
    statusFilter,
    roleFilter,
    isLoadingUsers,
    usersError,
    fetchUsers,
    applySearch,
    resetFilters,
    handleStatusFilterChange,
    handleRoleFilterChange,
    setPage: handlePageChange,
    detailUser,
    setDetailUser,
    lockTarget,
    lockReason,
    lockReasonError,
    openLockModal,
    closeLockModal,
    handleLockReasonChange,
    submitLockUser,
    unlockTarget,
    setUnlockTarget,
    submitUnlockUser,
    roleChangeTarget,
    setRoleChangeTarget,
    submitUpdateUserRole,
    revokeSessionsTarget,
    setRevokeSessionsTarget,
    submitRevokeUserSessions,
    isSubmittingAction,
    healthReport,
    isLoadingHealth,
    healthError,
    fetchHealth,
    reports,
    reportsPagination,
    reportsSummary,
    reportStatusFilter,
    reportReasonFilter,
    isLoadingReports,
    reportsError,
    fetchReports,
    handleReportStatusChange,
    handleReportReasonChange,
    setReportPage: handleReportPageChange,
    selectedReportDetail,
    isLoadingReportDetail,
    isResolvingReport,
    reportFieldErrors,
    openReportDetail,
    closeReportDetail,
    clearReportFieldError,
    submitResolveReport,
    statsOverview,
    statsPreset,
    statsFromDate,
    statsToDate,
    statsDateErrors,
    isLoadingStats,
    isExportingStats,
    statsError,
    fetchStats,
    handleSelectStatsPreset,
    handleStatsFromDateChange,
    handleStatsToDateChange,
    applyCustomStatsRange,
    handleExportStatsCsv,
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
