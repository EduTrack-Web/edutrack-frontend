import { describe, expect, it } from 'vitest'

import type { CalendarCategory, CalendarEvent } from '@/modules/calendar/models/calendar.types'
import {
  filterShareableEvents,
  groupByCalendar,
  listEventYears,
  listOwnedEvents,
  MAX_SHARED_EVENTS,
  NO_CALENDAR_ID,
  resolvePeriodRange,
  toggleSelectedEvent,
  type CustomPeriod,
  type EventPeriod,
} from '@/modules/chat/models/chatEventPicker'

const now = new Date(2026, 11, 30, 10)
const custom: CustomPeriod = { unit: 'day', date: '2026-12-31' }

const makeCalendar = (id: string, name: string): CalendarCategory => ({
  id, userId: 'u-1', name, color: '#111111', description: '', isVisible: true, isDefault: false,
})

const makeEvent = (id: string, start: Date, overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id,
  userId: 'u-1',
  entryType: 'event',
  title: id,
  description: '',
  priority: 'medium',
  startDate: start.toISOString(),
  endDate: new Date(start.getTime() + 3_600_000).toISOString(),
  isAllDay: false,
  location: '',
  onlineMeetingUrl: '',
  submissionUrl: '',
  color: '#2563EB',
  availability: 'busy',
  visibility: 'default',
  isCompleted: false,
  checklist: [],
  reminders: [],
  ...overrides,
})

const idsIn = (events: CalendarEvent[], period: EventPeriod, value: CustomPeriod = custom, weekStartsOn: 0 | 1 = 1) =>
  filterShareableEvents(events, { query: '', calendarId: '', range: resolvePeriodRange(period, value, now, weekStartsOn) }, 'earliest')
    .map((item) => item.event.id)

