import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  AdminStatsOverview,
  AdminStatsQueryParams,
  StatsPreset,
} from '@/modules/admin/models/admin.types'
import { adminApi } from '@/modules/admin/services/admin.api'
import { ApiError } from '@/shared/api/httpClient'

interface UseAdminStatsViewModelParams {
  enabled: boolean
  showToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void
}

export function useAdminStatsViewModel({ enabled, showToast }: UseAdminStatsViewModelParams) {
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
    handleExportStatsCsv,
  }
}
