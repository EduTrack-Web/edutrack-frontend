import { describe, expect, it } from 'vitest'

import type { CalendarEvent } from '@/modules/calendar/models/calendar.types'
import {
  coversOneDay,
  describeOccurrences,
  linkedEventPath,
  noteFromEventQuery,
  occurrenceStart,
  rangesOfScope,
  readOccurrence,
} from '@/modules/calendar/models/linkedOccurrences'

const t = (key: string, params?: Record<string, string | number>) => [key.split('.').at(-1), ...Object.values(params ?? {})].join(' ')
const local = (day: number) => new Date(2031, 2, day, 9)
const weekly = {
  id: 'e1',
  startDate: local(3).toISOString(),
  endDate: new Date(2031, 2, 3, 10).toISOString(),
  recurrence: { frequency: 'weekly', interval: 1 },
} as CalendarEvent

describe('linkedOccurrences', () => {
  it('describes every kind of range', () => {
    const say = (...ranges: { from: string | null; to: string | null }[]) => describeOccurrences(ranges, t, 'vi-VN')
    expect(say()).toBe('all')
    expect(say({ from: '2031-03-10', to: '2031-03-10' })).toBe('only 10/03/2031')
    expect(say({ from: '2031-03-10', to: null })).toBe('from 10/03/2031')
    expect(say({ from: null, to: '2031-03-10' })).toBe('until 10/03/2031')
    expect(say({ from: '2031-03-10', to: '2031-03-17' })).toBe('between 10/03/2031 17/03/2031')
    expect(say({ from: null, to: '2031-03-09' }, { from: '2031-03-11', to: null })).toBe('some')
  })

  it('turns a scope into ranges', () => {
    const occurrence = local(10).toISOString()
    expect(rangesOfScope('all', occurrence)).toEqual([])
    expect(rangesOfScope('this', occurrence)).toEqual([{ from: '2031-03-10', to: '2031-03-10' }])
    expect(rangesOfScope('following', occurrence)).toEqual([{ from: '2031-03-10', to: null }])
    expect(coversOneDay(rangesOfScope('this', occurrence))).toBe(true)
    expect(coversOneDay([])).toBe(false)
    expect(coversOneDay(undefined)).toBe(false)
  })

  it('opens the requested occurrence, or the first one when it no longer exists', () => {
    expect(occurrenceStart(weekly, local(17).toISOString())).toEqual(local(17))
    expect(occurrenceStart(weekly, local(18).toISOString())).toEqual(local(3))
    expect(occurrenceStart({ ...weekly, exceptionDates: [local(17).toISOString()] }, local(17).toISOString())).toEqual(local(3))
    expect(occurrenceStart({ ...weekly, recurrence: { frequency: 'none', interval: 1 } }, local(17).toISOString())).toEqual(local(3))
    expect(occurrenceStart(weekly, null)).toEqual(local(3))
  })

  it('builds links that remember the occurrence', () => {
    expect(linkedEventPath('e1')).toBe('/calendar?linkedEventId=e1')
    expect(linkedEventPath('e1', '2031-03-10T02:00:00.000Z')).toBe('/calendar?linkedEventId=e1&occurrence=2031-03-10T02%3A00%3A00.000Z')
    expect(noteFromEventQuery('')).toBe('')
    expect(noteFromEventQuery('e1')).toBe('?returnEventId=e1')
    expect(readOccurrence('x')).toBeNull()
    expect(readOccurrence('2031-03-10T02:00:00.000Z')).toBe('2031-03-10T02:00:00.000Z')
  })
})
