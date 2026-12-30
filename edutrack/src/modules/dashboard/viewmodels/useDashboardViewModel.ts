import { useEffect, useRef, useState } from 'react'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { chatApi } from '@/modules/chat/services/chatApi'
import type {
  DashboardActivityLogDto,
  DashboardAnalyticsDto,
  DashboardConnectionsSummaryDto,
  DashboardDateRangeQuery,
  DashboardEventItemDto,
  DashboardNoteItemDto,
  DashboardStatsDto,
} from '@/modules/dashboard/models/dashboard.types'
import {
  applyRealtimeNoteChange,
  buildQueryFromFilters,
  getDashboardFilterStorageKey,
  isEmptyPeriodStats,
  isValidCustomDateRange,
  loadDashboardFilters,
  saveDashboardFilters,
  type StoredActivityMode,
  type StoredChartMode,
  type StoredRangePreset,
} from '@/modules/dashboard/models/dashboardHelpers'
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi'
import {
  createDashboardSocket,
  type DashboardNoteChangedPayload,
} from '@/modules/dashboard/services/dashboardSocket'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useToast } from '@/shared/viewmodels/useToast'
import { useUserProfilePatch } from '@/shared/viewmodels/useUserProfilePatch'

export type DashboardRangePreset = StoredRangePreset
export type DashboardChartMode = StoredChartMode
export type DashboardActivityMode = StoredActivityMode

export interface WidgetState<T> {
  data: T
  loading: boolean
  error: string | null
  retry: () => void
}

export interface DashboardViewModel {
  preset: DashboardRangePreset
  setPreset: (preset: DashboardRangePreset) => void
  chartMode: DashboardChartMode
  setChartMode: (mode: DashboardChartMode) => void
  customStartDate: string
  setCustomStartDate: (val: string) => void
  customEndDate: string
  setCustomEndDate: (val: string) => void
  selectedYear: number
  selectedQuarter: number
  selectedQuarterYear: number
  applyCustomRange: () => boolean
  applyYearRange: (year: number) => void
  applyQuarterRange: (quarter: number, year: number) => void
  activityMode: DashboardActivityMode
  setActivityMode: (mode: DashboardActivityMode) => void
  activityYear: number
  setActivityYear: (year: number) => void
  activityMonth: number
  setActivityMonth: (month: number) => void
  activityLog: WidgetState<DashboardActivityLogDto | null>
  processingRequestId: string | null
  acceptFriendRequest: (requestId: string) => Promise<void>
  declineFriendRequest: (requestId: string) => Promise<void>
  revokeFriendRequest: (requestId: string) => Promise<void>
  stats: WidgetState<DashboardStatsDto | null>
  analytics: WidgetState<DashboardAnalyticsDto | null>
  upcomingEvents: WidgetState<DashboardEventItemDto[]>
  deadlines: WidgetState<DashboardEventItemDto[]>
  overdueTasks: WidgetState<DashboardEventItemDto[]>
  recentNotes: WidgetState<DashboardNoteItemDto[]>
  connections: WidgetState<DashboardConnectionsSummaryDto>
  isEmptyPeriod: boolean
}