describe('chatEventPicker', () => {
  it('only offers the events the user owns, once per series', () => {
    const start = new Date(2026, 11, 30, 8)
    expect(listOwnedEvents([
      makeEvent('mine', start),
      makeEvent('mine__occ_1', start, { _baseEventId: 'mine' }),
      makeEvent('other', start, { userId: 'u-2' }),
      makeEvent('task', start, { entryType: 'task' }),
    ], 'u-1').map((item) => item.id)).toEqual(['mine'])
  })

  it('filters by today, this week and this month across a year boundary', () => {
    const events = [
      makeEvent('monday', new Date(2026, 11, 28, 8)),
      makeEvent('today', new Date(2026, 11, 30, 8)),
      makeEvent('sunday', new Date(2027, 0, 3, 8)),
      makeEvent('next-week', new Date(2027, 0, 4, 8)),
      makeEvent('early-month', new Date(2026, 11, 1, 8)),
    ]
    expect(idsIn(events, 'today')).toEqual(['today'])
    expect(idsIn(events, 'week')).toEqual(['monday', 'today', 'sunday'])
    expect(idsIn(events, 'week', custom, 0)).toEqual(['monday', 'today'])
    expect(idsIn(events, 'month')).toEqual(['early-month', 'monday', 'today'])
    expect(idsIn(events, 'all')).toHaveLength(5)
    expect(idsIn(events, 'upcoming')).toEqual(['sunday', 'next-week'])
  })

  it('filters by a chosen day, month and year', () => {
    const events = [
      makeEvent('dec-31', new Date(2026, 11, 31, 23)),
      makeEvent('jan-15', new Date(2027, 0, 15, 8)),
      makeEvent('jun-01', new Date(2027, 5, 1, 0)),
    ]
    expect(idsIn(events, 'custom', { unit: 'day', date: '2026-12-31' })).toEqual(['dec-31'])
    expect(idsIn(events, 'custom', { unit: 'day', date: '' })).toHaveLength(3)
    expect(idsIn(events, 'custom', { unit: 'month', year: 2027, month: 1 })).toEqual(['dec-31', 'jan-15'].slice(1))
    expect(idsIn(events, 'custom', { unit: 'year', year: 2027 })).toEqual(['jan-15', 'jun-01'])
  })

  it('keeps events that are still running and leaves out those ending at midnight', () => {
    const running = makeEvent('running', new Date(2026, 11, 29, 8), { endDate: new Date(2026, 11, 30, 12).toISOString() })
    const ended = makeEvent('ended', new Date(2026, 11, 29), { endDate: new Date(2026, 11, 30).toISOString(), isAllDay: true })
    expect(idsIn([running, ended], 'today')).toEqual(['running'])
    expect(idsIn([running, ended], 'upcoming')).toEqual(['running'])
  })

  it('finds the occurrence of a recurring event inside the chosen period', () => {
    const weekly = makeEvent('weekly', new Date(2026, 8, 3, 8), { recurrence: { frequency: 'weekly', interval: 1 } })
    const [match] = filterShareableEvents([weekly], {
      query: '', calendarId: '', range: resolvePeriodRange('week', custom, now, 1),
    })
    expect(match?.startsAt).toEqual(new Date(2026, 11, 31, 8))
    expect(idsIn([weekly], 'today')).toEqual([])
    const removed = { ...weekly, startDate: new Date(2026, 11, 30, 8).toISOString(), exceptionDates: [new Date(2026, 11, 30, 8).toISOString()] }
    expect(idsIn([removed], 'today')).toEqual([])
  })

  it('searches without accents and filters by calendar, then groups calendars by name', () => {
    const study = makeCalendar('c-1', 'Học tập')
    const club = makeCalendar('c-2', 'Câu lạc bộ')
    const events = [
      makeEvent('a', new Date(2026, 11, 30, 8), { title: 'Đồ án', calendar: study, calendarId: 'c-1' }),
      makeEvent('b', new Date(2026, 11, 30, 9), { location: 'Hội trường', calendar: club, calendarId: 'c-2' }),
      makeEvent('c', new Date(2026, 11, 30, 7)),
    ]
    const filter = (query: string, calendarId = '') =>
      filterShareableEvents(events, { query, calendarId, range: null }).map((item) => item.event.id)
    expect(filter('do an')).toEqual(['a'])
    expect(filter('hoi truong')).toEqual(['b'])
    expect(filter('', 'c-1')).toEqual(['a'])
    expect(filter('', NO_CALENDAR_ID)).toEqual(['c'])
    const groups = groupByCalendar(filterShareableEvents(events, { query: '', calendarId: '', range: null }))
    expect(groups.map((group) => group.name)).toEqual(['Câu lạc bộ', 'Học tập', null])
  })

  it('lists the latest date first by default and can start from the earliest', () => {
    const events = [
      makeEvent('middle', new Date(2026, 11, 30, 8)),
      makeEvent('past', new Date(2025, 0, 5, 8)),
      makeEvent('future', new Date(2027, 5, 1, 8)),
    ]
    const filters = { query: '', calendarId: '', range: null }
    expect(filterShareableEvents(events, filters).map((item) => item.event.id)).toEqual(['future', 'middle', 'past'])
    expect(filterShareableEvents(events, filters, 'earliest').map((item) => item.event.id)).toEqual(['past', 'middle', 'future'])
  })

  it('never selects more than ten events', () => {
    const full = Array.from({ length: MAX_SHARED_EVENTS }, (_, index) => `e-${index}`)
    expect(MAX_SHARED_EVENTS).toBe(10)
    expect(toggleSelectedEvent(full, 'extra')).toEqual(full)
    expect(toggleSelectedEvent(full, 'e-0')).toHaveLength(9)
    expect(toggleSelectedEvent(['e-1'], 'e-2')).toEqual(['e-1', 'e-2'])
  })

  it('lists the years that have events plus the years around now', () => {
    expect(listEventYears([makeEvent('old', new Date(2023, 1, 1))], 2026)).toEqual([2027, 2026, 2025, 2023])
  })
})
