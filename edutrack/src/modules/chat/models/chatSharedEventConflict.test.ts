import { describe, expect, it } from 'vitest'

import type { CalendarEvent, SharedEventPreview } from '@/modules/calendar/models/calendar.types'
import {
  computeSharedEventConflictHints,
  doTimeRangesOverlap,
  extractShareTokenFromEventPath,
} from './chatSharedEventConflict'

const makeSharedPreview = (overrides: Partial<SharedEventPreview> = {}): SharedEventPreview => ({
  id: 'shared-1',
  title: 'Họp nhóm TLCN',
  description: '',
  startDate: '2026-12-20T09:00:00.000Z',
  endDate: '2026-12-20T10:30:00.000Z',
  isAllDay: false,
  location: '',
  onlineMeetingUrl: '',
  color: '#052659',
  creator: { id: 'u2', fullName: 'Minh' },
  viewerStatus: 'none',
  ...overrides,
})

const makeOwnEvent = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
  id: 'own-1',
  userId: 'u1',
  calendarId: 'cal-1',
  title: 'Lớp Lập trình Web',
  description: '',
  startDate: '2026-12-20T09:30:00.000Z',
  endDate: '2026-12-20T11:00:00.000Z',
  isAllDay: false,
  location: '',
  onlineMeetingUrl: '',
  submissionUrl: '',
  color: '#3b82f6',
  priority: 'medium',
  entryType: 'event',
  isCompleted: false,
  checklist: [],
  reminders: [],
  availability: 'busy',
  visibility: 'private',
  guests: [],
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...overrides,
})

