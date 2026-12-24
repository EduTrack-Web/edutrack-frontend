import type { GoogleCalendarIntegrationStatus } from '@/modules/calendar/models/calendar.types'

/** Một nhãn gọn cho 4 cách chọn chiều đồng bộ. */
export const googleDirectionBadge = (
  account: Pick<GoogleCalendarIntegrationStatus, 'syncFromGoogleEnabled' | 'syncToGoogleEnabled'>,
) => {
  if (account.syncToGoogleEnabled && account.syncFromGoogleEnabled) {
    return { label: 'ET ⇄ GG', hintKey: 'calendar.googleDirection.hintBoth' as const }
  }
  if (account.syncToGoogleEnabled) return { label: 'ET ➔ GG', hintKey: 'calendar.googleDirection.hintPush' as const }
  if (account.syncFromGoogleEnabled) return { label: 'GG ➔ ET', hintKey: 'calendar.googleDirection.hintPull' as const }
  return { label: null, hintKey: 'calendar.googleDirection.hintOff' as const }
}

export const findGoogleAccount = (
  integrations: readonly GoogleCalendarIntegrationStatus[],
  email: string | undefined,
) => integrations.find((account) => account.googleEmail.toLowerCase() === email?.toLowerCase())

export const pullDisabledNoticeKey = (
  account: Pick<GoogleCalendarIntegrationStatus, 'syncFromGoogleEnabled' | 'syncToGoogleEnabled'>,
): 'calendar.googleDirection.bothOff' | 'calendar.googleDirection.pullOff' | null => {
  if (account.syncFromGoogleEnabled) return null
  return account.syncToGoogleEnabled ? 'calendar.googleDirection.pullOff' : 'calendar.googleDirection.bothOff'
}
