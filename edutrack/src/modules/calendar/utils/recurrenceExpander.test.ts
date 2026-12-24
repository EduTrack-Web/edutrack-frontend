import { describe, expect, it } from 'vitest'

import type { CalendarEvent } from '@/modules/calendar/models/calendar.types'
import {
  expandAllRecurringEvents,
  expandRecurringEvent,
  getRecurrenceDisplayLabel,
} from '@/modules/calendar/utils/recurrenceExpander'

const makeFeEvent = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id: 'fe-evt-1',
  userId: 'u-1',
  entryType: 'event',
  title: 'Lớp học',
  description: '',
  priority: 'medium',
  startDate: '2026-01-31T08:00:00.000Z',
  endDate: '2026-01-31T09:00:00.000Z',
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
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

describe('recurrenceExpander utilities', () => {
  it('returns empty for non-recurring events and clamps monthly occurrences to shorter months', () => {
    expect(expandRecurringEvent(makeFeEvent(), new Date('2026-01-01'), new Date('2026-04-01'))).toEqual([])

    const monthly = expandRecurringEvent(
      makeFeEvent({ recurrence: { frequency: 'monthly', interval: 1, count: 3 } }),
      new Date('2026-01-01T00:00:00.000Z'),
      new Date('2026-04-01T00:00:00.000Z'),
    )
    expect(monthly.map((e) => e.startDate.slice(0, 7))).toEqual(['2026-02', '2026-03'])
  })

  it('expands weekdays and custom weekday sets while skipping exceptionDates', () => {
    const weekdays = expandAllRecurringEvents(
      [
        makeFeEvent({
          startDate: '2026-12-24T08:00:00.000Z',
          endDate: '2026-12-24T09:00:00.000Z',
          recurrence: { frequency: 'weekdays', interval: 1, count: 3 },
          exceptionDates: ['2026-12-25T08:00:00.000Z'],
        }),
      ],
      new Date('2026-12-24T00:00:00.000Z'),
      new Date('2026-12-31T23:59:59.000Z'),
    )
    expect(weekdays.map((e) => e.startDate.slice(0, 10))).toEqual(['2026-12-24', '2026-12-28'])

    const custom = expandRecurringEvent(
      makeFeEvent({
        startDate: '2026-12-21T08:00:00.000Z', // Monday
        endDate: '2026-12-21T09:00:00.000Z',
        recurrence: { frequency: 'custom', interval: 1, daysOfWeek: [1, 3, 5], until: '2026-12-28T23:59:59.000Z' },
      }),
      new Date('2026-12-21T00:00:00.000Z'),
      new Date('2026-12-31T23:59:59.000Z'),
    )
    expect(custom.length).toBeGreaterThanOrEqual(3)
  })

  it('formats recurrence labels across frequencies in VI and EN', () => {
    expect(getRecurrenceDisplayLabel(undefined, 'VI')).toBe('')
    expect(getRecurrenceDisplayLabel({ frequency: 'none', interval: 1 })).toBe('')
    expect(getRecurrenceDisplayLabel({ frequency: 'daily', interval: 1 }, 'VI')).toBeTruthy()
    expect(getRecurrenceDisplayLabel({ frequency: 'daily', interval: 2 }, 'EN')).toContain('2')
    expect(getRecurrenceDisplayLabel({ frequency: 'weekly', interval: 1 }, 'VI')).toBeTruthy()
    expect(getRecurrenceDisplayLabel({ frequency: 'monthly', interval: 2 }, 'EN')).toContain('2')
    expect(getRecurrenceDisplayLabel({ frequency: 'yearly', interval: 1 }, 'VI')).toBeTruthy()
    expect(getRecurrenceDisplayLabel({ frequency: 'weekdays', interval: 1 }, 'EN')).toBeTruthy()
    expect(getRecurrenceDisplayLabel({ frequency: 'custom', interval: 2, daysOfWeek: [1, 5] }, 'VI')).toContain('2')
    expect(getRecurrenceDisplayLabel({ frequency: 'custom', interval: 3, daysOfWeek: [] }, 'EN')).toContain('3')
  })
})