export function useDashboardViewModel(): DashboardViewModel {
  const { user } = useAuth()
  const { t } = useTranslation()
  const { showToast } = useToast()
  const filterStorageKey = getDashboardFilterStorageKey(user?.id)

  const [initialFilters] = useState(() => loadDashboardFilters(filterStorageKey))

  const [preset, setPresetState] = useState<DashboardRangePreset>(initialFilters.preset)
  const [chartMode, setChartMode] = useState<DashboardChartMode>(initialFilters.chartMode)
  const [customStartDate, setCustomStartDate] = useState(initialFilters.customStartDate)
  const [customEndDate, setCustomEndDate] = useState(initialFilters.customEndDate)
  const [selectedYear, setSelectedYear] = useState(initialFilters.selectedYear)
  const [selectedQuarter, setSelectedQuarter] = useState(initialFilters.selectedQuarter)
  const [selectedQuarterYear, setSelectedQuarterYear] = useState(initialFilters.selectedQuarterYear)
  const [activeQuery, setActiveQuery] = useState<DashboardDateRangeQuery | undefined>(() =>
    buildQueryFromFilters(initialFilters),
  )

  const [activityMode, setActivityMode] = useState<DashboardActivityMode>(initialFilters.activityMode)
  const [activityYear, setActivityYear] = useState(initialFilters.activityYear)
  const [activityMonth, setActivityMonth] = useState(initialFilters.activityMonth)
  const [activityLogData, setActivityLogData] = useState<DashboardActivityLogDto | null>(null)
  const [activityLogLoading, setActivityLogLoading] = useState(true)
  const [activityLogError, setActivityLogError] = useState<string | null>(null)
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null)

  const [statsData, setStatsData] = useState<DashboardStatsDto | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState<string | null>(null)

  const [analyticsData, setAnalyticsData] = useState<DashboardAnalyticsDto | null>(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(true)
  const [analyticsError, setAnalyticsError] = useState<string | null>(null)

  const [eventsData, setEventsData] = useState<DashboardEventItemDto[]>([])
  const [eventsLoading, setEventsLoading] = useState(true)
  const [eventsError, setEventsError] = useState<string | null>(null)

  const [deadlinesData, setDeadlinesData] = useState<DashboardEventItemDto[]>([])
  const [deadlinesLoading, setDeadlinesLoading] = useState(true)
  const [deadlinesError, setDeadlinesError] = useState<string | null>(null)

  const [overdueData, setOverdueData] = useState<DashboardEventItemDto[]>([])
  const [overdueLoading, setOverdueLoading] = useState(true)
  const [overdueError, setOverdueError] = useState<string | null>(null)

  const [notesData, setNotesData] = useState<DashboardNoteItemDto[]>([])
  const [notesLoading, setNotesLoading] = useState(true)
  const [notesError, setNotesError] = useState<string | null>(null)

  const [connectionsData, setConnectionsData] = useState<DashboardConnectionsSummaryDto>({
    friendsCount: 0,
    groupsCount: 0,
    incomingRequestsCount: 0,
    outgoingRequestsCount: 0,
    incomingRequests: [],
    outgoingRequests: [],
  })
  const [connectionsLoading, setConnectionsLoading] = useState(true)
  const [connectionsError, setConnectionsError] = useState<string | null>(null)
  useUserProfilePatch((patch) => {
    setConnectionsData(patch)
  })

  const activeQueryRef = useRef<DashboardDateRangeQuery | undefined>(buildQueryFromFilters(initialFilters))
  const activityParamsRef = useRef<{ mode: DashboardActivityMode; year: number; month: number }>({
    mode: initialFilters.activityMode,
    year: initialFilters.activityYear,
    month: initialFilters.activityMonth,
  })

  const statsSeqRef = useRef(0)
  const analyticsSeqRef = useRef(0)
  const eventsSeqRef = useRef(0)
  const deadlinesSeqRef = useRef(0)
  const overdueSeqRef = useRef(0)
  const notesSeqRef = useRef(0)
  const connectionsSeqRef = useRef(0)
  const activityLogSeqRef = useRef(0)

  const fetchStats = async (query?: DashboardDateRangeQuery, silent = false) => {
    const seq = ++statsSeqRef.current
    if (!silent) {
      setStatsLoading(true)
      setStatsError(null)
    }
    try {
      const data = await dashboardApi.getStats(query)
      if (seq === statsSeqRef.current) {
        setStatsData(data)
        setStatsError(null)
      }
    } catch {
      if (seq === statsSeqRef.current && !silent) {
        setStatsError(t('dashboard.error.statsAll'))
      }
    } finally {
      if (seq === statsSeqRef.current) setStatsLoading(false)
    }
  }

  const fetchAnalytics = async (query?: DashboardDateRangeQuery, silent = false) => {
    const seq = ++analyticsSeqRef.current
    if (!silent) {
      setAnalyticsLoading(true)
      setAnalyticsError(null)
    }
    try {
      const data = await dashboardApi.getAnalytics(query)
      if (seq === analyticsSeqRef.current) {
        setAnalyticsData(data)
        setAnalyticsError(null)
      }
    } catch {
      if (seq === analyticsSeqRef.current && !silent) {
        setAnalyticsError(t('dashboard.error.analytics'))
      }
    } finally {
      if (seq === analyticsSeqRef.current) setAnalyticsLoading(false)
    }
  }

  const fetchUpcomingEvents = async (query?: DashboardDateRangeQuery, silent = false) => {
    const seq = ++eventsSeqRef.current
    if (!silent) {
      setEventsLoading(true)
      setEventsError(null)
    }
    try {
      const data = await dashboardApi.getUpcomingEvents(query)
      if (seq === eventsSeqRef.current) {
        setEventsData(data)
        setEventsError(null)
      }
    } catch {
      if (seq === eventsSeqRef.current && !silent) {
        setEventsError(t('dashboard.error.upcomingEvents'))
      }
    } finally {
      if (seq === eventsSeqRef.current) setEventsLoading(false)
    }
  }

  const fetchDeadlines = async (query?: DashboardDateRangeQuery, silent = false) => {
    const seq = ++deadlinesSeqRef.current
    if (!silent) {
      setDeadlinesLoading(true)
      setDeadlinesError(null)
    }
    try {
      const data = await dashboardApi.getDeadlines(query)
      if (seq === deadlinesSeqRef.current) {
        setDeadlinesData(data)
        setDeadlinesError(null)
      }
    } catch {
      if (seq === deadlinesSeqRef.current && !silent) {
        setDeadlinesError(t('dashboard.error.deadlines'))
      }
    } finally {
      if (seq === deadlinesSeqRef.current) setDeadlinesLoading(false)
    }
  }

  const fetchOverdueTasks = async (silent = false) => {
    const seq = ++overdueSeqRef.current
    if (!silent) {
      setOverdueLoading(true)
      setOverdueError(null)
    }
    try {
      const data = await dashboardApi.getOverdueTasks()
      if (seq === overdueSeqRef.current) {
        setOverdueData(data)
        setOverdueError(null)
      }
    } catch {
      if (seq === overdueSeqRef.current && !silent) {
        setOverdueError(t('dashboard.error.overdueTasks'))
      }
    } finally {
      if (seq === overdueSeqRef.current) setOverdueLoading(false)
    }
  }

  const fetchRecentNotes = async (silent = false) => {
    const seq = ++notesSeqRef.current
    if (!silent) {
      setNotesLoading(true)
      setNotesError(null)
    }
    try {
      const data = await dashboardApi.getRecentNotes()
      if (seq === notesSeqRef.current) {
        setNotesData(data)
        setNotesError(null)
      }
    } catch {
      if (seq === notesSeqRef.current && !silent) {
        setNotesError(t('dashboard.error.recentNotes'))
      }
    } finally {
      if (seq === notesSeqRef.current) setNotesLoading(false)
    }
  }

  const fetchConnections = async (silent = false) => {
    const seq = ++connectionsSeqRef.current
    if (!silent) {
      setConnectionsLoading(true)
      setConnectionsError(null)
    }
    try {
      const data = await dashboardApi.getConnections()
      if (seq === connectionsSeqRef.current) {
        setConnectionsData(data)
        setConnectionsError(null)
      }
    } catch {
      if (seq === connectionsSeqRef.current && !silent) {
        setConnectionsError(t('dashboard.error.connections'))
      }
    } finally {
      if (seq === connectionsSeqRef.current) setConnectionsLoading(false)
    }
  }

  const fetchActivityLog = async (
    mode: DashboardActivityMode,
    year: number,
    month: number,
    silent = false,
  ) => {
    const seq = ++activityLogSeqRef.current
    if (!silent) {
      setActivityLogLoading(true)
      setActivityLogError(null)
    }
    try {
      const data = await dashboardApi.getActivityLog(
        mode === 'month' ? { year, month } : { year },
      )
      if (seq === activityLogSeqRef.current) {
        setActivityLogData(data)
        setActivityLogError(null)
      }
    } catch {
      if (seq === activityLogSeqRef.current && !silent) {
        setActivityLogError(t('dashboard.activity.error'))
      }
    } finally {
      if (seq === activityLogSeqRef.current) setActivityLogLoading(false)
    }
  }

  useEffect(() => {
    saveDashboardFilters(filterStorageKey, {
      preset,
      chartMode,
      customStartDate: preset === 'custom' ? (activeQuery?.startDate ?? '') : '',
      customEndDate: preset === 'custom' ? (activeQuery?.endDate ?? '') : '',
      selectedYear,
      selectedQuarter,
      selectedQuarterYear,
      activityMode,
      activityYear,
      activityMonth,
    })
  }, [
    filterStorageKey,
    preset,
    chartMode,
    activeQuery,
    selectedYear,
    selectedQuarter,
    selectedQuarterYear,
    activityMode,
    activityYear,
    activityMonth,
  ])

  useEffect(() => {
    activeQueryRef.current = activeQuery
    let active = true
    const run = async () => {
      if (!active) return
      await Promise.all([
        fetchStats(activeQuery),
        fetchAnalytics(activeQuery),
        fetchUpcomingEvents(activeQuery),
        fetchDeadlines(activeQuery),
      ])
    }
    void run()
    return () => {
      active = false
    }
  }, [activeQuery]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    activityParamsRef.current = { mode: activityMode, year: activityYear, month: activityMonth }
    let active = true
    const run = async () => {
      if (!active) return
      await fetchActivityLog(activityMode, activityYear, activityMonth)
    }
    void run()
    return () => {
      active = false
    }
  }, [activityMode, activityYear, activityMonth]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let active = true
    const run = async () => {
      if (!active) return
      await Promise.all([
        fetchOverdueTasks(),
        fetchRecentNotes(),
        fetchConnections(),
      ])
    }
    void run()
    return () => {
      active = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const socket = createDashboardSocket()

    const handleEventChanged = () => {
      const query = activeQueryRef.current
      const act = activityParamsRef.current
      void fetchUpcomingEvents(query, true)
      void fetchDeadlines(query, true)
      void fetchOverdueTasks(true)
      void fetchAnalytics(query, true)
      void fetchActivityLog(act.mode, act.year, act.month, true)
      void fetchStats(query, true)
    }

    const handleNoteChanged = (payload: DashboardNoteChangedPayload) => {
      const query = activeQueryRef.current
      const act = activityParamsRef.current
      setNotesData((prev) => applyRealtimeNoteChange(prev, payload))
      void fetchRecentNotes(true)
      void fetchAnalytics(query, true)
      void fetchActivityLog(act.mode, act.year, act.month, true)
      void fetchStats(query, true)
    }

    const handleMessageChanged = () => {
      const query = activeQueryRef.current
      void fetchConnections(true)
      void fetchAnalytics(query, true)
      void fetchStats(query, true)
    }

    let hasConnectedBefore = false
    const handleConnect = () => {
      if (hasConnectedBefore) {
        handleEventChanged()
        void fetchRecentNotes(true)
        void fetchConnections(true)
      }
      hasConnectedBefore = true
    }

    socket.on('connect', handleConnect)
    socket.on('dashboard:event-changed', handleEventChanged)
    socket.on('dashboard:note-changed', handleNoteChanged)
    socket.on('dashboard:message-changed', handleMessageChanged)
    socket.connect()

    return () => {
      socket.off('connect', handleConnect)
      socket.off('dashboard:event-changed', handleEventChanged)
      socket.off('dashboard:note-changed', handleNoteChanged)
      socket.off('dashboard:message-changed', handleMessageChanged)
      socket.disconnect()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const setPreset = (nextPreset: DashboardRangePreset) => {
    setPresetState(nextPreset)
    if (nextPreset === 'today') {
      setActiveQuery({ preset: 'today' })
    } else if (nextPreset === '7days') {
      setActiveQuery({ preset: '7days' })
    } else if (nextPreset === 'month') {
      setActiveQuery({ preset: 'month' })
    } else if (nextPreset === 'quarter') {
      setActiveQuery({ quarter: selectedQuarter, year: selectedQuarterYear })
    } else if (nextPreset === 'year') {
      setActiveQuery({ year: selectedYear })
    }
  }

  const applyCustomRange = (): boolean => {
    if (!isValidCustomDateRange(customStartDate, customEndDate)) {
      showToast(t('dashboard.error.invalidDateRange'), 'error')
      return false
    }
    setPresetState('custom')
    setActiveQuery({ startDate: customStartDate, endDate: customEndDate })
    return true
  }

  const applyYearRange = (year: number) => {
    setPresetState('year')
    setSelectedYear(year)
    setActiveQuery({ year })
  }

  const applyQuarterRange = (quarter: number, year: number) => {
    setPresetState('quarter')
    setSelectedQuarter(quarter)
    setSelectedQuarterYear(year)
    setActiveQuery({ quarter, year })
  }

  const runFriendAction = async (
    requestId: string,
    executor: () => Promise<unknown>,
    successKey:
      | 'dashboard.connections.acceptedToast'
      | 'dashboard.connections.declinedToast'
      | 'dashboard.connections.revokedToast',
    tone: 'success' | 'info',
  ) => {
    setProcessingRequestId(requestId)
    try {
      await executor()
      showToast(t(successKey), tone)
      await Promise.all([
        fetchConnections(true),
        fetchStats(activeQueryRef.current, true),
      ])
    } catch {
      showToast(t('dashboard.connections.actionError'), 'error')
    } finally {
      setProcessingRequestId(null)
    }
  }

  const acceptFriendRequest = (requestId: string) =>
    runFriendAction(
      requestId,
      () => chatApi.acceptFriendRequest(requestId),
      'dashboard.connections.acceptedToast',
      'success',
    )

  const declineFriendRequest = (requestId: string) =>
    runFriendAction(
      requestId,
      () => chatApi.declineFriendRequest(requestId),
      'dashboard.connections.declinedToast',
      'info',
    )

  const revokeFriendRequest = (requestId: string) =>
    runFriendAction(
      requestId,
      () => chatApi.revokeFriendRequest(requestId),
      'dashboard.connections.revokedToast',
      'info',
    )

  const isEmptyPeriod = isEmptyPeriodStats(statsLoading, statsError, statsData)

  return {
    preset,
    setPreset,
    chartMode,
    setChartMode,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    selectedYear,
    selectedQuarter,
    selectedQuarterYear,
    applyCustomRange,
    applyYearRange,
    applyQuarterRange,
    activityMode,
    setActivityMode,
    activityYear,
    setActivityYear,
    activityMonth,
    setActivityMonth,
    activityLog: {
      data: activityLogData,
      loading: activityLogLoading,
      error: activityLogError,
      retry: () => void fetchActivityLog(activityMode, activityYear, activityMonth),
    },
    processingRequestId,
    acceptFriendRequest,
    declineFriendRequest,
    revokeFriendRequest,
    stats: {
      data: statsData,
      loading: statsLoading,
      error: statsError,
      retry: () => void fetchStats(activeQuery),
    },
    analytics: {
      data: analyticsData,
      loading: analyticsLoading,
      error: analyticsError,
      retry: () => void fetchAnalytics(activeQuery),
    },
    upcomingEvents: {
      data: eventsData,
      loading: eventsLoading,
      error: eventsError,
      retry: () => void fetchUpcomingEvents(activeQuery),
    },
    deadlines: {
      data: deadlinesData,
      loading: deadlinesLoading,
      error: deadlinesError,
      retry: () => void fetchDeadlines(activeQuery),
    },
    overdueTasks: {
      data: overdueData,
      loading: overdueLoading,
      error: overdueError,
      retry: () => void fetchOverdueTasks(),
    },
    recentNotes: {
      data: notesData,
      loading: notesLoading,
      error: notesError,
      retry: () => void fetchRecentNotes(),
    },
    connections: {
      data: connectionsData,
      loading: connectionsLoading,
      error: connectionsError,
      retry: () => void fetchConnections(),
    },
    isEmptyPeriod,
  }
}
