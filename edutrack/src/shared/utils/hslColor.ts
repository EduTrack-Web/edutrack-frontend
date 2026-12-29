export interface HslColor {
  hue: number
  saturation: number
  lightness: number
}

export const isHexColor = (value: string): boolean => /^#[0-9a-f]{6}$/i.test(value)

export const hexToHsl = (hex: string): HslColor => {
  if (!isHexColor(hex)) return { hue: 214, saturation: 89, lightness: 18 }
  const [red, green, blue] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number]
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  const lightness = (max + min) / 2
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1))
  const sector = delta === 0
    ? 0
    : max === red ? ((green - blue) / delta + 6) % 6 : max === green ? (blue - red) / delta + 2 : (red - green) / delta + 4
  return {
    hue: Math.round(sector * 60) % 360,
    saturation: Math.round(saturation * 100),
    lightness: Math.round(lightness * 100),
  }
}

export const hslToHex = ({ hue, saturation, lightness }: HslColor): string => {
  const l = lightness / 100
  const spread = (saturation / 100) * Math.min(l, 1 - l)
  const channel = (offset: number): string => {
    const k = (offset + hue / 30) % 12
    const value = l - spread * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(value * 255).toString(16).padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}
