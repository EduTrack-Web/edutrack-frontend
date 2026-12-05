import type {
  CalendarEvent,
  ReminderFormItem,
  ReminderMethod,
  ReminderUnit,
} from './calendar.types'

export function minutesToReminderForm(minutes: number): { quantity: number; unit: ReminderUnit } {
  if (minutes >= 10080 && minutes % 10080 === 0) {
    return { quantity: minutes / 10080, unit: 'weeks' }
  }
  if (minutes >= 1440 && minutes % 1440 === 0) {
    return { quantity: minutes / 1440, unit: 'days' }
  }
  if (minutes >= 60 && minutes % 60 === 0) {
    return { quantity: minutes / 60, unit: 'hours' }
  }
  return { quantity: Math.max(1, minutes), unit: 'minutes' }
}

export function minutesToReminderFormItem(
  minutes: number,
  method: ReminderMethod,
  id: string,
): ReminderFormItem {
  return {
    id,
    method,
    ...minutesToReminderForm(minutes),
  }
}

export function reminderFormToMinutes(quantity: number, unit: ReminderUnit): number {
  const qty = Math.max(1, Number(quantity) || 1)
  switch (unit) {
    case 'weeks':
      return qty * 10080
    case 'days':
      return qty * 1440
    case 'hours':
      return qty * 60
    case 'minutes':
    default:
      return qty
  }
}

export function resolveEventBaseId(
  event?: Pick<CalendarEvent, 'id' | '_baseEventId'> | null,
): string {
  if (!event) return ''
  return event._baseEventId || event.id.split('__occ_')[0] || event.id
}

export function isRecurringCalendarEvent(
  event?: Pick<CalendarEvent, 'recurrence' | '_isOccurrence'> | null,
): boolean {
  if (!event) return false
  return Boolean((event.recurrence && event.recurrence.frequency !== 'none') || event._isOccurrence)
}
