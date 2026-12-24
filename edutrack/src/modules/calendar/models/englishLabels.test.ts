import { describe, expect, it } from 'vitest'

import { resolveGooglePeople } from '@/modules/calendar/models/googlePeople'
import { formatHolidayLunarSubtitle, localizeHolidayName } from '@/modules/calendar/models/vietnameseHolidays'

const VIETNAMESE = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/i

describe('nhãn tiếng Anh của lịch', () => {
  it('dịch hết tên ngày nghỉ lễ, kể cả ngày nghỉ liền kề', () => {
    const names = [
      ['new_year_break_1', 'Nghỉ Tết Dương lịch'], ['labor_break', 'Nghỉ lễ 30/4 - 1/5'],
      ['hung_kings_break_1', 'Nghỉ lễ Giỗ Tổ Hùng Vương'], ['national_day_break_2', 'Nghỉ lễ Quốc khánh'],
      ['moi_1', 'Nghỉ lễ Quốc khánh'], ['moi_2', 'Nghỉ Tết Dương lịch'],
    ]
    for (const [key, name] of names) {
      expect(localizeHolidayName({ id: `2027:${key}`, name: name! }, 'EN')).not.toMatch(VIETNAMESE)
    }
  })

  it('đổi năm can chi sang năm con giáp', () => {
    const holiday = { lunarDate: { day: 26, month: 3, year: 2027, isLeapMonth: false, yearCanChi: 'Đinh Mùi' } }
    expect(formatHolidayLunarSubtitle(holiday as never, true, 'EN')).toBe('Lunar calendar: Day 26, Month 3, Year of the Fire Goat')
    expect(formatHolidayLunarSubtitle(holiday as never, true, 'VI')).toContain('năm Đinh Mùi')
  })

  it('không hiện địa chỉ lịch phụ làm người tổ chức', () => {
    const creator = { email: 'a@gmail.com' }
    expect(resolveGooglePeople({ organizer: { email: 'x@group.calendar.google.com', displayName: 'Dạy' }, creator }))
      .toEqual({ organizer: creator, creator: undefined })
  })
})
