import { translate, type InterfaceLanguage } from '@/modules/i18n/services/translator'
import { isValidEmailFormat, validateEmailWhileTyping } from '@/shared/models/emailValidation'
import type { CreateCategoryInput, CreateEventInput, SubtaskItem } from './calendar.types'

const HEX_COLOR_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const VALID_PRIORITIES: readonly string[] = ['low', 'medium', 'high', 'urgent']
const MAX_TITLE_LENGTH = 150
const MAX_REMINDERS = 10
const MAX_REMINDER_MINUTES = 40320
const MAX_CHECKLIST_ITEMS = 50
const MAX_CHECKLIST_TITLE_LENGTH = 150

const isValidUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const failIf = (condition: boolean, message: string): string | null => (condition ? message : null)

const firstFailure = (...checks: Array<string | null>): string | undefined =>
  checks.find((check): check is string => check !== null)

const collectErrors = (entries: Record<string, string | null | undefined>): Record<string, string> =>
  Object.fromEntries(Object.entries(entries).filter((entry): entry is [string, string] => Boolean(entry[1])))

const toTime = (value?: string | null): number => (value ? Date.parse(value.trim()) : Number.NaN)

const isOptionalIntInRange = (value: number | null | undefined, min: number, max: number): boolean =>
  value === null || value === undefined || (Number.isInteger(value) && value >= min && value <= max)

export const DEFAULT_EVENT_TITLE = 'Không có tiêu đề'

export const getDefaultEventTitle = (language: InterfaceLanguage = 'VI'): string =>
  translate(language, 'calendar.validation.defaultTitle')

export const validateEventTitle = (
  rawTitle: string,
  language: InterfaceLanguage = 'VI',
): string | undefined => {
  const title = rawTitle.trim()
  return firstFailure(
    failIf(!title, translate(language, 'calendar.validation.titleRequired')),
    failIf(
      title.length > MAX_TITLE_LENGTH,
      translate(language, 'calendar.validation.titleMax', { max: MAX_TITLE_LENGTH }),
    ),
  )
}

export const validateChecklistStep = (
  rawTitle: string,
  existing: SubtaskItem[],
  language: InterfaceLanguage = 'VI',
): string | undefined => {
  const title = rawTitle.trim()
  const isDuplicate = existing.some((item) => item.title.trim().toLowerCase() === title.toLowerCase())
  return firstFailure(
    failIf(!title, translate(language, 'calendar.validation.stepRequired')),
    failIf(
      existing.length >= MAX_CHECKLIST_ITEMS,
      translate(language, 'calendar.validation.checklistMax', { max: MAX_CHECKLIST_ITEMS }),
    ),
    failIf(
      title.length > MAX_CHECKLIST_TITLE_LENGTH,
      translate(language, 'calendar.validation.stepMax', { max: MAX_CHECKLIST_TITLE_LENGTH }),
    ),
    failIf(isDuplicate, translate(language, 'calendar.validation.stepDuplicate')),
  )
}

export const validateGuestInput = (
  rawInput: string,
  existingGuests: Array<{ email: string }>,
  currentUserEmail?: string,
  creatorEmail?: string,
  allowUsername = true,
  language: InterfaceLanguage = 'VI',
): string | undefined => {
  const trimmed = rawInput.trim().toLowerCase()
  const usernameRegex = /^[a-zA-Z0-9._-]{3,40}$/
  const isValidFormat = isValidEmailFormat(trimmed) || (allowUsername && usernameRegex.test(trimmed))
  const isSelf = Boolean(currentUserEmail && trimmed === currentUserEmail.trim().toLowerCase())
  const isCreator = Boolean(creatorEmail && trimmed === creatorEmail.trim().toLowerCase())
  const isDuplicate = existingGuests.some((g) => g.email.trim().toLowerCase() === trimmed)

  return firstFailure(
    failIf(
      !trimmed,
      translate(
        language,
        allowUsername ? 'calendar.validation.guestRequired' : 'calendar.validation.shareEmailRequired',
      ),
    ),
    failIf(
      !isValidFormat,
      translate(
        language,
        allowUsername
          ? 'calendar.validation.guestInvalidFormat'
          : 'calendar.validation.emailInvalidFormat',
      ),
    ),
    failIf(isSelf, translate(language, 'calendar.validation.inviteSelf')),
    failIf(isCreator, translate(language, 'calendar.validation.inviteCreator')),
    failIf(isDuplicate, translate(language, 'calendar.validation.guestDuplicate')),
  )
}

