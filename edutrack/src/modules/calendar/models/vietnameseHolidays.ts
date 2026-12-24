import { interfaceLocale, translate, type InterfaceLanguage } from '@/modules/i18n/services/translator'
import type { CalendarPreferences, VietnameseHolidayItem, WeekStartDay } from './calendar.types'
import { getVisibleLunarDateRange, type DateOnlyRange, type LunarCalendarViewMode } from './lunarCalendar'

export const VIETNAM_HOLIDAY_CALENDAR_COLOR = '#16a34a'

export const VIETNAM_HOLIDAY_BADGE_CLASSES =
  'border-green-300/90 bg-green-50 text-green-800 dark:border-green-700/60 dark:bg-green-950/50 dark:text-green-200'

export const VIETNAM_HOLIDAY_DOT_CLASS = 'bg-green-600'

export const HOLIDAY_LOAD_ERROR_MESSAGE = 'Không thể tải dữ liệu ngày lễ'
export const HOLIDAY_OUT_OF_RANGE_MESSAGE = 'Chưa có dữ liệu ngày lễ cho giai đoạn này'

export const DEFAULT_CALENDAR_PREFERENCES: CalendarPreferences = {
  showLunarCalendar: false,
  showVietnameseHolidays: true,
  showPublicHolidays: true,
  showObservanceHolidays: true,
  weekStartsOn: 1,
}

export const filterHolidaysByPreferences = (
  holidays: readonly VietnameseHolidayItem[],
  preferences: CalendarPreferences,
): VietnameseHolidayItem[] => {
  if (!preferences.showVietnameseHolidays) return []

  return holidays.filter((item) => {
    if (item.category === 'public_holiday') return preferences.showPublicHolidays
    return preferences.showObservanceHolidays
  })
}

export const groupHolidaysByDate = (
  holidaysByDate: Readonly<Record<string, VietnameseHolidayItem[]>>,
  preferences: CalendarPreferences,
): Readonly<Record<string, VietnameseHolidayItem[]>> => {
  if (!preferences.showVietnameseHolidays) return {}

  const result: Record<string, VietnameseHolidayItem[]> = {}
  for (const [dateKey, items] of Object.entries(holidaysByDate)) {
    const visible = filterHolidaysByPreferences(items, preferences)
    if (visible.length > 0) {
      result[dateKey] = visible
    }
  }
  return result
}

const EN_HOLIDAY_NAMES_BY_KEY: Readonly<Record<string, string>> = {
  // Group A: Public Holidays
  new_year: "New Year's Day",
  reunification: 'Reunification Day',
  labor_day: "International Workers' Day",
  national_day: 'National Day',
  war_invalids_public: "War Invalids and Martyrs' Day",
  culture_day: 'Vietnam Culture Day',
  hung_kings: "Hung Kings' Commemoration Day",
  tet_1: 'Lunar New Year (Day 1)',
  tet_2: 'Lunar New Year (Day 2)',
  tet_3: 'Lunar New Year (Day 3)',

  // Group A: Observances
  party_founding: 'Founding Day of the CPV',
  valentine: "Valentine's Day",
  doctors_day: "Vietnamese Doctors' Day",
  womens_day: "International Women's Day",
  youth_union: 'Ho Chi Minh Communist Youth Union Day',
  childrens_day: "International Children's Day",
  family_day: 'Vietnamese Family Day',
  war_invalids: "War Invalids and Martyrs' Day",
  august_revolution: 'August Revolution Day',
  vn_womens_day: "Vietnamese Women's Day",
  teachers_day: "Vietnamese Teachers' Day",
  army_day: "Vietnam People's Army Founding Day",
  christmas: 'Christmas Day',
  lantern_festival: 'Lantern Festival (Full Moon of 1st Lunar Month)',
  cold_food: 'Cold Food Festival (Tet Han Thuc)',
  buddha_birthday: "Buddha's Birthday",
  doan_ngo: 'Duanwu Festival (Tet Doan Ngo)',
  vu_lan: 'Vu Lan Festival',
  mid_autumn: 'Mid-Autumn Festival',
  kitchen_gods: "Kitchen Gods' Day",

  // Group B: Official Year-specific Days Off
  new_year_break_1: 'New Year Break',
  new_year_break_2: 'New Year Break',
  hung_kings_break_1: "Hung Kings' Commemoration Break",
  hung_kings_break_2: "Hung Kings' Commemoration Break",
  labor_break: 'Reunification & Labor Day Break',
  national_day_break_1: 'National Day Break',
  national_day_break_2: 'National Day Break',
  tet_28: "Lunar New Year's Eve (28th Lunar Day)",
  tet_29: "Lunar New Year's Eve (29th Lunar Day)",
  tet_30: "Lunar New Year's Eve (30th Lunar Day)",
  tet_eve: "Lunar New Year's Eve",
  tet_4: 'Lunar New Year (Day 4)',
  tet_5: 'Lunar New Year (Day 5)',
  tet_comp_1: 'Lunar New Year (Compensatory Day Off)',
  tet_comp_2: 'Lunar New Year (Compensatory Day Off)',
  new_year_swap: "New Year's Day (Swapped Day Off)",
  reunification_swap: 'Reunification & Labor Day (Swapped Day Off)',
  labor_swap: 'Reunification & Labor Day (Swapped Day Off)',
  hung_kings_comp: "Hung Kings' Commemoration Day (Compensatory Day Off)",
  labor_comp: "International Workers' Day (Compensatory Day Off)",
  national_day_swap: 'National Day (Swapped Day Off)',
  national_day_adj: 'National Day (Adjacent Day Off)',
}

