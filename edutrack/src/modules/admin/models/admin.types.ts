export type AdminUserRole = 'user' | 'admin'
export type AdminUserStatus = 'pending' | 'active' | 'locked'
export type AdminUserStatusFilter = 'all' | AdminUserStatus
export type AdminUserRoleFilter = 'all' | AdminUserRole
export type AdminAuthProvider = 'local' | 'google'

export interface AdminUserItem {
  id: string
  fullName: string
  username: string
  email: string
  avatarUrl?: string
  role: AdminUserRole
  status: AdminUserStatus
  userType?: string
  organization?: string
  fieldOfStudy?: string
  emailVerified: boolean
  twoFactorEnabled: boolean
  authProvider: AdminAuthProvider
  activeSessionsCount: number
  lockReason?: string
  lockedAt?: string
  lastLoginAt?: string
  lastActiveAt?: string
  createdAt: string
}

export interface AdminUsersSummary {
  total: number
  active: number
  pending: number
  locked: number
}

export interface AdminUsersPagination {
  page: number
  limit: number
  totalItems: number
  totalPages: number
}

export interface AdminUsersListData {
  items: AdminUserItem[]
  pagination: AdminUsersPagination
  summary: AdminUsersSummary
}

export type AdminUserSortBy = 'createdAt' | 'fullName' | 'status' | 'role'
export type AdminUserSortOrder = 'asc' | 'desc'

export interface AdminUsersQueryParams {
  page: number
  limit: number
  search: string
  status: AdminUserStatusFilter
  role: AdminUserRoleFilter
  sortBy?: AdminUserSortBy
  sortOrder?: AdminUserSortOrder
}

export type ServiceHealthStatus = 'healthy' | 'degraded' | 'unconfigured' | 'down'

export interface ServiceHealthItem {
  key: 'mongodb' | 'email' | 'googleOAuth' | 'socketIo'
  name: string
  status: ServiceHealthStatus
  summary: string
  latencyMs?: number
  details: Readonly<Record<string, string | number | boolean>>
}

export interface SystemHealthReport {
  overallStatus: 'healthy' | 'degraded' | 'down'
  checkedAt: string
  uptimeSeconds: number
  environment: string
  services: ServiceHealthItem[]
}

export type ReportTargetType = 'group_message' | 'direct_message' | 'user' | 'group'
export type ReportReasonCategory = 'spam' | 'harassment' | 'inappropriate' | 'other'
export type ViolationReportStatus = 'pending' | 'resolved' | 'dismissed'
export type ViolationReportStatusFilter = 'all' | ViolationReportStatus
export type ViolationReportReasonFilter = 'all' | ReportReasonCategory
export type ViolationResolutionAction = 'dismiss' | 'delete_content' | 'warn_user' | 'lock_user'

export interface ReportUserBrief {
  id: string
  fullName: string
  username: string
  email: string
  role?: AdminUserRole
  status?: AdminUserStatus
}

export interface ReportReporterDetail {
  user: ReportUserBrief
  reasonCategory: ReportReasonCategory
  description?: string
  reportedAt: string
}

export interface ReportContextMessage {
  id: string
  senderName: string
  senderUsername: string
  content: string
  createdAt: string
  isTarget: boolean
  isDeletedByAdmin: boolean
}

export interface AdminReportListItem {
  id: string
  targetType: ReportTargetType
  targetId: string
  conversationId: string
  contentSnapshot: string
  messageCreatedAt: string
  status: ViolationReportStatus
  reportCount: number
  primaryReasonCategory: ReportReasonCategory
  contentDeleted: boolean
  actionTaken: 'none' | ViolationResolutionAction
  resolutionNote?: string
  resolvedAt?: string
  createdAt: string
  reportedUser: ReportUserBrief
  reportersCount: number
}

export interface AdminReportDetail extends AdminReportListItem {
  reporters: ReportReporterDetail[]
  resolvedBy?: ReportUserBrief
  priorViolationsCount: number
  contextMessages: ReportContextMessage[]
}

export interface AdminReportsSummary {
  total: number
  pending: number
  resolved: number
  dismissed: number
}

export interface AdminReportsListData {
  items: AdminReportListItem[]
  pagination: AdminUsersPagination
  summary: AdminReportsSummary
}

export interface AdminReportsQueryParams {
  page: number
  limit: number
  status: ViolationReportStatusFilter
  reasonCategory: ViolationReportReasonFilter
}

export type BulkViolationResolutionAction = 'dismiss' | 'delete_content' | 'warn_user'

export interface ResolveReportPayload {
  action: ViolationResolutionAction
  resolutionNote?: string
  deleteContent: boolean
  lockReason?: string
}

export interface BulkResolveReportsPayload {
  reportIds: string[]
  action: BulkViolationResolutionAction
  resolutionNote?: string
  deleteContent: boolean
}

export interface BulkResolveReportsResult {
  resolvedCount: number
  skippedCount: number
  failedCount: number
  processedIds: string[]
}

export type StatsPreset = '7d' | '30d' | '90d' | '365d' | 'custom'
export type StatsGranularity = 'day' | 'month'

export interface StatsTimeseriesPoint {
  key: string
  label: string
  newUsers: number
  events: number
  tasks: number
  notes: number
  messages: number
}

export interface AdminStatsOverview {
  range: {
    preset: StatsPreset
    from: string
    to: string
    granularity: StatsGranularity
    days: number
  }
  users: {
    total: number
    active: number
    pending: number
    locked: number
    newInPeriod: number
    activeInPeriod: number
  }
  features: {
    eventsCreated: number
    tasksCreated: number
    tasksCompleted: number
    taskCompletionRate: number
    notesCreated: number
    messagesSent: number
  }
  moderation: {
    totalReportsInPeriod: number
    pendingReportsTotal: number
    resolvedInPeriod: number
    dismissedInPeriod: number
  }
  timeseries: StatsTimeseriesPoint[]
}

export interface AdminStatsQueryParams {
  preset: StatsPreset
  from?: string
  to?: string
}

export type CleanupTarget =
  | 'pending_users'
  | 'expired_sessions_otps'
  | 'expired_notes'
  | 'old_notifications'
  | 'all'

export interface MaintenanceSummary {
  pendingDays: number
  notificationDays: number
  counts: {
    pendingUsers: number
    expiredSessions: number
    expiredOtps: number
    expiredTrashedNotes: number
    oldReadNotifications: number
  }
  totalCleanableItems: number
}

export interface CleanupExecutionResult {
  target: CleanupTarget
  deleted: {
    pendingUsers: number
    expiredSessions: number
    expiredOtps: number
    expiredTrashedNotes: number
    oldReadNotifications: number
    total: number
  }
  summary: MaintenanceSummary
}

export type MaintenanceDetailTarget = Exclude<CleanupTarget, 'all'>

export interface MaintenanceDetailItem {
  id: string
  primaryText: string
  secondaryText: string
  badgeText: string
  timestamp: string
}

export interface MaintenanceDetailResult {
  target: MaintenanceDetailTarget
  totalCount: number
  items: MaintenanceDetailItem[]
}