describe('chatSharedEventConflict', () => {
  it('extracts shareToken from /calendar/shared/:token paths', () => {
    expect(extractShareTokenFromEventPath('/calendar/shared/abc-123')).toBe('abc-123')
    expect(extractShareTokenFromEventPath('/calendar/shared/tok%201?ref=chat')).toBe('tok 1')
    expect(extractShareTokenFromEventPath('/notes/123')).toBeNull()
    expect(extractShareTokenFromEventPath(null)).toBeNull()
  })

  it('treats touching boundaries as non-overlapping', () => {
    const startA = Date.parse('2026-12-20T09:00:00.000Z')
    const endA = Date.parse('2026-12-20T10:00:00.000Z')
    const startB = Date.parse('2026-12-20T10:00:00.000Z')
    const endB = Date.parse('2026-12-20T11:00:00.000Z')

    expect(doTimeRangesOverlap(startA, endA, startB, endB)).toBe(false)
    expect(doTimeRangesOverlap(startA, endA, startA + 1000, endB)).toBe(true)
  })

  it('detects conflicts while excluding tasks, free events, and the shared event itself', () => {
    const nowMs = Date.parse('2026-12-16T08:00:00.000Z')
    const previews = new Map<string, SharedEventPreview | 'unavailable'>([
      ['tok-conflict', makeSharedPreview({ id: 'shared-1' })],
      ['tok-past', makeSharedPreview({
        id: 'shared-past',
        startDate: '2026-12-10T09:00:00.000Z',
        endDate: '2026-12-10T10:00:00.000Z',
      })],
      ['tok-missing', 'unavailable'],
    ])

    const ownEvents: CalendarEvent[] = [
      makeOwnEvent({ id: 'shared-1', title: 'Họp nhóm TLCN' }),
      makeOwnEvent({ id: 'task-1', entryType: 'task', title: 'Deadline nộp báo cáo' }),
      makeOwnEvent({ id: 'free-1', availability: 'free', title: 'Ghi chú rảnh' }),
      makeOwnEvent({ id: 'busy-1', title: 'Lớp Lập trình Web' }),
    ]

    const hints = computeSharedEventConflictHints(previews, ownEvents, nowMs)

    expect(hints['tok-conflict']?.status).toBe('conflict')
    expect(hints['tok-conflict']?.conflictCount).toBe(1)
    expect(hints['tok-conflict']?.conflictTitles).toEqual(['Lớp Lập trình Web'])

    expect(hints['tok-past']?.status).toBe('past')
    expect(hints['tok-missing']?.status).toBe('unavailable')
  })

  it('expands recurring own events when checking conflicts', () => {
    const nowMs = Date.parse('2026-12-16T08:00:00.000Z')
    const previews = new Map<string, SharedEventPreview | 'unavailable'>([
      ['tok-rec', makeSharedPreview({
        id: 'shared-2',
        startDate: '2026-12-27T09:00:00.000Z',
        endDate: '2026-12-27T10:00:00.000Z',
      })],
    ])

    const ownEvents: CalendarEvent[] = [
      makeOwnEvent({
        id: 'rec-1',
        title: 'Học nhóm hàng tuần',
        startDate: '2026-12-13T09:00:00.000Z',
        endDate: '2026-12-13T10:00:00.000Z',
        recurrence: { frequency: 'weekly', interval: 1 },
      }),
    ]

    const hints = computeSharedEventConflictHints(previews, ownEvents, nowMs)
    expect(hints['tok-rec']?.status).toBe('conflict')
    expect(hints['tok-rec']?.conflictTitles).toEqual(['Học nhóm hàng tuần'])
  })

  it.each([
    ['2026-12-20T13:00:00.000Z', '2026-12-20T15:00:00.000Z', 'conflict'],
    ['2026-12-20T14:00:00.000Z', '2026-12-20T15:00:00.000Z', 'free'],
    ['2026-12-20T09:00:00.000Z', '2026-12-20T11:00:00.000Z', 'free'],
    ['2026-12-21T13:00:00.000Z', '2026-12-21T15:00:00.000Z', 'free'],
  ])('checks a weekly 11:00-14:00 shift against %s - %s: %s', (startDate, endDate, status) => {
    const shift = makeOwnEvent({
      title: 'Ca làm',
      startDate: '2026-12-06T11:00:00.000Z',
      endDate: '2026-12-06T14:00:00.000Z',
      recurrence: { frequency: 'weekly', interval: 1 },
    })
    const hints = computeSharedEventConflictHints(
      new Map([['tok', makeSharedPreview({ startDate, endDate })]]),
      [shift],
      Date.parse('2026-12-19T00:00:00.000Z'),
    )
    expect(hints.tok?.status).toBe(status)
  })

  it('detects conflict when an earlier-starting event (11:00-14:00) overlaps a shared event (13:00-14:00) and preserves viewerStatus', () => {
    const nowMs = Date.parse('2026-12-16T08:00:00.000Z')
    const previews = new Map<string, SharedEventPreview | 'unavailable'>([
      ['tok-overlap', makeSharedPreview({
        id: 'shared-3',
        startDate: '2026-12-20T13:00:00.000Z',
        endDate: '2026-12-20T14:00:00.000Z',
        viewerStatus: 'none',
      })],
      ['tok-owner', makeSharedPreview({
        id: 'shared-4',
        startDate: '2026-12-21T08:00:00.000Z',
        endDate: '2026-12-21T09:00:00.000Z',
        viewerStatus: 'owner',
      })],
    ])

    const ownEvents: CalendarEvent[] = [
      makeOwnEvent({
        id: 'own-long',
        title: 'Thực hành buổi trưa',
        startDate: '2026-12-20T11:00:00.000Z',
        endDate: '2026-12-20T14:00:00.000Z',
      }),
      makeOwnEvent({
        id: 'shared-4',
        title: 'Họp nhóm TLCN',
        startDate: '2026-12-21T08:00:00.000Z',
        endDate: '2026-12-21T09:00:00.000Z',
      }),
    ]

    const hints = computeSharedEventConflictHints(previews, ownEvents, nowMs)
    expect(hints['tok-overlap']?.status).toBe('conflict')
    expect(hints['tok-overlap']?.conflictTitles).toEqual(['Thực hành buổi trưa'])
    expect(hints['tok-owner']?.viewerStatus).toBe('owner')
    expect(hints['tok-owner']?.status).toBe('free')
  })
})
