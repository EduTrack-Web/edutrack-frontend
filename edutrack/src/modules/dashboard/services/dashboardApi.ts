import type {
  DashboardActivityLogDto,
  DashboardAnalyticsDto,
  DashboardConnectionsSummaryDto,
  DashboardDateRangeQuery,
  DashboardEventItemDto,
  DashboardNoteItemDto,
  DashboardStatsDto,
  DashboardUnreadMessagesDto,
} from '@/modules/dashboard/models/dashboard.types'
import { request } from '@/shared/api/httpClient'

interface ApiResponse<T> {
  success: boolean
  data: T
}

const buildRangeParams = (query?: DashboardDateRangeQuery): string => {
  if (!query) return ''
  const params = new URLSearchParams()
  if (query.preset) {
    params.set('preset', query.preset)
  } else if (query.quarter !== undefined) {
    params.set('quarter', String(query.quarter))
    if (query.year !== undefined) params.set('year', String(query.year))
  } else if (query.year !== undefined) {
    params.set('year', String(query.year))
  } else {
    if (query.startDate) params.set('startDate', query.startDate)
    if (query.endDate) params.set('endDate', query.endDate)
  }
  const serialized = params.toString()
  return serialized ? `?${serialized}` : ''
}

export const dashboardApi = {
  async getStats(query?: DashboardDateRangeQuery): Promise<DashboardStatsDto> {
    const res = await request<ApiResponse<DashboardStatsDto>>(
      `/dashboard/stats${buildRangeParams(query)}`,
    )
    return res.data
  },

  async getUpcomingEvents(query?: DashboardDateRangeQuery): Promise<DashboardEventItemDto[]> {
    const res = await request<ApiResponse<DashboardEventItemDto[]>>(
      `/dashboard/upcoming-events${buildRangeParams(query)}`,
    )
    return res.data
  },

  async getDeadlines(query?: DashboardDateRangeQuery): Promise<DashboardEventItemDto[]> {
    const res = await request<ApiResponse<DashboardEventItemDto[]>>(
      `/dashboard/deadlines${buildRangeParams(query)}`,
    )
    return res.data
  },

  async getOverdueTasks(): Promise<DashboardEventItemDto[]> {
    const res = await request<ApiResponse<DashboardEventItemDto[]>>('/dashboard/overdue-tasks')
    return res.data
  },

  async getRecentNotes(): Promise<DashboardNoteItemDto[]> {
    const res = await request<ApiResponse<DashboardNoteItemDto[]>>('/dashboard/recent-notes')
    return res.data
  },

  async getUnreadMessages(): Promise<DashboardUnreadMessagesDto> {
    const res = await request<ApiResponse<DashboardUnreadMessagesDto>>(
      '/dashboard/unread-messages',
    )
    return res.data
  },

  async getConnections(): Promise<DashboardConnectionsSummaryDto> {
    const res = await request<ApiResponse<DashboardConnectionsSummaryDto>>(
      '/dashboard/connections',
    )
    return res.data
  },

  async getAnalytics(query?: DashboardDateRangeQuery): Promise<DashboardAnalyticsDto> {
    const res = await request<ApiResponse<DashboardAnalyticsDto>>(
      `/dashboard/analytics${buildRangeParams(query)}`,
    )
    return res.data
  },

  async getActivityLog(query: { year: number; month?: number }): Promise<DashboardActivityLogDto> {
    const params = new URLSearchParams({ year: String(query.year) })
    if (query.month !== undefined) {
      params.set('month', String(query.month))
    }
    const res = await request<ApiResponse<DashboardActivityLogDto>>(
      `/dashboard/activity-log?${params.toString()}`,
    )
    return res.data
  },
}
