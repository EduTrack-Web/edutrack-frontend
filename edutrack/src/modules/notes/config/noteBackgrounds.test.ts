import { describe, expect, it } from 'vitest'

import { NOTE_BACKGROUND_OPTIONS } from '@/modules/notes/config/notes.config'

const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrast = (left: string, right: string): number => {
  const [high, low] = [luminance(left), luminance(right)].sort((a, b) => b - a) as [number, number]
  return (high + 0.05) / (low + 0.05)
}

describe('note background palette', () => {
  it('keeps exactly eight backgrounds', () => {
    expect(NOTE_BACKGROUND_OPTIONS.map((option) => option.value)).toEqual([
      'default', 'white', 'navy', 'blue', 'mint', 'yellow', 'rose', 'lavender',
    ])
  })

  it('gives tinted backgrounds separate light and dark colours with readable text', () => {
    for (const option of NOTE_BACKGROUND_OPTIONS.slice(3)) {
      const [, light, dark] = option.editorClass.match(/^bg-\[(#[\da-f]{6})\] dark:bg-\[(#[\da-f]{6})\]$/) ?? []
      expect(option.cardClass).toBe(option.editorClass)
      expect(option.swatchClass).toContain(`dark:bg-[${dark}]`)
      expect(contrast(light!, '#052659')).toBeGreaterThanOrEqual(4.5)
      expect(contrast(dark!, '#ffffff')).toBeGreaterThanOrEqual(4.5)
      expect(contrast(dark!, '#cbd5e1')).toBeGreaterThanOrEqual(4.5)
    }
  })
})
