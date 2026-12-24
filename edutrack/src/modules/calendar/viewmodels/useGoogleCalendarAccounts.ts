import { useEffect, useState } from 'react'
import type { GoogleCalendarIntegrationStatus } from '@/modules/calendar/models/calendar.types'
import { calendarApi } from '@/modules/calendar/services/calendarApi'

/** Tài khoản Google đã liên kết, tải khi biểu mẫu/hộp thoại mở. Lỗi mạng thì coi như không có. */
export function useGoogleCalendarAccounts(enabled: boolean): GoogleCalendarIntegrationStatus[] {
  const [accounts, setAccounts] = useState<GoogleCalendarIntegrationStatus[]>([])
  useEffect(() => {
    if (!enabled) return
    let active = true
    void Promise.resolve(calendarApi.getGoogleIntegrations?.())
      .then((result) => {
        if (active) setAccounts(result?.data?.integrations ?? [])
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [enabled])
  return accounts
}
