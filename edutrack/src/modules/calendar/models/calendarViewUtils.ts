import { CALENDAR_KEYS } from '@/modules/calendar/models/calendarI18nKeys'
import type { TranslationKey } from '@/modules/i18n/services/translator'

export const HOUR_HEIGHT = 48

export const HOURS_24 = Array.from({ length: 24 }, (_, i) => ({
  hour: i,
  label: i === 0 ? '12 AM' : i < 12 ? `${i} AM` : i === 12 ? '12 PM' : `${i - 12} PM`,
}))

export const WEEKDAY_KEYS = [
  CALENDAR_KEYS.WEEKDAY_SUN,
  CALENDAR_KEYS.WEEKDAY_MON,
  CALENDAR_KEYS.WEEKDAY_TUE,
  CALENDAR_KEYS.WEEKDAY_WED,
  CALENDAR_KEYS.WEEKDAY_THU,
  CALENDAR_KEYS.WEEKDAY_FRI,
  CALENDAR_KEYS.WEEKDAY_SAT,
] as const

export const SHORT_WEEKDAY_KEYS = [
  CALENDAR_KEYS.WEEKDAY_SHORT_SUN,
  CALENDAR_KEYS.WEEKDAY_SHORT_MON,
  CALENDAR_KEYS.WEEKDAY_SHORT_TUE,
  CALENDAR_KEYS.WEEKDAY_SHORT_WED,
  CALENDAR_KEYS.WEEKDAY_SHORT_THU,
  CALENDAR_KEYS.WEEKDAY_SHORT_FRI,
  CALENDAR_KEYS.WEEKDAY_SHORT_SAT,
] as const

export function formatMinutesToHHMM(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440
  const hh = Math.floor(wrapped / 60)
  const mm = wrapped % 60
  return `${hh < 10 ? `0${hh}` : hh}:${mm < 10 ? `0${mm}` : mm}`
}

export function formatEventTime(
  startStr: string,
  endStr: string,
  isAllDay: boolean,
  allDayText = 'All day',
  locale = 'vi-VN',
): string {
  try {
    const start = new Date(startStr)
    const end = new Date(endStr)
    if (isAllDay) return allDayText
    const timeStart = start.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    const timeEnd = end.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    if (timeStart === timeEnd && start.toDateString() === end.toDateString()) {
      return timeStart
    }
    return `${timeStart} – ${timeEnd}`
  } catch {
    return `${startStr} – ${endStr}`
  }
}

export function getTimeZoneOffsetLabel(tz?: string): string {
  try {
    const formatter = new Intl.DateTimeFormat('en', {
      timeZone: tz || 'Asia/Ho_Chi_Minh',
      timeZoneName: 'shortOffset',
    })
    const parts = formatter.formatToParts(new Date())
    const tzPart = parts.find((p) => p.type === 'timeZoneName')
    return tzPart ? tzPart.value : 'GMT+7'
  } catch {
    return 'GMT+7'
  }
}

export function formatDayHeader(dateStr: string, locale = 'vi-VN'): string {
  try {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr)
    const d = match
      ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
      : new Date(dateStr)
    return d.toLocaleDateString(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    })
  } catch {
    return dateStr
  }
}

export type CalendarTranslateFn = (key: TranslationKey, params?: Record<string, string | number>) => string
