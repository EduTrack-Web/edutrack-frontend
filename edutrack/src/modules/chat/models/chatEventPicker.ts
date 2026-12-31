import type { CalendarEvent, WeekStartDay } from '@/modules/calendar/models/calendar.types'
import { resolveEventBaseId } from '@/modules/calendar/models/calendarHelpers'
import { expandRecurringEvent } from '@/modules/calendar/utils/recurrenceExpander'

export const MAX_SHARED_EVENTS = 10
export const NO_CALENDAR_ID = 'none'

const UPCOMING_WINDOW_YEARS = 2

export type EventPeriod = 'all' | 'upcoming' | 'today' | 'week' | 'month' | 'custom'

export type CustomPeriod =
  | { unit: 'day'; date: string }
  | { unit: 'month'; year: number; month: number }
  | { unit: 'year'; year: number }

export type EventSortOrder = 'latest' | 'earliest'

export interface EventRange {
  start: Date
  end: Date
}

export interface ShareableEvent {
  event: CalendarEvent
  startsAt: Date
}

export interface ShareableEventGroup {
  id: string
  name: string | null
  color: string
  items: ShareableEvent[]
}

export const normalizeFilterText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim()

export const listOwnedEvents = (events: readonly CalendarEvent[], userId: string): CalendarEvent[] => {
  const byId = new Map<string, CalendarEvent>()
  for (const event of events) {
    if (event.entryType !== 'event' || !userId || event.userId !== userId) continue
    const baseId = resolveEventBaseId(event)
    if (!byId.has(baseId)) byId.set(baseId, baseId === event.id ? event : { ...event, id: baseId })
  }
  return [...byId.values()]
}

export const calendarIdOf = (event: CalendarEvent): string =>
  event.calendar?.id ?? event.calendarId ?? NO_CALENDAR_ID

const parseIsoDay = (value: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null
}

export const resolvePeriodRange = (
  period: EventPeriod,
  custom: CustomPeriod,
  now: Date,
  weekStartsOn: WeekStartDay,
): EventRange | null => {
  const year = now.getFullYear()
  const month = now.getMonth()
  const day = now.getDate()
  switch (period) {
    case 'all':
      return null
    case 'upcoming':
      return { start: now, end: new Date(year + UPCOMING_WINDOW_YEARS, month, day) }
    case 'today':
      return { start: new Date(year, month, day), end: new Date(year, month, day + 1) }
    case 'week': {
      const first = day - ((now.getDay() - weekStartsOn + 7) % 7)
      return { start: new Date(year, month, first), end: new Date(year, month, first + 7) }
    }
    case 'month':
      return { start: new Date(year, month, 1), end: new Date(year, month + 1, 1) }
    case 'custom': {
      if (custom.unit === 'year') return { start: new Date(custom.year, 0, 1), end: new Date(custom.year + 1, 0, 1) }
      if (custom.unit === 'month') {
        return { start: new Date(custom.year, custom.month - 1, 1), end: new Date(custom.year, custom.month, 1) }
      }
      const start = parseIsoDay(custom.date)
      return start
        ? { start, end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1) }
        : null
    }
  }
}

const findStartInRange = (event: CalendarEvent, range: EventRange | null): Date | null => {
  const baseStart = new Date(event.startDate)
  if (!range) return baseStart
  const duration = Math.max(0, Date.parse(event.endDate || event.startDate) - baseStart.getTime())
  const overlaps = (start: Date): boolean => {
    const endMs = start.getTime() + duration
    return start < range.end && (endMs > range.start.getTime() || start >= range.start)
  }
  const isExcluded = event.exceptionDates?.some(
    (value) => new Date(value).toDateString() === baseStart.toDateString(),
  )
  if (!isExcluded && overlaps(baseStart)) return baseStart
  const occurrence = expandRecurringEvent(event, new Date(range.start.getTime() - duration), range.end)
    .map((item) => new Date(item.startDate))
    .find(overlaps)
  return occurrence ?? null
}

export const filterShareableEvents = (
  events: readonly CalendarEvent[],
  filters: { query: string; calendarId: string; range: EventRange | null },
  sortOrder: EventSortOrder = 'latest',
): ShareableEvent[] => {
  const direction = sortOrder === 'latest' ? -1 : 1
  const query = normalizeFilterText(filters.query)
  return events
    .flatMap((event) => {
      if (filters.calendarId && calendarIdOf(event) !== filters.calendarId) return []
      if (
        query
        && !normalizeFilterText(event.title).includes(query)
        && !normalizeFilterText(event.location ?? '').includes(query)
      ) return []
      const startsAt = findStartInRange(event, filters.range)
      return startsAt ? [{ event, startsAt }] : []
    })
    .sort((first, second) => direction * (first.startsAt.getTime() - second.startsAt.getTime()))
}

export const groupByCalendar = (items: readonly ShareableEvent[]): ShareableEventGroup[] => {
  const groups = new Map<string, ShareableEventGroup>()
  for (const item of items) {
    const id = calendarIdOf(item.event)
    const group = groups.get(id)
    if (group) {
      group.items.push(item)
      continue
    }
    groups.set(id, {
      id,
      name: item.event.calendar?.name ?? null,
      color: item.event.calendar?.color ?? item.event.color,
      items: [item],
    })
  }
  return [...groups.values()].sort((first, second) => {
    if (first.name === null || second.name === null) return first.name === second.name ? 0 : first.name === null ? 1 : -1
    return first.name.localeCompare(second.name, 'vi')
  })
}

export const toggleSelectedEvent = (selectedIds: readonly string[], eventId: string): string[] => {
  if (selectedIds.includes(eventId)) return selectedIds.filter((id) => id !== eventId)
  return selectedIds.length >= MAX_SHARED_EVENTS ? [...selectedIds] : [...selectedIds, eventId]
}

export const listEventYears = (events: readonly CalendarEvent[], currentYear: number): number[] => {
  const years = new Set([currentYear - 1, currentYear, currentYear + 1])
  for (const event of events) {
    const year = new Date(event.startDate).getFullYear()
    if (!Number.isNaN(year)) years.add(year)
  }
  return [...years].sort((first, second) => second - first)
}