export const validateGuestInputWhileTyping = (
  rawInput: string,
  existingGuests: Array<{ email: string }>,
  currentUserEmail?: string,
  creatorEmail?: string,
  language: InterfaceLanguage = 'VI',
): string | null => {
  const trimmed = rawInput.trim()
  if (!trimmed) return null

  const emailError = validateEmailWhileTyping(
    rawInput,
    translate(language, 'calendar.validation.emailTypingFormat'),
    translate(language, 'calendar.validation.emailOrUsernameLabel'),
  )
  if (emailError) return emailError

  const normalized = trimmed.toLowerCase()
  if (currentUserEmail && normalized === currentUserEmail.trim().toLowerCase()) {
    return translate(language, 'calendar.validation.inviteSelf')
  }
  if (creatorEmail && normalized === creatorEmail.trim().toLowerCase()) {
    return translate(language, 'calendar.validation.inviteCreator')
  }
  if (existingGuests.some((g) => g.email.trim().toLowerCase() === normalized)) {
    return translate(language, 'calendar.validation.guestDuplicate')
  }
  return null
}

export const validateCustomRecurrence = (
  config: {
    interval: number
    unit: 'day' | 'week' | 'month' | 'year'
    daysOfWeek: number[]
    endCondition: 'never' | 'until' | 'count'
    untilDate: string
    count: number
    startDate: string
  },
  language: InterfaceLanguage = 'VI',
): string | undefined => {
  const { interval, unit, daysOfWeek, endCondition, untilDate, count, startDate } = config
  const start = toTime(startDate)
  const until = toTime(untilDate)

  return firstFailure(
    failIf(
      !Number.isInteger(interval) || interval < 1 || interval > 99,
      translate(language, 'calendar.validation.recurrenceInterval'),
    ),
    failIf(
      unit === 'week' && daysOfWeek.length === 0,
      translate(language, 'calendar.validation.recurrenceWeekdays'),
    ),
    failIf(
      endCondition === 'count' && (!Number.isInteger(count) || count < 1 || count > 365),
      translate(language, 'calendar.validation.recurrenceCount'),
    ),
    failIf(
      endCondition === 'until' && (!untilDate || Number.isNaN(until)),
      translate(language, 'calendar.validation.recurrenceUntilRequired'),
    ),
    failIf(
      endCondition === 'until' && !Number.isNaN(start) && until < start,
      translate(language, 'calendar.validation.recurrenceUntilBeforeStart'),
    ),
  )
}

