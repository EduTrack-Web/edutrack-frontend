import { describe, expect, it } from 'vitest'
import type { CalendarEvent } from './calendar.types'
import { buildDuplicateEventDraft } from './calendarHelpers'

const baseEvent: CalendarEvent = {
  id: 'evt-1',
  userId: 'user-1',
  entryType: 'event',
  title: 'Họp nhóm đồ án',
  description: 'Trao đổi tiến độ tuần',
  startDate: '2026-12-01T09:00:00.000Z',
  endDate: '2026-12-01T10:30:00.000Z',
  isAllDay: false,
  location: 'Phòng A201',
  onlineMeetingUrl: 'https://meet.google.com/abc',
  submissionUrl: '',
  color: '#2563EB',
  priority: 'medium',
  availability: 'busy',
  visibility: 'default',
  timeZone: 'Asia/Ho_Chi_Minh',
  isCompleted: true,
  reminders: [{ method: 'in-app', minutesBefore: 15 }],
  checklist: [
    { id: 's1', title: 'Chuẩn bị slide', isCompleted: true },
    { id: 's2', title: 'Gửi biên bản', isCompleted: false },
  ],
}

describe('buildDuplicateEventDraft', () => {
  it('sets past events to the current date and time while preserving duration', () => {
    const now = new Date(2026, 11, 12, 16, 40, 0, 0)
    const draft = buildDuplicateEventDraft(baseEvent, { titlePrefix: 'Bản sao - ', now })

    expect(draft.title).toBe('Bản sao - Họp nhóm đồ án')
    expect(draft.startDate).toBe('2026-12-12')
    expect(draft.startTime).toBe('16:40')
    expect(draft.endDate).toBe('2026-12-12')
    expect(draft.endTime).toBe('18:10')
    expect(draft.checklist.every((item) => item.isCompleted === false)).toBe(true)
    expect(draft.reminders[0]?.quantity).toBe(15)
  })

  it('keeps future event date and time unchanged', () => {
    const now = new Date(2026, 11, 12, 16, 40, 0, 0)
    const futureStart = new Date(2026, 11, 20, 8, 30, 0, 0)
    const futureEnd = new Date(2026, 11, 20, 10, 0, 0, 0)
    const futureEvent: CalendarEvent = {
      ...baseEvent,
      startDate: futureStart.toISOString(),
      endDate: futureEnd.toISOString(),
    }

    const draft = buildDuplicateEventDraft(futureEvent, { titlePrefix: 'Copy of ', now })

    expect(draft.title).toBe('Copy of Họp nhóm đồ án')
    expect(draft.startDate).toBe('2026-12-20')
    expect(draft.startTime).toBe('08:30')
    expect(draft.endDate).toBe('2026-12-20')
    expect(draft.endTime).toBe('10:00')
  })

  it('shifts past task deadline along with new start time', () => {
    const now = new Date(2026, 11, 12, 16, 0, 0, 0)
    const pastTask: CalendarEvent = {
      ...baseEvent,
      entryType: 'task',
      startDate: new Date(2026, 11, 10, 9, 0, 0, 0).toISOString(),
      endDate: new Date(2026, 11, 10, 10, 0, 0, 0).toISOString(),
      deadline: new Date(2026, 11, 10, 17, 0, 0, 0).toISOString(),
    }

    const draft = buildDuplicateEventDraft(pastTask, { titlePrefix: 'Bản sao - ', now })

    expect(draft.hasDeadline).toBe(true)
    expect(draft.startDate).toBe('2026-12-12')
    expect(draft.startTime).toBe('16:00')
    expect(draft.deadlineDate).toBe('2026-12-13')
    expect(draft.deadlineTime).toBe('00:00')
  })
})
