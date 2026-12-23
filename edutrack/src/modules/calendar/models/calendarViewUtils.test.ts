import { describe, expect, it } from 'vitest'

import {
  formatDayHeader,
  formatEventTime,
  formatMinutesToHHMM,
  getTimeZoneOffsetLabel,
  HOURS_24,
} from '@/modules/calendar/models/calendarViewUtils'

describe('calendarViewUtils', () => {
  it('provides 24 formatted hours and wraps minutes around midnight', () => {
    expect(HOURS_24).toHaveLength(24)
    expect(HOURS_24[0]?.label).toBe('12 AM')
    expect(HOURS_24[12]?.label).toBe('12 PM')
    expect(formatMinutesToHHMM(0)).toBe('00:00')
    expect(formatMinutesToHHMM(90)).toBe('01:30')
    expect(formatMinutesToHHMM(1445)).toBe('00:05')
    expect(formatMinutesToHHMM(-30)).toBe('23:30')
  })

  it('formats all-day, instant, and range event times plus day headers and timezone offsets', () => {
    expect(formatEventTime('2026-12-23T09:00:00.000Z', '2026-12-23T10:00:00.000Z', true, 'Cả ngày')).toBe('Cả ngày')
    expect(formatEventTime('2026-12-23T02:00:00.000Z', '2026-12-23T02:00:00.000Z', false, 'All day', 'vi-VN')).toMatch(/^\d{2}:\d{2}$/)
    expect(formatEventTime('2026-12-23T02:00:00.000Z', '2026-12-23T03:30:00.000Z', false, 'All day', 'vi-VN')).toContain('–')

    expect(getTimeZoneOffsetLabel('UTC')).toContain('GMT')
    expect(getTimeZoneOffsetLabel('Invalid/Zone')).toBe('GMT+7')
    expect(formatDayHeader('2026-12-23', 'vi-VN')).toContain('2026')
  })
})
