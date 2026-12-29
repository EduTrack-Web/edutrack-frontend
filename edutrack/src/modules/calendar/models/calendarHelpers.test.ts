import { describe, expect, it } from 'vitest'
import type { CalendarEvent } from './calendar.types'
import { buildDuplicateEventDraft, mergeSelectedCategoryIds } from './calendarHelpers'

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
  const at = (month: number, day: number, hour: number, minute = 0) => new Date(2026, month - 1, day, hour, minute).toISOString()
  const now = new Date(2026, 11, 24, 16, 40)
  const draftOf = (patch: Partial<CalendarEvent>) =>
    buildDuplicateEventDraft({ ...baseEvent, ...patch }, { titlePrefix: 'Bản sao - ', now })
  const range = (draft: ReturnType<typeof draftOf>) =>
    `${draft.startDate} ${draft.startTime} - ${draft.endDate} ${draft.endTime}`

  it.each([
    ['past', at(12, 12, 8, 30), at(12, 12, 10)],
    ['future', at(12, 30, 8, 30), at(12, 30, 10)],
  ])('keeps the time of a %s event and moves it to today', (_label, startDate, endDate) => {
    const draft = draftOf({ startDate, endDate })

    expect(range(draft)).toBe('2026-12-24 08:30 - 2026-12-24 10:00')
    expect(draft.title).toBe('Bản sao - Họp nhóm đồ án')
    expect(draft.checklist.every((item) => item.isCompleted === false)).toBe(true)
    expect(draft.reminders[0]?.quantity).toBe(15)
  })

  it('keeps an overnight event ending on the following day', () => {
    const draft = draftOf({ startDate: at(12, 12, 18), endDate: at(12, 13, 5) })

    expect(range(draft)).toBe('2026-12-24 18:00 - 2026-12-25 05:00')
  })

  it('rolls multi-day ranges over the end of the year', () => {
    const draft = buildDuplicateEventDraft(
      { ...baseEvent, startDate: at(3, 1, 22), endDate: at(3, 3, 6) },
      { titlePrefix: '', now: new Date(2026, 11, 31, 9) },
    )

    expect(range(draft)).toBe('2026-12-31 22:00 - 2027-01-02 06:00')
  })

  it('keeps all-day events all-day with the same number of days', () => {
    const draft = draftOf({ isAllDay: true, startDate: at(12, 12, 0), endDate: at(12, 14, 23, 59) })

    expect(draft.isAllDay).toBe(true)
    expect(draft.startDate).toBe('2026-12-24')
    expect(draft.endDate).toBe('2026-12-26')
  })

  it('keeps the deadline time and its distance in days from the start', () => {
    const draft = draftOf({ entryType: 'task', startDate: at(12, 10, 9), endDate: at(12, 10, 10), deadline: at(12, 12, 17) })

    expect(draft.hasDeadline).toBe(true)
    expect(`${draft.deadlineDate} ${draft.deadlineTime}`).toBe('2026-12-26 17:00')
  })

  it('moves a single-weekday repeat and its end date along with the copy', () => {
    const draft = draftOf({
      startDate: at(12, 7, 9),
      endDate: at(12, 7, 10),
      recurrence: { frequency: 'weekly', interval: 1, daysOfWeek: [1], until: at(12, 21, 9) },
    })

    expect(draft.recurrence.daysOfWeek).toEqual([4])
    expect(draft.recurrence.until).toBe(at(1 + 12, 7, 9))
  })
})

describe('mergeSelectedCategoryIds', () => {
  const categories = [{ id: 'a', isVisible: true }, { id: 'b', isVisible: true }, { id: 'moi', isVisible: true }]

  it('lần tải đầu lấy đúng trạng thái hiển thị đã lưu', () => {
    expect(mergeSelectedCategoryIds([], new Set(), [{ id: 'a', isVisible: true }, { id: 'b', isVisible: false }])).toEqual(['a'])
  })

  it('lịch vừa thêm tự hiển thị, lịch người dùng đang ẩn vẫn ẩn', () => {
    expect(mergeSelectedCategoryIds(['a'], new Set(['a', 'b']), categories)).toEqual(['a', 'moi'])
  })

  it('đang ẩn hết lịch cũ thì chỉ lịch mới hiển thị', () => {
    expect(mergeSelectedCategoryIds([], new Set(['a', 'b']), categories)).toEqual(['moi'])
  })

  it('bỏ lịch đã xóa hoặc không còn được chia sẻ', () => {
    expect(mergeSelectedCategoryIds(['a', 'b'], new Set(['a', 'b']), [{ id: 'b', isVisible: true }])).toEqual(['b'])
  })
})
