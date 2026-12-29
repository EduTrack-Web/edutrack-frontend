import { describe, expect, it } from 'vitest'

import { parseTimeInput } from '@/shared/utils/calendarGrid'
import { hexToHsl, hslToHex, isHexColor } from '@/shared/utils/hslColor'

describe('picker inputs', () => {
  it('accepts a time while typing only when it is complete and valid', () => {
    expect(parseTimeInput('9:30')).toBe('09:30')
    expect(parseTimeInput('0930')).toBe('09:30')
    expect(parseTimeInput('23:59')).toBe('23:59')
    for (const raw of ['', '9', '93', '103', '9:3', '24:00', '12:60', 'abcd']) expect(parseTimeInput(raw)).toBeNull()
  })

  it('completes short times when the field is left', () => {
    expect(parseTimeInput('7', true)).toBe('07:00')
    expect(parseTimeInput('930', true)).toBe('09:30')
    expect(parseTimeInput('14h', true)).toBe('14:00')
    expect(parseTimeInput('14h5', true)).toBe('14:05')
    for (const raw of ['', '25', '1260', '99:99']) expect(parseTimeInput(raw, true)).toBeNull()
  })

  it('converts colors both ways and rejects broken codes', () => {
    for (const hex of ['#ff0000', '#00ff00', '#0000ff', '#ffffff', '#000000', '#808080']) expect(hslToHex(hexToHsl(hex))).toBe(hex)
    expect(isHexColor('#052659')).toBe(true)
    expect(isHexColor('#05265')).toBe(false)
    expect(isHexColor('red')).toBe(false)
  })
})
