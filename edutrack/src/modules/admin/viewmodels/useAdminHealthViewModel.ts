import { useCallback, useEffect, useRef, useState } from 'react'

import type { SystemHealthReport } from '@/modules/admin/models/admin.types'
import { adminApi } from '@/modules/admin/services/admin.api'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'

interface UseAdminHealthViewModelParams {
  enabled: boolean
}

export function useAdminHealthViewModel({ enabled }: UseAdminHealthViewModelParams) {
  const { t } = useTranslation()
  const [healthReport, setHealthReport] = useState<SystemHealthReport | null>(null)
  const [isLoadingHealth, setIsLoadingHealth] = useState(false)
  const [healthError, setHealthError] = useState<string | null>(null)

  const requestSeqRef = useRef(0)

  const fetchHealth = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoadingHealth(true)
    setHealthError(null)
    try {
      const response = await adminApi.getSystemHealth()
      if (seq !== requestSeqRef.current) return
      setHealthReport(response.data)
    } catch (error: unknown) {
      if (seq !== requestSeqRef.current) return
      const message = error instanceof ApiError ? error.message : t('admin.health.errorFallback')
      setHealthError(message)
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoadingHealth(false)
      }
    }
  }, [t])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchHealth()
    })
    return () => {
      cancelled = true
    }
  }, [enabled, fetchHealth])

  return {
    healthReport,
    isLoadingHealth,
    healthError,
    fetchHealth,
  }
}