const extractHolidayKey = (id: string): string => {
  const colonIdx = id.indexOf(':')
  return colonIdx >= 0 ? id.slice(colonIdx + 1) : id
}

export const localizeHolidayName = (
  holiday: Pick<VietnameseHolidayItem, 'id' | 'name'>,
  language: InterfaceLanguage = 'VI',
): string => {
  if (language === 'VI') return holiday.name

  const key = extractHolidayKey(holiday.id)
  const mapped = EN_HOLIDAY_NAMES_BY_KEY[key]
  if (mapped) return mapped

  const mungMatch = /^Mùng\s+(\d+)\s+Tết Nguyên Đán$/i.exec(holiday.name.trim())
  if (mungMatch) return `Lunar New Year (Day ${mungMatch[1]})`

  return holiday.name
    .replace('Tết Dương lịch', "New Year's Day")
    .replace('Tết Nguyên Đán', 'Lunar New Year')
    .replace('Giỗ Tổ Hùng Vương', "Hung Kings' Commemoration Day")
    .replace('Ngày Chiến thắng', 'Reunification Day')
    .replace('Ngày Quốc tế Lao động', "International Workers' Day")
    .replace('Ngày Quốc khánh', 'National Day')
    .replace('Ngày Văn hóa Việt Nam', 'Vietnam Culture Day')
    .replace('Dịp 30/4 - 1/5', 'Reunification & Labor Day')
    .replace('(Nghỉ bù)', '(Compensatory Day Off)')
    .replace('(Ngày hoán đổi)', '(Swapped Day Off)')
    .replace('(Nghỉ liền kề)', '(Adjacent Day Off)')
    .replace('30/4 - 1/5', 'Reunification & Labor Day')
    .replace('Quốc khánh', 'National Day')
    .replace(/^Nghỉ( lễ)?\s+(.+)$/, '$2 (Day Off)')
}

export const localizeHolidayLunarLabel = (
  label: string | undefined,
  language: InterfaceLanguage = 'VI',
): string | undefined => {
  if (!label || language === 'VI') return label
  return label
    .replace(/\s*nhuận/gi, ' leap')
    .replace(/\s*Âm lịch/gi, ' (Lunar)')
    .trim()
}

export const formatHolidayTooltip = (
  holiday: VietnameseHolidayItem,
  showLunarCalendar = true,
  language: InterfaceLanguage = 'VI',
): string => {
  const categoryLabel = translate(
    language,
    holiday.category === 'public_holiday'
      ? 'calendar.holiday.typePublic'
      : 'calendar.holiday.typeObservance',
  )
  const displayName = localizeHolidayName(holiday, language)
  const displayLunar = localizeHolidayLunarLabel(holiday.lunarDateLabel, language)
  return showLunarCalendar && displayLunar
    ? `${categoryLabel}: ${displayName} (${displayLunar})`
    : `${categoryLabel}: ${displayName}`
}

