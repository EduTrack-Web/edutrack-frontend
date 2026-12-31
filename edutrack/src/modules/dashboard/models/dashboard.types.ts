export interface DashboardDateRangeQuery {
  preset?: 'today' | '7days' | 'month' | 'quarter'
  startDate?: string
  endDate?: string
  quarter?: number
  year?: number
}

export interface DashboardEventItemDto {
  id: string
  eventId?: string
  title: string
  startAt: string
  endAt: string
  allDay: boolean
  entryType: 'event' | 'task' | 'holiday'
  location?: string
  isCompleted?: boolean
  isGuest?: boolean
}

export interface DashboardNoteItemDto {
  id: string
  title: string
  updatedAt: string
}

export interface DashboardUnreadConversationDto {
  id: string
  type: 'direct' | 'group'
  name: string
  unreadCount: number
  lastMessage: string
  lastMessageAt: string
}

export interface DashboardUnreadMessagesDto {
  totalUnread: number
  conversations: DashboardUnreadConversationDto[]
}

export interface DashboardConnectionRequestDto {
  id: string
  userId?: string
  direction: 'incoming' | 'outgoing'
  fullName: string
  username: string
  avatarUrl?: string
  createdAt: string
}

export interface DashboardConnectionsSummaryDto {
  friendsCount: number
  groupsCount: number
  incomingRequestsCount: number
  outgoingRequestsCount: number
  incomingRequests: DashboardConnectionRequestDto[]
  outgoingRequests: DashboardConnectionRequestDto[]
}

export interface DashboardStatMetricDto {
  value: number | null
  error: string | null
}

export interface DashboardStatsDto {
  upcomingEvents: DashboardStatMetricDto
  deadlines: DashboardStatMetricDto
  overdueTasks: DashboardStatMetricDto
  recentNotes: DashboardStatMetricDto
  connections: DashboardStatMetricDto
}

export type DashboardWeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface DashboardDailyActivityDto {
  dayKey: DashboardWeekdayKey
  eventHours: number
  taskHours: number
  groupMessages: number
  directMessages: number
}

export interface DashboardCategoryBreakdownDto {
  id: string
  name: string | null
  isOther?: boolean
  color: string
  hours: number
  percent: number
}

export interface DashboardChannelActivityDto {
  id: string
  type: 'direct' | 'group'
  name: string
  messageCount: number
}

export interface DashboardHeatmapCellDto {
  date: string
  dayNumber: number
  completedTasks: number
  editedNotes: number
  count: number
  level: 0 | 1 | 2 | 3
}

export interface DashboardActivityLogCellDto {
  date: string
  dayNumber: number
  completedTasks: number
  editedNotes: number
  count: number
  level: 0 | 1 | 2 | 3
}

export interface DashboardActivityMonthSummaryDto {
  month: number
  completedTasks: number
  editedNotes: number
  count: number
  level: 0 | 1 | 2 | 3
}

export interface DashboardActivityLogDto {
  mode: 'month' | 'year'
  year: number
  month: number | null
  leadingEmptyDays: number
  days: DashboardActivityLogCellDto[]
  months: DashboardActivityMonthSummaryDto[]
}

export interface DashboardAnalyticsDto {
  totalEvents: number
  totalHours: number
  completionRate: {
    completed: number
    total: number
    percent: number
  }
  dailyActivity: DashboardDailyActivityDto[]
  categoryBreakdown: DashboardCategoryBreakdownDto[]
  notesSummary: {
    totalNotes: number
    linkedNotesCount: number
    unlinkedNotesCount: number
  }
  messagingSummary: {
    totalMessages: number
    groupMessages: number
    directMessages: number
    topChannels: DashboardChannelActivityDto[]
  }
  heatmap: DashboardHeatmapCellDto[]
}
