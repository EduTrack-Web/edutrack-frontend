import type { GoogleCalendarIntegrationStatus } from '@/modules/calendar/models/calendar.types'

export const GOOGLE_TARGET_PREFIX = 'google:'

/** Lịch Google ghi được, đang đồng bộ, thuộc tài khoản bật EduTrack ➔ Google: chỉ những lịch này nhận sự kiện mới. */
export const writableGoogleCalendars = (integrations: readonly GoogleCalendarIntegrationStatus[]) =>
  integrations
    .filter((account) => account.status === 'connected' && account.syncToGoogleEnabled)
    .flatMap((account) =>
      account.calendars
        .filter((calendar) => calendar.isSelected && (calendar.accessRole === 'owner' || calendar.accessRole === 'writer'))
        .map((calendar) => ({ account, calendar, value: `${GOOGLE_TARGET_PREFIX}${calendar.id}` })),
    )

export const findGoogleAccount = (
  integrations: readonly GoogleCalendarIntegrationStatus[],
  email: string | undefined,
) => integrations.find((account) => account.googleEmail.toLowerCase() === email?.toLowerCase())

/** Câu thông báo khi bấm đồng bộ hoặc đổi tùy chọn mà một chiều đang tắt; `null` khi đồng bộ từ Google vẫn bật. */
export const pullDisabledNoticeKey = (
  account: Pick<GoogleCalendarIntegrationStatus, 'syncFromGoogleEnabled' | 'syncToGoogleEnabled'>,
): 'calendar.googleDirection.bothOff' | 'calendar.googleDirection.pullOff' | null => {
  if (account.syncFromGoogleEnabled) return null
  return account.syncToGoogleEnabled ? 'calendar.googleDirection.pullOff' : 'calendar.googleDirection.bothOff'
}
