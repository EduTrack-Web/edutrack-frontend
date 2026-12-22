import { describe, expect, it } from 'vitest'
import type { CalendarPreferences, VietnameseHolidayItem } from './calendar.types'
import {
  DEFAULT_CALENDAR_PREFERENCES,
  filterHolidaysByPreferences,
  formatHolidayLunarSubtitle,
  formatHolidaySolarDate,
  formatHolidayTooltip,
  getHolidayNote,
  getVisibleHolidayDateRange,
  groupHolidaysByDate,
  localizeHolidayLunarLabel,
  localizeHolidayName,
} from './vietnameseHolidays'

const sampleHolidays: VietnameseHolidayItem[] = [
  {
    id: '2026-04-26:hung_kings',
    solarDate: '2026-04-26',
    name: 'Giỗ Tổ Hùng Vương',
    category: 'public_holiday',
    calendarType: 'lunar',
    isDayOff: true,
    lunarDateLabel: '10/3 Âm lịch',
  },
  {
    id: '2026-11-20:teachers_day',
    solarDate: '2026-11-20',
    name: 'Ngày Nhà giáo Việt Nam',
    category: 'observance',
    calendarType: 'solar',
    isDayOff: false,
  },
]

describe('vietnamese holidays view helpers', () => {
  it('filters holidays according to master and category toggles', () => {
    expect(filterHolidaysByPreferences(sampleHolidays, DEFAULT_CALENDAR_PREFERENCES)).toHaveLength(2)

    const disabledAll: CalendarPreferences = {
      ...DEFAULT_CALENDAR_PREFERENCES,
      showVietnameseHolidays: false,
    }
    expect(filterHolidaysByPreferences(sampleHolidays, disabledAll)).toEqual([])

    const onlyPublic: CalendarPreferences = {
      ...DEFAULT_CALENDAR_PREFERENCES,
      showObservanceHolidays: false,
    }
    expect(filterHolidaysByPreferences(sampleHolidays, onlyPublic).map((h) => h.id)).toEqual([
      '2026-04-26:hung_kings',
    ])

    const onlyObservances: CalendarPreferences = {
      ...DEFAULT_CALENDAR_PREFERENCES,
      showPublicHolidays: false,
    }
    expect(filterHolidaysByPreferences(sampleHolidays, onlyObservances).map((h) => h.id)).toEqual([
      '2026-11-20:teachers_day',
    ])
  })

  it('groups visible holidays by solar date and builds descriptive tooltips', () => {
    const grouped = groupHolidaysByDate(
      {
        '2026-04-26': [sampleHolidays[0]!],
        '2026-11-20': [sampleHolidays[1]!],
      },
      { ...DEFAULT_CALENDAR_PREFERENCES, showObservanceHolidays: false },
    )

    expect(Object.keys(grouped)).toEqual(['2026-04-26'])
    expect(formatHolidayTooltip(sampleHolidays[0]!)).toBe('Ngày nghỉ lễ: Giỗ Tổ Hùng Vương (10/3 Âm lịch)')
    expect(formatHolidayTooltip(sampleHolidays[0]!, false)).toBe('Ngày nghỉ lễ: Giỗ Tổ Hùng Vương')
    expect(formatHolidayTooltip(sampleHolidays[1]!)).toBe('Ngày lễ/Kỷ niệm: Ngày Nhà giáo Việt Nam')
  })

  it('formats solar dates, lunar Can Chi subtitles, and concise holiday notes', () => {
    expect(formatHolidaySolarDate('2026-04-26')).toMatch(/^Chủ [Nn]hật, 26 tháng 4, 2026$/)
    expect(
      formatHolidayLunarSubtitle({
        ...sampleHolidays[0]!,
        lunarDate: { day: 10, month: 3, year: 2026, isLeapMonth: false, yearCanChi: 'Bính Ngọ' },
      }),
    ).toBe('Nhằm ngày 10 tháng 3 Âm lịch, năm Bính Ngọ')
    expect(
      formatHolidayLunarSubtitle(
        {
          ...sampleHolidays[0]!,
          lunarDate: { day: 10, month: 3, year: 2026, isLeapMonth: false, yearCanChi: 'Bính Ngọ' },
        },
        false,
      ),
    ).toBeNull()
    expect(getHolidayNote(sampleHolidays[0]!)).toBe('Ngày nghỉ lễ')
    expect(getHolidayNote(sampleHolidays[1]!)).toBe('Ngày lễ/Kỷ niệm')
    expect(
      getHolidayNote({
        ...sampleHolidays[0]!,
        calendarType: 'compensatory',
      }),
    ).toBe('Ngày nghỉ bù/hoán đổi')
    expect(
      getHolidayNote({
        ...sampleHolidays[0]!,
        notes: 'Nghỉ theo công văn mới',
      }),
    ).toBe('Nghỉ theo công văn mới')
    expect(getVisibleHolidayDateRange('list', new Date(2026, 10, 26))).toEqual({
      from: '2026-01-01',
      to: '2026-12-31',
    })
  })

  it('localizes Vietnamese holiday names, lunar labels, and tooltips in English mode', () => {
    expect(localizeHolidayName(sampleHolidays[0]!, 'EN')).toBe("Hung Kings' Commemoration Day")
    expect(localizeHolidayName(sampleHolidays[1]!, 'EN')).toBe("Vietnamese Teachers' Day")
    expect(
      localizeHolidayName(
        { id: '2026-02-17:tet_1', name: 'Mùng 1 Tết Nguyên Đán' },
        'EN',
      ),
    ).toBe('Lunar New Year (Day 1)')
    expect(localizeHolidayLunarLabel('10/3 Âm lịch', 'EN')).toBe('10/3 (Lunar)')
    expect(formatHolidayTooltip(sampleHolidays[0]!, true, 'EN')).toBe(
      "Public holiday: Hung Kings' Commemoration Day (10/3 (Lunar))",
    )
    expect(formatHolidayTooltip(sampleHolidays[1]!, true, 'EN')).toBe(
      "Observance/Traditional holiday: Vietnamese Teachers' Day",
    )
  })
})