export const validateEventForm = (
  input: Partial<CreateEventInput>,
  language: InterfaceLanguage = 'VI',
): Record<string, string> => {
  const start = toTime(input.startDate)
  const end = toTime(input.endDate)
  const deadline = toTime(input.deadline)
  const hasDeadline = Boolean(input.deadline)
  const recurrence = input.recurrence
  const isRecurring = Boolean(recurrence && recurrence.frequency !== 'none')
  const reminders = input.reminders ?? []
  const checklist = input.checklist ?? []
  const description = input.description ?? ''
  const location = input.location ?? ''
  const meetingUrl = input.onlineMeetingUrl?.trim() ?? ''
  const submissionUrl = input.submissionUrl?.trim() ?? ''
  const color = input.color?.trim() ?? ''

  const hasInvalidReminderRange = reminders.some(
    ({ minutesBefore }) => !Number.isInteger(minutesBefore) || minutesBefore < 0 || minutesBefore > MAX_REMINDER_MINUTES,
  )
  const hasDuplicateReminder = reminders.some(
    (reminder, index) =>
      reminders.findIndex(
        (item) => item.method === reminder.method && item.minutesBefore === reminder.minutesBefore,
      ) !== index,
  )

  const recurrenceInvalid =
    isRecurring &&
    recurrence !== undefined &&
    (!isOptionalIntInRange(recurrence.interval, 1, 99) ||
      !isOptionalIntInRange(recurrence.count, 1, 365) ||
      (recurrence.until !== null && recurrence.until !== undefined && !(toTime(recurrence.until) >= start)) ||
      (recurrence.frequency === 'custom' && (recurrence.daysOfWeek?.length ?? 0) === 0))

  return collectErrors({
    title: validateEventTitle(input.title ?? '', language),
    priority: failIf(
      input.priority !== undefined && !VALID_PRIORITIES.includes(input.priority),
      translate(language, 'calendar.validation.priorityInvalid'),
    ),
    startDate: failIf(Number.isNaN(start), translate(language, 'calendar.validation.startDateInvalid')),
    endDate: firstFailure(
      failIf(Number.isNaN(end), translate(language, 'calendar.validation.endDateInvalid')),
      failIf(end < start, translate(language, 'calendar.validation.endBeforeStart')),
    ),
    deadline: firstFailure(
      failIf(hasDeadline && Number.isNaN(deadline), translate(language, 'calendar.validation.deadlineInvalid')),
      failIf(hasDeadline && deadline < start, translate(language, 'calendar.validation.deadlineBeforeStart')),
      failIf(hasDeadline && isRecurring, translate(language, 'calendar.validation.recurringDeadline')),
    ),
    recurrence: failIf(recurrenceInvalid, translate(language, 'calendar.validation.recurrenceRule')),
    reminders: firstFailure(
      failIf(
        reminders.length > MAX_REMINDERS,
        translate(language, 'calendar.validation.remindersMax', { max: MAX_REMINDERS }),
      ),
      failIf(hasInvalidReminderRange, translate(language, 'calendar.validation.reminderRange')),
      failIf(hasDuplicateReminder, translate(language, 'calendar.validation.reminderDuplicate')),
    ),
    checklist: firstFailure(
      failIf(
        checklist.length > MAX_CHECKLIST_ITEMS,
        translate(language, 'calendar.validation.checklistMax', { max: MAX_CHECKLIST_ITEMS }),
      ),
      failIf(
        checklist.some((item) => item.title.trim().length > MAX_CHECKLIST_TITLE_LENGTH),
        translate(language, 'calendar.validation.stepMax', { max: MAX_CHECKLIST_TITLE_LENGTH }),
      ),
    ),
    description: failIf(
      description.length > 2000,
      translate(language, 'calendar.validation.descriptionMax'),
    ),
    location: failIf(location.length > 200, translate(language, 'calendar.validation.locationMax')),
    onlineMeetingUrl: failIf(
      Boolean(meetingUrl) && !isValidUrl(meetingUrl),
      translate(language, 'calendar.validation.meetingUrlInvalid'),
    ),
    submissionUrl: failIf(
      Boolean(submissionUrl) && !isValidUrl(submissionUrl),
      translate(language, 'calendar.validation.submissionUrlInvalid'),
    ),
    color: failIf(
      Boolean(color) && !HEX_COLOR_REGEX.test(color),
      translate(language, 'calendar.validation.hexColorInvalid'),
    ),
  })
}

export const validateCategoryForm = (
  input: Partial<CreateCategoryInput>,
  language: InterfaceLanguage = 'VI',
): Record<string, string> => {
  const errors: Record<string, string> = {}

  const name = input.name?.trim() ?? ''
  if (!name) {
    errors.name = translate(language, 'calendar.validation.categoryNameRequired')
  } else if (name.length > 100) {
    errors.name = translate(language, 'calendar.validation.categoryNameMax')
  }

  if (input.color && input.color.trim() && !HEX_COLOR_REGEX.test(input.color.trim())) {
    errors.color = translate(language, 'calendar.validation.hexColorInvalid')
  }

  if (input.description && input.description.trim().length > 500) {
    errors.description = translate(language, 'calendar.validation.categoryDescMax')
  }

  const settings = input.settings
  if (settings) {
    const { workingHoursStart, workingHoursEnd, defaultDurationMinutes, reminders } = settings
    if (!workingHoursStart || !workingHoursEnd || workingHoursEnd <= workingHoursStart
      || !Number.isInteger(defaultDurationMinutes) || defaultDurationMinutes < 5 || defaultDurationMinutes > 1440) {
      errors.settings = translate(language, 'calendar.validation.categorySettings')
    } else if (reminders.some(({ method, minutesBefore }, index) => !Number.isInteger(minutesBefore)
      || minutesBefore < 0 || minutesBefore > 40320
      || reminders.slice(0, index).some((item) => item.method === method && item.minutesBefore === minutesBefore))) {
      errors.settings = translate(language, 'calendar.validation.categoryReminders')
    }
  }

  return errors
}