export const formatHolidaySolarDate = (
  solarDate: string,
  language: InterfaceLanguage = 'VI',
): string => {
  const [yearStr, monthStr, dayStr] = solarDate.split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return solarDate
  }
  const date = new Date(year, month - 1, day)
  if (language === 'EN') {
    return date.toLocaleDateString(interfaceLocale(language), {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }
  const weekday = date.toLocaleDateString('vi-VN', { weekday: 'long' })
  const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1)
  return `${capitalizedWeekday}, ${day} tháng ${month}, ${year}`
}

const ELEMENT_BY_CAN: Readonly<Record<string, string>> = {
  Giáp: 'Wood', Ất: 'Wood', Bính: 'Fire', Đinh: 'Fire', Mậu: 'Earth', Kỷ: 'Earth', Canh: 'Metal', Tân: 'Metal', Nhâm: 'Water', Quý: 'Water',
}
const ANIMAL_BY_CHI: Readonly<Record<string, string>> = {
  Tý: 'Rat', Sửu: 'Ox', Dần: 'Tiger', Mão: 'Cat', Thìn: 'Dragon', Tỵ: 'Snake', Ngọ: 'Horse', Mùi: 'Goat', Thân: 'Monkey', Dậu: 'Rooster', Tuất: 'Dog', Hợi: 'Pig',
}

const localizeYearName = (yearCanChi: string, language: InterfaceLanguage): string => {
  if (language === 'VI') return yearCanChi
  const [can = '', chi = ''] = yearCanChi.normalize('NFC').split(' ')
  const animal = ANIMAL_BY_CHI[chi]
  return animal ? `Year of the ${[ELEMENT_BY_CAN[can], animal].filter(Boolean).join(' ')}` : yearCanChi
}

export const formatHolidayLunarSubtitle = (
  holiday: VietnameseHolidayItem,
  showLunarCalendar = true,
  language: InterfaceLanguage = 'VI',
): string | null => {
  if (!showLunarCalendar) return null
  if (holiday.lunarDate) {
    const leapText = holiday.lunarDate.isLeapMonth
      ? translate(language, 'calendar.lunar.leapSuffix')
      : ''
    return translate(language, 'calendar.holiday.lunarSubtitle', {
      day: holiday.lunarDate.day,
      month: holiday.lunarDate.month,
      leap: leapText,
      canChi: localizeYearName(holiday.lunarDate.yearCanChi, language),
    })
  }
  if (holiday.lunarDateLabel?.trim()) {
    return translate(language, 'calendar.holiday.lunarFallback', {
      label: localizeHolidayLunarLabel(holiday.lunarDateLabel.trim(), language) ?? holiday.lunarDateLabel.trim(),
    })
  }
  return null
}

export interface HolidayNoteLabels {
  typePublic?: string
  typeCompensatory?: string
  typeObservance?: string
}

export const getHolidayNote = (
  holiday: VietnameseHolidayItem,
  labels: HolidayNoteLabels = {},
): string => {
  if (holiday.notes?.trim()) return holiday.notes.trim()
  if (holiday.calendarType === 'compensatory') {
    return labels.typeCompensatory ?? 'Ngày nghỉ bù/hoán đổi'
  }
  if (holiday.isDayOff) {
    return labels.typePublic ?? 'Ngày nghỉ lễ'
  }
  return labels.typeObservance ?? 'Ngày lễ/Kỷ niệm'
}

export const getVisibleHolidayDateRange = (
  viewMode: LunarCalendarViewMode,
  currentDate: Date,
  weekStartsOn: WeekStartDay = 0,
): DateOnlyRange => {
  if (viewMode === 'list') {
    const year = currentDate.getFullYear()
    return { from: `${year}-01-01`, to: `${year}-12-31` }
  }
  return getVisibleLunarDateRange(viewMode, currentDate, weekStartsOn) ?? {
    from: `${currentDate.getFullYear()}-01-01`,
    to: `${currentDate.getFullYear()}-12-31`,
  }
}
