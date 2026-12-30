import type { CalendarEvent } from '@/modules/calendar/models/calendar.types'
import { toLocalDateKey } from '@/modules/calendar/models/lunarCalendar'
import { expandAllRecurringEvents } from '@/modules/calendar/utils/recurrenceExpander'
import type { TranslationKey } from '@/modules/i18n/services/translator'
import type { NoteLinkDayRange, NoteLinkScope } from '@/modules/notes/models/notes.types'

type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string

export const linkedEventPath = (eventId: string, occurrence?: string | null): string =>
  `/calendar?${new URLSearchParams({ linkedEventId: eventId, ...(occurrence ? { occurrence } : {}) })}`

export const noteFromEventQuery = (eventId: string, occurrence?: string): string =>
  eventId ? `?${new URLSearchParams({ returnEventId: eventId, ...(occurrence ? { returnOccurrence: occurrence } : {}) })}` : ''

export const readOccurrence = (value: string | null): string | null =>
  value && !Number.isNaN(Date.parse(value)) ? value : null

export const occurrenceStart = (event: CalendarEvent, occurrence: string | null | undefined): Date => {
  const base = new Date(event.startDate)
  if (!occurrence || !event.recurrence || event.recurrence.frequency === 'none') return base
  const wanted = new Date(occurrence)
  const from = new Date(wanted.getFullYear(), wanted.getMonth(), wanted.getDate())
  const to = new Date(wanted.getFullYear(), wanted.getMonth(), wanted.getDate() + 1)
  const found = expandAllRecurringEvents([event], from, to)
    .find((item) => toLocalDateKey(new Date(item.startDate)) === toLocalDateKey(wanted))
  return found ? new Date(found.startDate) : base
}

export const rangesOfScope = (scope: NoteLinkScope, occurrence: string): NoteLinkDayRange[] => {
  if (scope === 'all') return []
  const day = toLocalDateKey(new Date(occurrence))
  return [{ from: day, to: scope === 'this' ? day : null }]
}

export const coversOneDay = (ranges: readonly NoteLinkDayRange[] | undefined): boolean =>
  ranges?.length === 1 && ranges[0]?.from !== null && ranges[0]?.from === ranges[0]?.to

export const describeOccurrences = (
  ranges: readonly NoteLinkDayRange[],
  t: Translate,
  locale: string,
): string => {
  const [range] = ranges
  if (!range) return t('calendar.linkScope.all')
  const format = (day: string) =>
    new Date(`${day}T00:00:00`).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
  if (ranges.length > 1 || (!range.from && !range.to)) return t('calendar.linkScope.some')
  if (!range.to) return t('calendar.linkScope.from', { date: format(range.from ?? '') })
  if (!range.from) return t('calendar.linkScope.until', { date: format(range.to) })
  return range.from === range.to
    ? t('calendar.linkScope.only', { date: format(range.from) })
    : t('calendar.linkScope.between', { from: format(range.from), to: format(range.to) })
}
