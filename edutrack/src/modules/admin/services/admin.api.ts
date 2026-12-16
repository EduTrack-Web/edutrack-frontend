import type {
  AdminReportDetail,
  AdminReportsListData,
  AdminReportsQueryParams,
  AdminStatsOverview,
  AdminStatsQueryParams,
  AdminUserItem,
  AdminUserRole,
  AdminUsersListData,
  AdminUsersQueryParams,
  BulkResolveReportsPayload,
  BulkResolveReportsResult,
  CleanupExecutionResult,
  CleanupTarget,
  MaintenanceDetailResult,
  MaintenanceDetailTarget,
  MaintenanceSummary,
  ResolveReportPayload,
  SystemHealthReport,
} from '@/modules/admin/models/admin.types'
import type { ApiSuccess } from '@/modules/auth/models/AuthUser'
import { readInterfaceLanguage } from '@/modules/i18n/services/languageStorage'
import { translate } from '@/modules/i18n/services/translator'
import { API_BASE_URL, ApiError, request } from '@/shared/api/httpClient'

export const adminApi = {
  getSystemHealth: () =>
    request<ApiSuccess<SystemHealthReport>>('/admin/system-health'),

  getUsers: (params: AdminUsersQueryParams) => {
    const searchParams = new URLSearchParams({
      page: String(params.page),
      limit: String(params.limit),
      status: params.status,
      role: params.role,
    })
    if (params.search.trim()) {
      searchParams.set('search', params.search.trim())
    }
    if (params.sortBy) {
      searchParams.set('sortBy', params.sortBy)
    }
    if (params.sortOrder) {
      searchParams.set('sortOrder', params.sortOrder)
    }
    return request<ApiSuccess<AdminUsersListData>>(`/admin/users?${searchParams.toString()}`)
  },

  getUserDetail: (userId: string) =>
    request<ApiSuccess<{ user: AdminUserItem }>>(`/admin/users/${encodeURIComponent(userId)}`),

  lockUser: (userId: string, reason: string) =>
    request<ApiSuccess<{ user: AdminUserItem }>>(`/admin/users/${encodeURIComponent(userId)}/lock`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    }),

  unlockUser: (userId: string) =>
    request<ApiSuccess<{ user: AdminUserItem }>>(`/admin/users/${encodeURIComponent(userId)}/unlock`, {
      method: 'PATCH',
    }),

  updateUserRole: (userId: string, role: AdminUserRole) =>
    request<ApiSuccess<{ user: AdminUserItem }>>(`/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  revokeUserSessions: (userId: string) =>
    request<ApiSuccess<{ user: AdminUserItem; revokedCount: number }>>(
      `/admin/users/${encodeURIComponent(userId)}/revoke-sessions`,
      { method: 'POST' },
    ),

  getReports: (params: AdminReportsQueryParams) => {
    const searchParams = new URLSearchParams({
      page: String(params.page),
      limit: String(params.limit),
      status: params.status,
      reasonCategory: params.reasonCategory,
    })
    return request<ApiSuccess<AdminReportsListData>>(`/admin/reports?${searchParams.toString()}`)
  },

  getReportDetail: (reportId: string) =>
    request<ApiSuccess<{ report: AdminReportDetail }>>(
      `/admin/reports/${encodeURIComponent(reportId)}`,
    ),

  resolveReport: (reportId: string, payload: ResolveReportPayload) =>
    request<ApiSuccess<{ report: AdminReportDetail }>>(
      `/admin/reports/${encodeURIComponent(reportId)}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  bulkResolveReports: (payload: BulkResolveReportsPayload) =>
    request<ApiSuccess<BulkResolveReportsResult>>('/admin/reports/bulk-resolve', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getStatsOverview: (params: AdminStatsQueryParams) => {
    const searchParams = new URLSearchParams({ preset: params.preset })
    if (params.preset === 'custom' && params.from && params.to) {
      searchParams.set('from', params.from)
      searchParams.set('to', params.to)
    }
    return request<ApiSuccess<AdminStatsOverview>>(
      `/admin/stats/overview?${searchParams.toString()}`,
    )
  },

  exportStatsCsv: async (params: AdminStatsQueryParams): Promise<void> => {
    const searchParams = new URLSearchParams({ preset: params.preset })
    if (params.preset === 'custom' && params.from && params.to) {
      searchParams.set('from', params.from)
      searchParams.set('to', params.to)
    }
    const response = await fetch(`${API_BASE_URL}/admin/stats/export?${searchParams.toString()}`, {
      credentials: 'include',
    })
    if (!response.ok) {
      throw new ApiError(
        response.status,
        'EXPORT_FAILED',
        translate(readInterfaceLanguage(), 'admin.api.exportFailed'),
      )
    }
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    const fallbackName = `edutrack-stats-${params.from ?? params.preset}.csv`
    const disposition = response.headers.get('content-disposition') ?? ''
    const match = disposition.match(/filename="([^"]+)"/)
    link.download = match?.[1] ?? fallbackName
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  },

  getMaintenanceSummary: (pendingDays: number, notificationDays: number) =>
    request<ApiSuccess<MaintenanceSummary>>(
      `/admin/maintenance/summary?pendingDays=${pendingDays}&notificationDays=${notificationDays}`,
    ),

  getMaintenanceItems: (
    target: MaintenanceDetailTarget,
    pendingDays: number,
    notificationDays: number,
  ) =>
    request<ApiSuccess<MaintenanceDetailResult>>(
      `/admin/maintenance/items?target=${encodeURIComponent(target)}&pendingDays=${pendingDays}&notificationDays=${notificationDays}`,
    ),

  runMaintenanceCleanup: (payload: {
    target: CleanupTarget
    pendingDays: number
    notificationDays: number
  }) =>
    request<ApiSuccess<CleanupExecutionResult>>('/admin/maintenance/cleanup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}
