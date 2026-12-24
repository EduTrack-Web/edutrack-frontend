import { interfaceLocale, translate, type InterfaceLanguage, type TranslationKey } from '@/modules/i18n/services/translator'
import type {
  GoogleCalendarAccessRole,
  GoogleCalendarConnectionItem,
  GoogleCalendarIntegrationStatus,
  GoogleSyncConflictVersion,
} from './calendar.types'

const GOOGLE_CONFLICT_FIELD_KEYS: Readonly<Record<string, TranslationKey>> = {
  title: 'calendar.google.conflictField.title',
  description: 'calendar.google.conflictField.description',
  startDate: 'calendar.google.conflictField.startDate',
  endDate: 'calendar.google.conflictField.endDate',
  isAllDay: 'calendar.google.conflictField.isAllDay',
  location: 'calendar.google.conflictField.location',
  onlineMeetingUrl: 'calendar.google.conflictField.onlineMeetingUrl',
  availability: 'calendar.google.conflictField.availability',
  visibility: 'calendar.google.conflictField.visibility',
  timeZone: 'calendar.google.conflictField.timeZone',
  recurrence: 'calendar.google.conflictField.recurrence',
}

export const getGoogleConflictFieldLabel = (
  field: string,
  language: InterfaceLanguage = 'VI',
): string => {
  const key = GOOGLE_CONFLICT_FIELD_KEYS[field]
  return key ? translate(language, key) : field
}

export const GOOGLE_CONFLICT_FIELD_LABELS: Readonly<Record<string, string>> = {
  title: 'Tiêu đề sự kiện',
  description: 'Mô tả/ghi chú',
  startDate: 'Thời gian bắt đầu',
  endDate: 'Thời gian kết thúc',
  isAllDay: 'Cả ngày',
  location: 'Địa điểm',
  onlineMeetingUrl: 'Liên kết họp trực tuyến',
  availability: 'Trạng thái bận/rảnh',
  visibility: 'Quyền riêng tư',
  timeZone: 'Múi giờ',
  recurrence: 'Quy tắc lặp lại',
}

export const resolveGoogleSyncRedirectFeedback = (
  params: {
    googleSyncSuccess: string | null
    googleSyncError: string | null
    integrationId?: string | null
    fromLink?: string | null
    otherAccount?: string | null
  },
  language: InterfaceLanguage = 'VI',
): {
  type: 'success' | 'warning' | 'error'
  message: string
  openConflicts: boolean
  openCalendarSelectionIntegrationId?: string
} | null => {
  if (params.googleSyncSuccess === 'ACCOUNT_CONNECTED') {
    return {
      type: 'success',
      message: translate(
        language,
        params.otherAccount === '1' ? 'calendar.googleOffer.otherAccount' : 'calendar.google.redirect.accountConnected',
      ),
      openConflicts: false,
      ...(params.integrationId ? { openCalendarSelectionIntegrationId: params.integrationId } : {}),
    }
  }
  if (params.googleSyncSuccess === 'SYNCED') {
    return {
      type: 'success',
      message: translate(language, 'calendar.google.redirect.synced'),
      openConflicts: false,
    }
  }
  if (params.googleSyncSuccess === 'CONNECTED_WITH_CONFLICTS') {
    return {
      type: 'warning',
      message: translate(language, 'calendar.google.redirect.syncedWithConflicts'),
      openConflicts: true,
    }
  }
  if (params.googleSyncError) {
    if (params.fromLink === '1') {
      return { type: 'error', message: translate(language, 'calendar.googleOffer.notConnected'), openConflicts: false }
    }
    if (params.googleSyncError === 'GOOGLE_CALENDAR_PERMISSION_DENIED') {
      return {
        type: 'error',
        message: translate(language, 'calendar.google.redirect.permissionDenied'),
        openConflicts: false,
      }
    }
    if (params.googleSyncError === 'GOOGLE_CALENDAR_CONNECT_FAILED') {
      return {
        type: 'error',
        message: translate(language, 'calendar.google.redirect.connectFailed'),
        openConflicts: false,
      }
    }
    if (params.googleSyncError === 'GOOGLE_ACCOUNT_MISMATCH') {
      return {
        type: 'error',
        message: translate(language, 'calendar.google.redirect.accountMismatch'),
        openConflicts: false,
      }
    }
    if (params.googleSyncError === 'GOOGLE_REFRESH_TOKEN_MISSING') {
      return {
        type: 'error',
        message: translate(language, 'calendar.google.redirect.missingScope'),
        openConflicts: false,
      }
    }
    return {
      type: 'error',
      message: translate(language, 'calendar.google.redirect.syncFailed'),
      openConflicts: false,
    }
  }
  return null
}

