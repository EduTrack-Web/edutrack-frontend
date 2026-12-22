import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  AdminReportDetail,
  AdminReportListItem,
  AdminReportsSummary,
  AdminUsersPagination,
  BulkResolveReportsPayload,
  ResolveReportPayload,
  ViolationReportReasonFilter,
  ViolationReportStatusFilter,
} from '@/modules/admin/models/admin.types'
import { adminApi } from '@/modules/admin/services/admin.api'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'

const DEFAULT_PAGINATION: AdminUsersPagination = {
  page: 1,
  limit: 15,
  totalItems: 0,
  totalPages: 1,
}

interface UseAdminReportsViewModelParams {
  enabled: boolean
  showToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void
  onUserLocked?: () => void
}

export function useAdminReportsViewModel({
  enabled,
  showToast,
  onUserLocked,
}: UseAdminReportsViewModelParams) {
  const { t, tApi } = useTranslation()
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
  const [reportLimit, setReportLimit] = useState(15)
  const [isLoadingReports, setIsLoadingReports] = useState(false)
  const [reportsError, setReportsError] = useState<string | null>(null)
  const [selectedReportDetail, setSelectedReportDetail] = useState<AdminReportDetail | null>(null)
  const [isLoadingReportDetail, setIsLoadingReportDetail] = useState(false)
  const [isResolvingReport, setIsResolvingReport] = useState(false)
  const [isBulkResolving, setIsBulkResolving] = useState(false)
  const [selectedReportIds, setSelectedReportIds] = useState<string[]>([])
  const [reportFieldErrors, setReportFieldErrors] = useState<Record<string, string>>({})

  const requestSeqRef = useRef(0)

  const fetchReports = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoadingReports(true)
    setReportsError(null)
    try {
      const response = await adminApi.getReports({
        page: reportPage,
        limit: reportLimit,
        status: reportStatusFilter,
        reasonCategory: reportReasonFilter,
      })
      if (seq !== requestSeqRef.current) return
      setReports(response.data.items)
      setReportsPagination(response.data.pagination)
      setReportsSummary(response.data.summary)
    } catch (error: unknown) {
      if (seq !== requestSeqRef.current) return
      const message =
        error instanceof ApiError ? error.message : t('admin.reports.errorLoad')
      setReportsError(message)
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoadingReports(false)
      }
    }
  }, [reportLimit, reportPage, reportReasonFilter, reportStatusFilter, t])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchReports()
    })
    return () => {
      cancelled = true
    }
  }, [enabled, fetchReports])

  const handleReportStatusChange = (nextStatus: ViolationReportStatusFilter) => {
    setReportStatusFilter(nextStatus)
    setReportPage(1)
    setSelectedReportIds([])
  }

  const handleReportReasonChange = (nextReason: ViolationReportReasonFilter) => {
    setReportReasonFilter(nextReason)
    setReportPage(1)
    setSelectedReportIds([])
  }

  const handleReportPageChange = (nextPage: number) => {
    setReportPage(nextPage)
    setSelectedReportIds([])
  }

  const handleReportLimitChange = (nextLimit: number) => {
    setReportLimit(nextLimit)
    setReportPage(1)
    setSelectedReportIds([])
  }

  const toggleReportSelection = (reportId: string) => {
    setSelectedReportIds((prev) =>
      prev.includes(reportId) ? prev.filter((id) => id !== reportId) : [...prev, reportId],
    )
  }

  const toggleSelectAllPendingReports = () => {
    const pendingIds = reports.filter((item) => item.status === 'pending').map((item) => item.id)
    if (pendingIds.length === 0) return
    setSelectedReportIds((prev) => {
      const allSelected = pendingIds.every((id) => prev.includes(id))
      if (allSelected) {
        return prev.filter((id) => !pendingIds.includes(id))
      }
      const next = new Set(prev)
      pendingIds.forEach((id) => next.add(id))
      return Array.from(next)
    })
  }

  const clearSelectedReports = () => {
    setSelectedReportIds([])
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
        error instanceof ApiError ? error.message : t('admin.reports.errorDetail'),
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
      showToast(tApi(response.message, 'admin.reports.toastResolveSuccess'), 'success')
      setSelectedReportDetail(null)
      await fetchReports()
      if (payload.action === 'lock_user') {
        onUserLocked?.()
      }
      return true
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.fieldErrors) {
          setReportFieldErrors(error.fieldErrors)
          return false
        }
        showToast(error.message, 'error')
      } else {
        showToast(t('admin.reports.errorResolve'), 'error')
      }
      return false
    } finally {
      setIsResolvingReport(false)
    }
  }

  const submitBulkResolve = async (payload: BulkResolveReportsPayload): Promise<boolean> => {
    if (isBulkResolving) return false
    setIsBulkResolving(true)
    try {
      const response = await adminApi.bulkResolveReports(payload)
      const { resolvedCount, skippedCount, failedCount } = response.data
      const summaryParts = [t('admin.reports.bulkSummaryResolved', { count: resolvedCount })]
      if (skippedCount > 0) {
        summaryParts.push(t('admin.reports.bulkSummarySkipped', { count: skippedCount }))
      }
      if (failedCount > 0) {
        summaryParts.push(t('admin.reports.bulkSummaryFailed', { count: failedCount }))
      }
      showToast(`${summaryParts.join(', ')}.`, resolvedCount > 0 ? 'success' : 'warning')
      setSelectedReportIds([])
      await fetchReports()
      return true
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : t('admin.reports.errorBulk'),
        'error',
      )
      return false
    } finally {
      setIsBulkResolving(false)
    }
  }

  return {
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
    setReportLimit: handleReportLimitChange,
    selectedReportIds,
    isBulkResolving,
    toggleReportSelection,
    toggleSelectAllPendingReports,
    clearSelectedReports,
    submitBulkResolve,
    selectedReportDetail,
    isLoadingReportDetail,
    isResolvingReport,
    reportFieldErrors,
    openReportDetail,
    closeReportDetail,
    clearReportFieldError,
    submitResolveReport,
  }
}
