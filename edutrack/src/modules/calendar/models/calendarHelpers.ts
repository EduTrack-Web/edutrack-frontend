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

export interface DuplicateEventDraft {
  title: string
  entryType: CalendarEvent['entryType']
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  deadlineDate: string
  deadlineTime: string
  hasDeadline: boolean
  isAllDay: boolean
  location: string
  onlineMeetingUrl: string
  submissionUrl: string
  description: string
  priority: NonNullable<CalendarEvent['priority']>
  color: string
  availability: NonNullable<CalendarEvent['availability']>
  visibility: NonNullable<CalendarEvent['visibility']>
  timeZone: string
  checklist: Array<{ id: string; title: string; isCompleted: boolean }>
  reminders: ReminderFormItem[]
  recurrence: NonNullable<CalendarEvent['recurrence']>
}

const pad2 = (n: number): string => (n < 10 ? `0${n}` : `${n}`)
const toYmd = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
const toHm = (d: Date): string => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`

export function buildDuplicateEventDraft(
  source: CalendarEvent,
  options: { titlePrefix: string; now?: Date },
): DuplicateEventDraft {
  const now = options.now ?? new Date()
  const sourceStart = new Date(source.startDate)
  const sourceEnd = new Date(source.endDate)
  const isAllDay = Boolean(source.isAllDay)
  const isPast = sourceStart.getTime() < now.getTime()

  let nextStart: Date
  let nextEnd: Date

  if (isAllDay) {
    const startDay = new Date(sourceStart.getFullYear(), sourceStart.getMonth(), sourceStart.getDate())
    const endDay = new Date(sourceEnd.getFullYear(), sourceEnd.getMonth(), sourceEnd.getDate())
    const durationDays = Math.max(0, Math.round((endDay.getTime() - startDay.getTime()) / 86_400_000))
    if (isPast) {
      nextStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
      nextEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + durationDays, 23, 59, 59, 999)
    } else {
      nextStart = startDay
      nextEnd = endDay
    }
  } else {
    const rawDurationMs = sourceEnd.getTime() - sourceStart.getTime()
    const durationMs = rawDurationMs > 0 ? rawDurationMs : 60 * 60_000
    if (isPast) {
      nextStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes(), 0, 0)
      nextEnd = new Date(nextStart.getTime() + durationMs)
    } else {
      nextStart = sourceStart
      nextEnd = sourceEnd
    }
  }

  let hasDeadline = false
  let deadlineDate = toYmd(nextEnd)
  let deadlineTime = isAllDay ? '23:59' : toHm(nextEnd)
  if (source.deadline) {
    hasDeadline = true
    const sourceDeadline = new Date(source.deadline)
    let nextDeadline = sourceDeadline
    if (isPast || sourceDeadline.getTime() < now.getTime()) {
      if (isAllDay) {
        nextDeadline = new Date(nextEnd.getFullYear(), nextEnd.getMonth(), nextEnd.getDate(), 23, 59, 0, 0)
      } else {
        const deltaMs = nextStart.getTime() - sourceStart.getTime()
        nextDeadline = new Date(sourceDeadline.getTime() + deltaMs)
      }
    }
    deadlineDate = toYmd(nextDeadline)
    deadlineTime = toHm(nextDeadline)
  }

  const rawTitle = `${options.titlePrefix}${source.title}`.trim()
  const title = rawTitle.slice(0, 200)

  const reminders: ReminderFormItem[] =
    source.reminders && source.reminders.length > 0
      ? source.reminders.map((rem, idx) =>
          minutesToReminderFormItem(rem.minutesBefore, rem.method, `dup-rem-${idx}-${now.getTime()}`),
        )
      : []

  const checklist = (source.checklist ?? []).map((item, idx) => ({
    id: `dup-sub-${idx}-${now.getTime()}`,
    title: item.title,
    isCompleted: false,
  }))

  const recurrence: NonNullable<CalendarEvent['recurrence']> =
    source.recurrence && source.recurrence.frequency !== 'none'
      ? {
          frequency: source.recurrence.frequency,
          interval: source.recurrence.interval || 1,
          daysOfWeek: source.recurrence.daysOfWeek ? [...source.recurrence.daysOfWeek] : undefined,
          until: source.recurrence.until ?? null,
          count: source.recurrence.count ?? null,
        }
      : { frequency: 'none', interval: 1 }

  return {
    title,
    entryType: source.entryType,
    startDate: toYmd(nextStart),
    startTime: isAllDay ? '09:00' : toHm(nextStart),
    endDate: toYmd(nextEnd),
    endTime: isAllDay ? '10:00' : toHm(nextEnd),
    deadlineDate,
    deadlineTime,
    hasDeadline,
    isAllDay,
    location: source.location ?? '',
    onlineMeetingUrl: source.onlineMeetingUrl ?? '',
    submissionUrl: source.submissionUrl ?? '',
    description: source.description ?? '',
    priority: source.priority ?? 'medium',
    color: source.color ?? '',
    availability: source.availability ?? 'busy',
    visibility: source.visibility === 'private' ? 'private' : source.visibility === 'public' ? 'public' : 'default',
    timeZone: source.timeZone ?? 'Asia/Ho_Chi_Minh',
    checklist,
    reminders,
    recurrence,
  }
}
