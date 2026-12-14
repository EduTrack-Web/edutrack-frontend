import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  AdminStatsOverview,
  AdminStatsQueryParams,
  StatsPreset,
} from '@/modules/admin/models/admin.types'
import {
  downloadAdminStatsCsv,
  downloadAdminStatsExcel,
  downloadAdminStatsPdf,
  printAdminStatsReport,
  type AdminStatsExportConfig,
  type AdminStatsExportLabels,
} from '@/modules/admin/models/adminStatsExport'
import { adminApi } from '@/modules/admin/services/admin.api'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'

interface UseAdminStatsViewModelParams {
  enabled: boolean
  showToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void
}

export function useAdminStatsViewModel({ enabled, showToast }: UseAdminStatsViewModelParams) {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const [statsOverview, setStatsOverview] = useState<AdminStatsOverview | null>(null)
  const [statsPreset, setStatsPreset] = useState<StatsPreset>('30d')
  const [statsFromDate, setStatsFromDate] = useState('')
  const [statsToDate, setStatsToDate] = useState('')
  const [appliedStatsQuery, setAppliedStatsQuery] = useState<AdminStatsQueryParams>({
    preset: '30d',
  })
  const [statsDateErrors, setStatsDateErrors] = useState<Record<string, string>>({})
  const [isLoadingStats, setIsLoadingStats] = useState(false)
  const [isExportingStats, setIsExportingStats] = useState(false)
  const [statsError, setStatsError] = useState<string | null>(null)

  const requestSeqRef = useRef(0)

  const fetchStats = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoadingStats(true)
    setStatsError(null)
    try {
      const response = await adminApi.getStatsOverview(appliedStatsQuery)
      if (seq !== requestSeqRef.current) return
      setStatsOverview(response.data)
      setStatsFromDate(response.data.range.from)
      setStatsToDate(response.data.range.to)
    } catch (error: unknown) {
      if (seq !== requestSeqRef.current) return
      if (error instanceof ApiError) {
        if (error.fieldErrors) {
          setStatsDateErrors(error.fieldErrors)
        }
        setStatsError(error.message)
      } else {
        setStatsError('Không thể tải dữ liệu thống kê hệ thống.')
      }
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoadingStats(false)
      }
    }
  }, [appliedStatsQuery])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchStats()
    })
    return () => {
      cancelled = true
    }
  }, [enabled, fetchStats])

  const handleSelectStatsPreset = (nextPreset: Exclude<StatsPreset, 'custom'>) => {
    setStatsDateErrors({})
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
    setStatsPreset('custom')
    setAppliedStatsQuery({
      preset: 'custom',
      from: statsFromDate,
      to: statsToDate,
    })
  }

  const handleExportStats = async (config: AdminStatsExportConfig): Promise<boolean> => {
    if (isExportingStats || !statsOverview) return false
    setIsExportingStats(true)
    const labels: AdminStatsExportLabels = {
      reportTitle: t('admin.stats.exportLabels.reportTitle'),
      periodLabel: t('admin.stats.exportLabels.periodLabel'),
      generatedAtLabel: t('admin.stats.exportLabels.generatedAtLabel'),
      sectionGroupCol: t('admin.stats.exportLabels.sectionGroupCol'),
      metricCol: t('admin.stats.exportLabels.metricCol'),
      valueCol: t('admin.stats.exportLabels.valueCol'),
      groupUsers: t('admin.stats.exportLabels.groupUsers'),
      groupFeatures: t('admin.stats.exportLabels.groupFeatures'),
      groupModeration: t('admin.stats.exportLabels.groupModeration'),
      usersTotal: t('admin.stats.exportLabels.usersTotal'),
      usersActive: t('admin.stats.exportLabels.usersActive'),
      usersPending: t('admin.stats.exportLabels.usersPending'),
      usersLocked: t('admin.stats.exportLabels.usersLocked'),
      usersNewInPeriod: t('admin.stats.exportLabels.usersNewInPeriod'),
      usersActiveInPeriod: t('admin.stats.exportLabels.usersActiveInPeriod'),
      eventsCreated: t('admin.stats.exportLabels.eventsCreated'),
      tasksCreated: t('admin.stats.exportLabels.tasksCreated'),
      tasksCompleted: t('admin.stats.exportLabels.tasksCompleted'),
      taskCompletionRate: t('admin.stats.exportLabels.taskCompletionRate'),
      notesCreated: t('admin.stats.exportLabels.notesCreated'),
      messagesSent: t('admin.stats.exportLabels.messagesSent'),
      reportsInPeriod: t('admin.stats.exportLabels.reportsInPeriod'),
      reportsPending: t('admin.stats.exportLabels.reportsPending'),
      reportsResolved: t('admin.stats.exportLabels.reportsResolved'),
      reportsDismissed: t('admin.stats.exportLabels.reportsDismissed'),
      sheetSummaryName: t('admin.stats.exportLabels.sheetSummaryName'),
      sheetTimeseriesName: t('admin.stats.exportLabels.sheetTimeseriesName'),
      timeCol: t('admin.stats.exportLabels.timeCol'),
      newUsersCol: t('admin.stats.metric.newUsers'),
      eventsCol: t('admin.stats.metric.events'),
      tasksCol: t('admin.stats.metric.tasks'),
      notesCol: t('admin.stats.metric.notes'),
      messagesCol: t('admin.stats.metric.messages'),
      totalCol: t('admin.stats.exportLabels.totalCol'),
      totalRowLabel: t('admin.stats.exportLabels.totalRowLabel'),
      headerBrand: t('admin.stats.exportLabels.headerBrand'),
      pageLabel: t('admin.stats.exportLabels.pageLabel'),
    }

    try {
      if (config.format === 'pdf' && config.action === 'print') {
        printAdminStatsReport(statsOverview, config, labels, locale)
        showToast(t('admin.stats.exportSuccess.print'), 'success')
      } else if (config.format === 'pdf') {
        await downloadAdminStatsPdf(statsOverview, config, labels, locale)
        showToast(t('admin.stats.exportSuccess.pdf'), 'success')
      } else if (config.format === 'xlsx') {
        await downloadAdminStatsExcel(statsOverview, labels, locale)
        showToast(t('admin.stats.exportSuccess.xlsx'), 'success')
      } else {
        downloadAdminStatsCsv(statsOverview, labels, locale)
        showToast(t('admin.stats.exportSuccess.csv'), 'success')
      }
      return true
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : t('admin.stats.exportError'),
        'error',
      )
      return false
    } finally {
      setIsExportingStats(false)
    }
  }

  return {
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
    handleExportStats,
  }
}