export const sortGoogleIntegrations = (
  integrations: readonly GoogleCalendarIntegrationStatus[],
): GoogleCalendarIntegrationStatus[] =>
  [...integrations].sort((a, b) => {
    if (a.isPrimarySyncAccount !== b.isPrimarySyncAccount) {
      return a.isPrimarySyncAccount ? -1 : 1
    }
    return a.googleEmail.localeCompare(b.googleEmail)
  })

export const getGoogleAccessRoleLabel = (
  role: GoogleCalendarAccessRole,
  language: InterfaceLanguage = 'VI',
): string => {
  switch (role) {
    case 'owner':
      return translate(language, 'calendar.google.role.owner')
    case 'writer':
      return translate(language, 'calendar.google.role.writer')
    case 'reader':
    case 'freeBusyReader':
    default:
      return translate(language, 'calendar.google.role.reader')
  }
}

export const getGoogleCalendarSyncStatusLabel = (
  cal: GoogleCalendarConnectionItem,
  language: InterfaceLanguage = 'VI',
): string => {
  const locale = interfaceLocale(language)
  switch (cal.syncStatus) {
    case 'initial_sync_pending':
      return translate(language, 'calendar.google.status.initialPending')
    case 'initial_sync_running':
      return translate(language, 'calendar.google.status.initialRunning', {
        count: cal.fullSyncProgress?.syncedCount ?? 0,
      })
    case 'initial_sync_failed':
      return translate(language, 'calendar.google.status.initialFailed')
    case 'error':
      return translate(language, 'calendar.google.status.syncError')
    case 'active':
      return cal.lastSyncedAt
        ? translate(language, 'calendar.google.status.syncedAt', {
            time: new Date(cal.lastSyncedAt).toLocaleTimeString(locale, {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            }),
          })
        : translate(language, 'calendar.google.status.active')
    default:
      return translate(language, 'calendar.google.status.unselected')
  }
}

