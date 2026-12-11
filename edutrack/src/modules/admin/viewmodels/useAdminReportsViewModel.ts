import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  AdminReportDetail,
  AdminReportListItem,
  AdminReportsSummary,
  AdminUsersPagination,
  ResolveReportPayload,
  ViolationReportReasonFilter,
  ViolationReportStatusFilter,
} from '@/modules/admin/models/admin.types'
import { adminApi } from '@/modules/admin/services/admin.api'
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
  const [isLoadingReports, setIsLoadingReports] = useState(false)
  const [reportsError, setReportsError] = useState<string | null>(null)
  const [selectedReportDetail, setSelectedReportDetail] = useState<AdminReportDetail | null>(null)
  const [isLoadingReportDetail, setIsLoadingReportDetail] = useState(false)
  const [isResolvingReport, setIsResolvingReport] = useState(false)
  const [reportFieldErrors, setReportFieldErrors] = useState<Record<string, string>>({})

  const requestSeqRef = useRef(0)

  const fetchReports = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoadingReports(true)
    setReportsError(null)
    try {
      const response = await adminApi.getReports({
        page: reportPage,
        limit: 15,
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
        error instanceof ApiError ? error.message : 'Không thể tải danh sách báo cáo vi phạm.'
      setReportsError(message)
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoadingReports(false)
      }
    }
  }, [reportPage, reportReasonFilter, reportStatusFilter])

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
  }

  const handleReportReasonChange = (nextReason: ViolationReportReasonFilter) => {
    setReportReasonFilter(nextReason)
    setReportPage(1)
  }

  const handleReportPageChange = (nextPage: number) => {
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
        showToast('Không thể xử lý báo cáo lúc này.', 'error')
      }
      return false
    } finally {
      setIsResolvingReport(false)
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
