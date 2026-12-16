import type { TranslationKey } from '@/modules/i18n/services/translator'
import type { EventPriority, ReminderMethod } from './calendar.types'

export interface PriorityDetail {
  value: EventPriority
  label: string
  color: string
  dotColor: string
  defaultReminders: { method: ReminderMethod; quantity: number; unit: 'minutes' | 'hours' | 'days' | 'weeks' }[]
}

export const PRIORITY_CONFIG: Record<EventPriority, PriorityDetail> = {
  urgent: {
    value: 'urgent',
    label: 'Khẩn cấp',
    color: '#EF4444',
    dotColor: 'bg-red-500',
    defaultReminders: [
      { method: 'in-app', quantity: 15, unit: 'minutes' },
      { method: 'in-app', quantity: 1, unit: 'hours' },
    ],
  },
  high: {
    value: 'high',
    label: 'Ưu tiên cao',
    color: '#F59E0B',
    dotColor: 'bg-amber-500',
    defaultReminders: [
      { method: 'in-app', quantity: 1, unit: 'hours' },
    ],
  },
  medium: {
    value: 'medium',
    label: 'Trung bình',
    color: '#3B82F6',
    dotColor: 'bg-blue-500',
    defaultReminders: [
      { method: 'in-app', quantity: 1, unit: 'days' },
    ],
  },
  low: {
    value: 'low',
    label: 'Thấp',
    color: '#64748B',
    dotColor: 'bg-slate-400',
    defaultReminders: [
      { method: 'in-app', quantity: 15, unit: 'minutes' },
    ],
  },
}

export interface TimeZoneOption {
  value: string
  label: string
  labelKey?: TranslationKey
}

export const COMMON_TIMEZONES: readonly TimeZoneOption[] = [
  { value: 'Asia/Ho_Chi_Minh', label: 'Việt Nam (GMT+7 - Asia/Ho_Chi_Minh)', labelKey: 'calendar.tz.vietnam' },
  { value: 'Asia/Bangkok', label: 'Bangkok, Jakarta (GMT+7)' },
  { value: 'Asia/Singapore', label: 'Singapore, Kuala Lumpur (GMT+8)' },
  { value: 'Asia/Tokyo', label: 'Tokyo, Seoul (GMT+9)' },
  { value: 'Australia/Sydney', label: 'Sydney, Melbourne (GMT+11)' },
  { value: 'Europe/London', label: 'London (GMT+0 / GMT+1)' },
  { value: 'Europe/Paris', label: 'Paris, Berlin (GMT+1 / GMT+2)' },
  { value: 'America/New_York', label: 'New York, Toronto (GMT-5 / GMT-4)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles, San Francisco (GMT-8 / GMT-7)' },
  { value: 'UTC', label: 'Giờ phối hợp quốc tế (UTC)', labelKey: 'calendar.tz.utc' },
]

export const DEFAULT_CALENDAR_COLOR = '#2563EB'

export const GOOGLE_CALENDAR_EVENT_COLORS = [
  { id: '1', label: 'Oải hương', labelKey: 'calendar.color.lavender' as const, hex: '#7986CB' },
  { id: '2', label: 'Xô thơm', labelKey: 'calendar.color.sage' as const, hex: '#33B679' },
  { id: '3', label: 'Nho', labelKey: 'calendar.color.grape' as const, hex: '#8E24AA' },
  { id: '4', label: 'Hồng hạc', labelKey: 'calendar.color.flamingo' as const, hex: '#E67C73' },
  { id: '5', label: 'Chuối', labelKey: 'calendar.color.banana' as const, hex: '#F6BF26' },
  { id: '6', label: 'Quýt', labelKey: 'calendar.color.tangerine' as const, hex: '#F4511E' },
  { id: '7', label: 'Khổng tước', labelKey: 'calendar.color.peacock' as const, hex: '#039BE5' },
  { id: '8', label: 'Than chì', labelKey: 'calendar.color.graphite' as const, hex: '#616161' },
  { id: '9', label: 'Việt quất', labelKey: 'calendar.color.blueberry' as const, hex: '#3F51B5' },
  { id: '10', label: 'Húng quế', labelKey: 'calendar.color.basil' as const, hex: '#0B8043' },
  { id: '11', label: 'Cà chua', labelKey: 'calendar.color.tomato' as const, hex: '#D50000' },
] as const

export const EXTENDED_CALENDAR_COLORS = [
  '#2563EB',
  '#0284C7',
  '#0EA5E9',
  '#0D9488',
  '#059669',
  '#16A34A',
  '#65A30D',
  '#CA8A04',
  '#D97706',
  '#EA580C',
  '#DC2626',
  '#E11D48',
  '#DB2777',
  '#9333EA',
  '#7C3AED',
  '#4F46E5',
  '#475569',
  '#57534E',
]

export interface EventColorOption {
  hex: string
  label?: string
  labelKey?: TranslationKey
}

export const UNIFIED_EVENT_COLORS: readonly EventColorOption[] = (() => {
  const seen = new Set<string>()
  const merged: EventColorOption[] = []

  for (const hex of EXTENDED_CALENDAR_COLORS) {
    const key = hex.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      merged.push({ hex })
    }
  }

  for (const item of GOOGLE_CALENDAR_EVENT_COLORS) {
    const key = item.hex.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      merged.push({ hex: item.hex, label: item.label, labelKey: item.labelKey })
    }
  }

  return merged
})()