export const formatConflictVersionRange = (
  version: Pick<GoogleSyncConflictVersion, 'startDate' | 'endDate' | 'isAllDay'>,
  language: InterfaceLanguage = 'VI',
  timeZone?: string,
): string => {
  const start = new Date(version.startDate)
  const end = new Date(version.endDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${version.startDate} – ${version.endDate}`
  }

  const locale = interfaceLocale(language)
  const tzOption = timeZone ? { timeZone } : {}
  if (version.isAllDay) {
    const startLabel = start.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', ...tzOption })
    const endLabel = end.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', ...tzOption })
    return startLabel === endLabel
      ? translate(language, 'calendar.google.schedule.allDaySingle', { start: startLabel })
      : translate(language, 'calendar.google.schedule.allDayRange', { start: startLabel, end: endLabel })
  }

  const datePart = start.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', ...tzOption })
  const endDatePart = end.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', ...tzOption })
  const startTime = start.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false, ...tzOption })
  const endTime = end.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false, ...tzOption })

  if (datePart === endDatePart) {
    return `${datePart}, ${startTime} – ${endTime}`
  }
  return `${datePart} ${startTime} – ${endDatePart} ${endTime}`
}

const capitalizeFirst = (text: string): string =>
  text ? text.charAt(0).toUpperCase() + text.slice(1) : text

const getZonedDateParts = (date: Date, timeZone: string, language: InterfaceLanguage = 'VI') => {
  const locale = interfaceLocale(language)
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)

  const getNum = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? 0)

  const year = getNum('year')
  const month = getNum('month')
  const day = getNum('day')
  const hourStr = String(getNum('hour') % 24).padStart(2, '0')
  const minuteStr = String(getNum('minute')).padStart(2, '0')
  const weekdayRaw = new Intl.DateTimeFormat(locale, { timeZone, weekday: 'long' }).format(date)

  return {
    key: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    year,
    month,
    day,
    time: `${hourStr}:${minuteStr}`,
    weekday: capitalizeFirst(weekdayRaw),
  }
}

export const formatReadOnlyEventSchedule = (
  startIso: string,
  endIso: string,
  isAllDay: boolean,
  timeZone: string,
  currentYear = new Date().getFullYear(),
  language: InterfaceLanguage = 'VI',
): string => {
  const start = new Date(startIso)
  const end = new Date(endIso)
  if (Number.isNaN(start.getTime())) return ''

  let safeZone = timeZone || 'Asia/Ho_Chi_Minh'
  const locale = interfaceLocale(language)
  try {
    new Intl.DateTimeFormat(locale, { timeZone: safeZone })
  } catch {
    safeZone = 'Asia/Ho_Chi_Minh'
  }

  const s = getZonedDateParts(start, safeZone, language)
  const e = Number.isNaN(end.getTime()) ? s : getZonedDateParts(end, safeZone, language)
  const formatDay = (p: ReturnType<typeof getZonedDateParts>, includeYear: boolean) => {
    if (language === 'EN') {
      const monthName = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: safeZone }).format(
        new Date(Date.UTC(p.year, p.month - 1, p.day, 12, 0, 0)),
      )
      return includeYear
        ? `${p.weekday}, ${monthName} ${p.day}, ${p.year}`
        : `${p.weekday}, ${monthName} ${p.day}`
    }
    return includeYear
      ? `${p.weekday}, ${p.day} tháng ${p.month}, ${p.year}`
      : `${p.weekday}, ${p.day} tháng ${p.month}`
  }

  const sameDay = s.key === e.key
  if (isAllDay) {
    if (sameDay) {
      return formatDay(s, s.year !== currentYear)
    }
    const showYear = s.year !== currentYear || e.year !== currentYear || s.year !== e.year
    return `${formatDay(s, s.year !== e.year && showYear)} – ${formatDay(e, showYear)}`
  }

  if (sameDay) {
    return `${formatDay(s, s.year !== currentYear)} • ${s.time} – ${e.time}`
  }
  const showYear = s.year !== currentYear || e.year !== currentYear || s.year !== e.year
  return `${s.time}, ${formatDay(s, s.year !== e.year && showYear)} – ${e.time}, ${formatDay(e, showYear)}`
}

const GOOGLE_TECHNICAL_CALENDAR_ID_IN_PARENS_REGEX = /\s*\([^)]*@[\w.-]*calendar\.google\.com\)/gi
const GOOGLE_TECHNICAL_CALENDAR_ID_REGEX = /^[^\s@]+@[\w.-]*calendar\.google\.com$/i

/**
 * Strip technical `@group.calendar.google.com` IDs from Google Calendar display labels
 * while keeping the underlying calendar ID intact for sync operations.
 */
export const formatGoogleCalendarDisplayName = (
  summary: string | null | undefined,
  language: InterfaceLanguage = 'VI',
  accountEmail?: string,
): string => {
  const raw = (summary ?? '').trim()
  if (!raw) return ''
  // Lịch chính chưa đổi tên mang tên là địa chỉ Gmail; Google Lịch gọi nó là lịch của chính người dùng.
  if (accountEmail && raw.toLowerCase() === accountEmail.toLowerCase()) return language === 'EN' ? 'My calendar' : 'Lịch của tôi'
  const cleaned = raw.replace(GOOGLE_TECHNICAL_CALENDAR_ID_IN_PARENS_REGEX, '').trim()
  if (!cleaned || GOOGLE_TECHNICAL_CALENDAR_ID_REGEX.test(cleaned)) {
    return language === 'EN' ? 'Google sub-calendar' : 'Lịch phụ Google'
  }
  return cleaned
}
