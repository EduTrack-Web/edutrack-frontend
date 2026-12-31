import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type {
  CalendarCategory,
  CalendarEvent,
  CreateEventInput,
  EntryType,
  EventAvailability,
  EventGuest,
  EventPriority,
  EventVisibility,
  RecurrenceConfig,
  RecurrenceFrequency,
  ReminderFormItem,
  ReminderItem,
  ReminderMethod,
  ReminderUnit,
  SubtaskItem,
} from '../models/calendar.types'
import {
  buildDuplicateEventDraft,
  isRecurringCalendarEvent,
  minutesToReminderForm,
  reminderFormToMinutes,
  resolveEventBaseId,
} from '../models/calendarHelpers'
import { describeEventMessage } from '../models/eventFromMessage'
import {
  getDefaultEventTitle,
  validateChecklistStep,
  validateCustomRecurrence,
  validateEventForm,
  validateEventTitle,
  validateGuestInput,
  validateGuestInputWhileTyping,
} from '../models/calendarValidation'
import { PRIORITY_CONFIG } from '../models/calendarConstants'
import { calendarApi } from '../services/calendarApi'
import type { CommitLinksOptions } from './useEventLinks'
import { useRecurringConfirmation } from './useRecurringConfirmation'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { readInterfaceLanguage } from '@/modules/i18n/services/languageStorage'
import { translate } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NoteLinkScope } from '@/modules/notes/models/notes.types'

const padZero = (n: number) => (n < 10 ? `0${n}` : `${n}`)

const toDateInput = (date: Date) => [date.getFullYear(), padZero(date.getMonth() + 1), padZero(date.getDate())].join('-')
const toTimeInput = (date: Date) => [padZero(date.getHours()), padZero(date.getMinutes())].join(':')

const buildInitialTimes = (start: Date) => {
  const end = new Date(start.getTime() + 60 * 60_000)
  return {
    startDate: toDateInput(start),
    startTime: toTimeInput(start),
    endDate: toDateInput(end),
    endTime: toTimeInput(end),
    deadlineDate: toDateInput(start),
    deadlineTime: '23:59',
  }
}

const getInitialDateStrings = () => {
  const start = new Date()
  start.setHours(start.getHours() + 1, 0, 0, 0)
  return buildInitialTimes(start)
}

interface UseEventModalViewModelProps {
  isOpen: boolean
  initialEvent?: CalendarEvent | null
  duplicateSourceEvent?: CalendarEvent | null
  duplicateTitlePrefix?: string
  initialDate?: Date | null
  sourceMessage?: string | null
  categories: CalendarCategory[]
  hasPendingLinkedNotesChanges?: boolean
  canScopeLinks?: boolean
  needsLinkScope?: boolean
  onCommitLinkedNotes?: (savedEventId: string, options?: CommitLinksOptions) => Promise<boolean>
  onClose: () => void
  onSaved: () => void | Promise<void>
  onRemoved: (eventId: string) => void
  onOpenCreateCategory?: () => void
}

function toCalendarInstant(value: string, timeZone?: string): string {
  const local = new Date(value)
  if (!timeZone) return Number.isFinite(local.getTime()) ? local.toISOString() : ''
  const target = Date.parse(value + 'Z')
  if (!Number.isFinite(target)) return ''
  const formatter = new Intl.DateTimeFormat('en', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  })
  const candidates = [target - 86400000, target, target + 86400000]
  const asWallTime = (instant: number) => {
    const fields = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, Number(value)]))
    return Date.UTC(fields.year ?? NaN, (fields.month ?? NaN) - 1, fields.day, fields.hour, fields.minute, fields.second)
  }
  const matches = candidates.map((instant) => target - (asWallTime(instant) - instant))
    .filter((instant) => asWallTime(instant) === target)
  return matches.length ? new Date(Math.min(...matches)).toISOString() : ''
}

function formatInstantToWallTime(isoString: string, timeZone: string): { date: string; time: string } | null {
  const d = new Date(isoString)
  if (!Number.isFinite(d.getTime())) return null
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
    const parts = Object.fromEntries(
      formatter.formatToParts(d).map(({ type, value }) => [type, value]),
    )
    return {
      date: `${parts.year}-${parts.month}-${parts.day}`,
      time: `${parts.hour}:${parts.minute}`,
    }
  } catch {
    return null
  }
}

function serializeEventTime(
  date: string, time: string, zone: string, original?: string | null, allDay = false,
): string {
  const wall = original ? formatInstantToWallTime(original, zone) : null
  if (original && wall?.date === date && (allDay || wall.time === time.slice(0, 5))) return original
  return toCalendarInstant(`${date}T${time}`, zone)
}

export function useEventModalViewModel({
  isOpen,
  initialEvent,
  duplicateSourceEvent,
  duplicateTitlePrefix,
  initialDate,
  sourceMessage = null,
  categories,
  hasPendingLinkedNotesChanges = false,
  canScopeLinks = false,
  needsLinkScope = false,
  onCommitLinkedNotes,
  onClose,
  onSaved,
  onRemoved,
}: UseEventModalViewModelProps) {
  const { confirmation, confirmRecurring } = useRecurringConfirmation()
  const { user } = useAuth()
  const { language, t } = useTranslation()
  const defaults = getInitialDateStrings()

  const isOwner = !initialEvent || !initialEvent.userId || (initialEvent.userId === user?.id)
  const creatorEmail = initialEvent?.creatorEmail || initialEvent?.creator?.email || ''
  const initialCategoryObj = initialEvent?.calendarId
    ? categories.find((c) => c.id === initialEvent.calendarId)
    : undefined
  const initialCategoryRole = initialCategoryObj?.myRole ?? (initialCategoryObj?.isShared ? 'viewer' : 'owner')
  const isCategoryEditor = Boolean(
    initialCategoryObj &&
    (initialCategoryRole === 'owner' || initialCategoryRole === 'admin' || initialCategoryRole === 'editor'),
  )
  const currentGuest = initialEvent?.guests?.find(
    (g) => Boolean(user?.email && g.email.toLowerCase() === user.email.toLowerCase()),
  )
  const isGuest = Boolean(!isOwner && currentGuest)
  const isGoogleReadOnly = Boolean(initialEvent?.isGoogleReadOnly)
  const isGoogleLinked = Boolean(
    initialEvent?.syncOrigin === 'google' ||
    initialEvent?.hasGoogleMappings ||
    initialEvent?.googleSource,
  )
  const canModify = (isOwner || isCategoryEditor || Boolean(currentGuest?.canModify)) && !isGoogleReadOnly
  const canInviteOthers =
    (isOwner || isCategoryEditor || canModify || Boolean(currentGuest && currentGuest.canInviteOthers !== false)) &&
    !isGoogleReadOnly
  const canSeeGuestList = isOwner || isCategoryEditor || Boolean(currentGuest && currentGuest.canSeeGuestList !== false)
  const canManageGuests = isOwner || isCategoryEditor

  const TASK_DEFAULT_CATEGORY_NAME = 'Nhiệm vụ & Deadline'
  const taskCategory = categories.find((c) => c.name === TASK_DEFAULT_CATEGORY_NAME)
  const rawEditableCategories = categories.filter(
    (c) => !c.isShared || c.myRole === 'admin' || c.myRole === 'editor' || c.id === initialEvent?.calendarId,
  )
  const nonTaskEditableCategories = rawEditableCategories.filter(
    (c) => c.name !== TASK_DEFAULT_CATEGORY_NAME,
  )
  const editableCategories =
    nonTaskEditableCategories.length > 0 ? nonTaskEditableCategories : rawEditableCategories

  const [guestStatus, setGuestStatus] = useState<'pending' | 'accepted' | 'declined'>('pending')

  const [entryType, setEntryType] = useState<EntryType>('event')
  const [title, setTitle] = useState('')
  const [calendarId, setCalendarId] = useState<string>('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState('')
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false)

  const [availability, setAvailability] = useState<EventAvailability>('busy')
  const [visibility, setVisibility] = useState<EventVisibility>('default')

  const [reminders, setReminders] = useState<ReminderFormItem[]>([
    { id: 'rem-1', method: 'in-app', quantity: 15, unit: 'minutes' },
  ])

  const [recurrenceFreq, setRecurrenceFreq] = useState<RecurrenceFrequency>('none')
  const [isCustomRecurrenceOpen, setIsCustomRecurrenceOpen] = useState(false)
  const [customInterval, setCustomInterval] = useState(1)
  const [customUnit, setCustomUnit] = useState<'day' | 'week' | 'month' | 'year'>('week')
  const [customDaysOfWeek, setCustomDaysOfWeek] = useState<number[]>([1])
  const [customEndCondition, setCustomEndCondition] = useState<'never' | 'until' | 'count'>('never')
  const [customUntilDate, setCustomUntilDate] = useState('')
  const [customCount, setCustomCount] = useState(10)

  const [startDate, setStartDate] = useState(defaults.startDate)
  const [startTime, setStartTime] = useState(defaults.startTime)
  const [endDate, setEndDate] = useState(defaults.endDate)
  const [endTime, setEndTime] = useState(defaults.endTime)
  const [isAllDay, setIsAllDay] = useState(false)
  const [location, setLocation] = useState('')
  const [onlineMeetingUrl, setOnlineMeetingUrl] = useState('')

  const [deadlineDate, setDeadlineDate] = useState(defaults.deadlineDate)
  const [deadlineTime, setDeadlineTime] = useState(defaults.deadlineTime)
  const [hasDeadline, setHasDeadline] = useState(false)
  const [pendingRecurrence, setPendingRecurrence] = useState<RecurrenceFrequency | null>(null)
  const [isCompleted, setIsCompleted] = useState(false)
  const [showPriorityConfirmDialog, setShowPriorityConfirmDialog] = useState(false)
  const [pendingPriority, setPendingPriority] = useState<EventPriority | null>(null)
  const [handlingRequestId, setHandlingRequestId] = useState<string | null>(null)
  const [priority, setPriority] = useState<EventPriority>('medium')
  const [showEditScopeModal, setShowEditScopeModal] = useState(false)
  const [pendingSavePayload, setPendingSavePayload] = useState<CreateEventInput | 'links' | null>(null)
  const [submissionUrl, setSubmissionUrl] = useState('')
  const [checklist, setChecklist] = useState<SubtaskItem[]>([])
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')

  const [timeZone, setTimeZone] = useState('')
  const [guests, setGuests] = useState<EventGuest[]>([])
  const [sendInviteEmails, setSendInviteEmails] = useState(false)
  const [newGuestEmail, setNewGuestEmail] = useState('')
  const [guestEmailError, setGuestEmailError] = useState<string | null>(null)
  const [isResolvingGuest, setIsResolvingGuest] = useState(false)
  const [customRecurrenceError, setCustomRecurrenceError] = useState<string | null>(null)
  const [guestCanModify, setGuestCanModify] = useState(false)
  const [guestCanInviteOthers, setGuestCanInviteOthers] = useState(true)
  const [guestCanSeeGuestList, setGuestCanSeeGuestList] = useState(true)

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false)
  const [guestToRemove, setGuestToRemove] = useState<string | null>(null)
  const [deleteRecurringMode, setDeleteRecurringMode] = useState<'this' | 'following' | 'all'>('this')
  const [generalError, setGeneralError] = useState<string | null>(null)
  const [aiPrompt, setAiPrompt] = useState('')
  const [isParsingAi, setIsParsingAi] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiNotice, setAiNotice] = useState<string | null>(null)
  const [messageToParse, setMessageToParse] = useState<string | null>(null)

  useEffect(() => {
    if (isOpen) return
    const timer = window.setTimeout(() => {
      setAiPrompt('')
      setAiError(null)
      setAiNotice(null)
      setIsParsingAi(false)
    }, 0)
    return () => window.clearTimeout(timer)
  }, [isOpen])

  const selectedCategory = categories.find((c) => c.id === calendarId)
  const formSnapshot = {
    entryType,
    title,
    description,
    location,
    onlineMeetingUrl,
    priority,
    calendarId,
    schedule: [startDate, startTime, endDate, endTime, isAllDay, hasDeadline, deadlineDate, deadlineTime].join('|'),
    recurrence: [recurrenceFreq, customInterval, customUnit, customDaysOfWeek, customEndCondition, customUntilDate, customCount].join('|'),
    reminders: JSON.stringify(reminders),
    checklist: JSON.stringify(checklist),
  }
  const formSnapshotRef = useRef(formSnapshot)
  useEffect(() => { formSnapshotRef.current = formSnapshot })

  const handleParseWithAi = async (messageText?: string) => {
    const trimmed = (messageText ?? aiPrompt).trim()
    if (isParsingAi) return
    if (trimmed.length < 3) {
      setAiError(t('calendar.vm.aiPromptTooShort'))
      return
    }
    const before = formSnapshotRef.current
    const isUntouched = (field: keyof typeof before) => formSnapshotRef.current[field] === before[field]
    try {
      setIsParsingAi(true)
      setAiError(null)
      setAiNotice(messageText ? t('calendar.event.aiReadingMessage') : null)
      const zone = timeZone || selectedCategory?.settings?.timeZone || 'Asia/Ho_Chi_Minh'
      const defaultDurationMinutes = selectedCategory?.settings?.defaultDurationMinutes ?? 60
      const res = await calendarApi.parseNaturalLanguage({
        text: trimmed,
        timeZone: zone,
        defaultDurationMinutes,
        preferredEntryType: entryType,
      })
      const draft = res.data?.draft
      if (!draft) throw new Error(t('calendar.vm.aiParseError'))

      const nextEntryType = isUntouched('entryType') ? draft.entryType : formSnapshotRef.current.entryType
      setEntryType(nextEntryType)
      if (isUntouched('title')) setTitle(draft.title)
      if (isUntouched('description') && (draft.description || !messageText)) setDescription(draft.description)
      if (isUntouched('location')) setLocation(draft.location)
      if (isUntouched('onlineMeetingUrl')) setOnlineMeetingUrl(draft.onlineMeetingUrl)
      if (isUntouched('priority')) setPriority(draft.priority)
      if (draft.calendarId && isUntouched('calendarId') && editableCategories.some((c) => c.id === draft.calendarId)) {
        setCalendarId(draft.calendarId)
      }

      if (isUntouched('schedule')) {
        setIsAllDay(draft.isAllDay)
        const startWall = formatInstantToWallTime(draft.startDate, zone)
        if (startWall) {
          setStartDate(startWall.date)
          setStartTime(startWall.time)
        }
        const endWall = formatInstantToWallTime(draft.endDate, zone)
        if (endWall) {
          setEndDate(endWall.date)
          setEndTime(endWall.time)
        }
        if (nextEntryType === 'task' && draft.deadline) {
          const dlWall = formatInstantToWallTime(draft.deadline, zone)
          if (dlWall) {
            setDeadlineDate(dlWall.date)
            setDeadlineTime(dlWall.time)
            setHasDeadline(true)
          }
        } else {
          setHasDeadline(false)
        }
      }

      const canSetRecurrence = isUntouched('recurrence')
      if (canSetRecurrence) {
        setRecurrenceFreq(draft.recurrence.frequency)
        setCustomInterval(draft.recurrence.interval || 1)
      }
      if (canSetRecurrence && draft.recurrence.frequency === 'custom') {
        setCustomUnit('week')
        setCustomDaysOfWeek(
          draft.recurrence.daysOfWeek?.length ? draft.recurrence.daysOfWeek : [1],
        )
        if (draft.recurrence.count) {
          setCustomEndCondition('count')
          setCustomCount(draft.recurrence.count)
        } else if (draft.recurrence.until) {
          const untilWall = formatInstantToWallTime(draft.recurrence.until, zone)
          setCustomEndCondition('until')
          setCustomUntilDate(untilWall?.date ?? '')
        } else {
          setCustomEndCondition('never')
        }
      }

      if (draft.reminders.length > 0 && isUntouched('reminders')) {
        setReminders(
          draft.reminders.map((r, idx) => {
            const converted = minutesToReminderForm(r.minutesBefore)
            return {
              id: `ai-rem-${Date.now()}-${idx}`,
              method: r.method,
              quantity: converted.quantity,
              unit: converted.unit,
            }
          }),
        )
      }

      if (nextEntryType === 'task' && draft.checklist.length > 0 && isUntouched('checklist')) {
        setChecklist(
          draft.checklist.map((item, idx) => ({
            id: `ai-sub-${Date.now()}-${idx}`,
            title: item.title,
            isCompleted: false,
          })),
        )
      }

      setErrors({})
      setGeneralError(null)
      setAiNotice(messageText ? t('calendar.event.aiFilledFromMessage') : null)
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      setAiNotice(null)
      setAiError(messageText
        ? t('calendar.event.aiMessageFailed')
        : maybeErr.message || t('calendar.vm.aiParseError'))
    } finally {
      setIsParsingAi(false)
    }
  }

  const parseMessage = useEffectEvent((text: string) => {
    setMessageToParse(null)
    void handleParseWithAi(text)
  })
  useEffect(() => {
    if (!messageToParse) return undefined
    const timer = window.setTimeout(() => parseMessage(messageToParse), 0)
    return () => window.clearTimeout(timer)
  }, [messageToParse])

  const isRecurring = isRecurringCalendarEvent(initialEvent)

  const lastInitKeyRef = useRef<string | null>(null)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (!active) return

      if (!isOpen) {
        lastInitKeyRef.current = null
        setErrors({})
        setGeneralError(null)
        setIsColorPickerOpen(false)
        setIsCustomRecurrenceOpen(false)
        setShowDeleteConfirm(false)
        setShowLeaveConfirm(false)
        setGuestToRemove(null)
        setIsDeleting(false)
        setDeleteRecurringMode('this')
        return
      }

      const baseEventId = resolveEventBaseId(initialEvent) || undefined
      const currentInitKey = initialEvent
        ? `edit:${baseEventId}:${initialDate ? initialDate.toISOString() : ''}:${initialEvent.updatedAt || ''}`
        : `new:${initialDate ? initialDate.toISOString() : ''}`

      if (lastInitKeyRef.current === currentInitKey) {
        return
      }
      lastInitKeyRef.current = currentInitKey

      if (initialEvent) {
        const initialCat = categories.find((c) => c.id === initialEvent.calendarId)
        const zone = initialEvent.timeZone || initialCat?.settings?.timeZone || 'Asia/Ho_Chi_Minh'
        const baseStartMs = new Date(initialEvent.startDate).getTime()
        const baseEndMs = new Date(initialEvent.endDate).getTime()
        const durationMs = Math.max(0, baseEndMs - baseStartMs)
        const effectiveStartIso = initialDate ? initialDate.toISOString() : initialEvent.startDate
        const effectiveEndIso = initialDate
          ? new Date(initialDate.getTime() + durationMs).toISOString()
          : initialEvent.endDate
        const start = formatInstantToWallTime(effectiveStartIso, zone)
        const end = formatInstantToWallTime(effectiveEndIso, zone)

        setEntryType(initialEvent.entryType)
        setTitle(initialEvent.title)
        setCalendarId(initialEvent.calendarId ?? '')
        setPriority(initialEvent.priority)
        setDescription(initialEvent.description ?? '')
        setColor(initialEvent.inheritsCalendarColor ? '' : initialEvent.color ?? '')
        setAvailability(initialEvent.availability ?? 'busy')
        setVisibility(initialEvent.visibility ?? 'default')
        setIsAllDay(initialEvent.isAllDay)
        setTimeZone(zone)
        const initialGuests = initialEvent.guests ?? []
        setGuests(initialGuests)
        if (initialGuests.length > 0) {
          setGuestCanModify(initialGuests.some((g) => g.canModify))
          setGuestCanInviteOthers(initialGuests.every((g) => g.canInviteOthers !== false))
          setGuestCanSeeGuestList(initialGuests.every((g) => g.canSeeGuestList !== false))
        } else {
          setGuestCanModify(false)
          setGuestCanInviteOthers(true)
          setGuestCanSeeGuestList(true)
        }
        const foundGuest = initialEvent.guests?.find(
          (g) => Boolean(user?.email && g.email.toLowerCase() === user.email.toLowerCase()),
        )
        setGuestStatus(foundGuest?.status || 'pending')
        setNewGuestEmail('')
        setGuestEmailError(null)

        setStartDate(start?.date ?? '')
        setStartTime(start?.time ?? '')
        setEndDate(end?.date ?? '')
        setEndTime(end?.time ?? '')
        setIsCompleted(Boolean(initialEvent.isCompleted))

        if (initialEvent.deadline) {
          const dl = formatInstantToWallTime(initialEvent.deadline, zone)
          setDeadlineDate(dl?.date ?? '')
          setDeadlineTime(dl?.time ?? '')
          setHasDeadline(true)
        } else {
          setDeadlineDate(end?.date ?? '')
          setDeadlineTime(end?.time ?? '')
          setHasDeadline(initialEvent.entryType === 'task')
        }

        setLocation(initialEvent.location ?? '')
        setOnlineMeetingUrl(initialEvent.onlineMeetingUrl ?? '')
        setSubmissionUrl(initialEvent.submissionUrl ?? '')
        setChecklist(initialEvent.checklist ?? [])

        if (initialEvent.reminders && initialEvent.reminders.length > 0) {
          setReminders(
            initialEvent.reminders.map((r, idx) => {
              const converted = minutesToReminderForm(r.minutesBefore)
              return {
                id: `rem-${idx}-${Date.now()}`,
                method: r.method,
                quantity: converted.quantity,
                unit: converted.unit,
              }
            }),
          )
        } else {
          setReminders([
            {
              id: 'rem-1',
              method: 'in-app',
              quantity: initialEvent.entryType === 'task' ? 1 : 15,
              unit: initialEvent.entryType === 'task' ? 'hours' : 'minutes',
            },
          ])
        }

        if (initialEvent.recurrence) {
          const freq = initialEvent.recurrence.frequency
          const isCustom = freq === 'custom' || initialEvent.recurrence.interval > 1
            || Boolean(initialEvent.recurrence.until || initialEvent.recurrence.count)
          setRecurrenceFreq(isCustom ? 'custom' : freq)
          setCustomUnit(freq === 'daily' ? 'day' : freq === 'monthly' ? 'month' : freq === 'yearly' ? 'year' : 'week')
          setCustomInterval(initialEvent.recurrence.interval || 1)
          if (initialEvent.recurrence.daysOfWeek && initialEvent.recurrence.daysOfWeek.length > 0) {
            setCustomDaysOfWeek(initialEvent.recurrence.daysOfWeek)
          }
          if (initialEvent.recurrence.until) {
            const untilD = new Date(initialEvent.recurrence.until)
            setCustomEndCondition('until')
            setCustomUntilDate(
              `${untilD.getFullYear()}-${padZero(untilD.getMonth() + 1)}-${padZero(untilD.getDate())}`,
            )
          } else if (initialEvent.recurrence.count) {
            setCustomEndCondition('count')
            setCustomCount(initialEvent.recurrence.count)
          } else {
            setCustomEndCondition('never')
          }
        } else {
          setRecurrenceFreq('none')
        }
      } else if (duplicateSourceEvent) {
        const draft = buildDuplicateEventDraft(duplicateSourceEvent, {
          titlePrefix: duplicateTitlePrefix || translate(readInterfaceLanguage(), 'calendar.event.duplicateTitlePrefix'),
        })
        const defaultCalendar =
          categories.find(
            (c) =>
              c.name !== TASK_DEFAULT_CATEGORY_NAME &&
              (!c.isShared || c.myRole === 'admin' || c.myRole === 'editor'),
          ) ??
          categories.find((c) => !c.isShared || c.myRole === 'admin' || c.myRole === 'editor') ??
          categories[0]
        const taskCat = categories.find((c) => c.name === TASK_DEFAULT_CATEGORY_NAME)
        const sourceCat = duplicateSourceEvent.calendarId
          ? categories.find((c) => c.id === duplicateSourceEvent.calendarId)
          : undefined
        const canWriteSourceCat = Boolean(
          sourceCat &&
          sourceCat.name !== TASK_DEFAULT_CATEGORY_NAME &&
          (!sourceCat.isShared || sourceCat.myRole === 'admin' || sourceCat.myRole === 'editor'),
        )

        setEntryType(draft.entryType)
        setTitle(draft.title)
        setCalendarId(
          draft.entryType === 'task'
            ? (taskCat?.id ?? '')
            : (canWriteSourceCat && sourceCat ? sourceCat.id : (defaultCalendar?.id ?? '')),
        )
        setPriority(draft.priority)
        setStartDate(draft.startDate)
        setStartTime(draft.startTime)
        setEndDate(draft.endDate)
        setEndTime(draft.endTime)
        setDeadlineDate(draft.deadlineDate)
        setDeadlineTime(draft.deadlineTime)
        setHasDeadline(draft.hasDeadline)
        setIsCompleted(false)
        setShowPriorityConfirmDialog(false)
        setPendingPriority(null)
        setIsAllDay(draft.isAllDay)
        setLocation(draft.location)
        setOnlineMeetingUrl(draft.onlineMeetingUrl)
        setSubmissionUrl(draft.submissionUrl)
        setDescription(draft.description)
        setColor(draft.color)
        setAvailability(draft.availability)
        setVisibility(draft.visibility)
        setTimeZone(draft.timeZone)
        setGuests([])
        setGuestStatus('pending')
        setNewGuestEmail('')
        setGuestEmailError(null)
        setGuestCanModify(false)
        setGuestCanInviteOthers(true)
        setGuestCanSeeGuestList(true)
        setChecklist(draft.checklist)
        setNewSubtaskTitle('')
        setReminders(draft.reminders)

        if (draft.recurrence.frequency !== 'none') {
          const isCustomRec =
            (draft.recurrence.interval && draft.recurrence.interval > 1) ||
            (draft.recurrence.daysOfWeek && draft.recurrence.daysOfWeek.length > 0) ||
            Boolean(draft.recurrence.until) ||
            Boolean(draft.recurrence.count)
          setRecurrenceFreq(isCustomRec ? 'custom' : draft.recurrence.frequency)
          const draftFreq = draft.recurrence.frequency
          setCustomUnit(
            draftFreq === 'daily'
              ? 'day'
              : draftFreq === 'monthly'
                ? 'month'
                : draftFreq === 'yearly'
                  ? 'year'
                  : 'week',
          )
          setCustomInterval(draft.recurrence.interval || 1)
          setCustomDaysOfWeek(draft.recurrence.daysOfWeek ?? [new Date(draft.startDate).getDay()])
          if (draft.recurrence.until) {
            const untilD = new Date(draft.recurrence.until)
            setCustomEndCondition('until')
            setCustomUntilDate(
              `${untilD.getFullYear()}-${padZero(untilD.getMonth() + 1)}-${padZero(untilD.getDate())}`,
            )
          } else if (draft.recurrence.count) {
            setCustomEndCondition('count')
            setCustomCount(draft.recurrence.count)
          } else {
            setCustomEndCondition('never')
          }
        } else {
          setRecurrenceFreq('none')
        }
      } else {
        const def = getInitialDateStrings()
        if (initialDate) {
          const hasTime = Boolean(sourceMessage) || initialDate.getHours() !== 0 || initialDate.getMinutes() !== 0
          const start = new Date(initialDate)
          start.setHours(hasTime ? initialDate.getHours() : Number(def.startTime.slice(0, 2)), 0, 0, 0)
          Object.assign(def, buildInitialTimes(start))
        }
        const fromMessage = sourceMessage ? describeEventMessage(sourceMessage) : null

        setEntryType('event')
        setTitle(fromMessage?.title ?? '')
        const defaultCalendar =
          categories.find(
            (c) =>
              c.name !== TASK_DEFAULT_CATEGORY_NAME &&
              (!c.isShared || c.myRole === 'admin' || c.myRole === 'editor'),
          ) ??
          categories.find((c) => !c.isShared || c.myRole === 'admin' || c.myRole === 'editor') ??
          categories[0]
        setCalendarId(defaultCalendar?.id ?? '')
        setPriority('medium')
        setStartDate(def.startDate)
        setStartTime(def.startTime)
        if (defaultCalendar?.settings) {
          const end = new Date(new Date(def.startDate + 'T' + def.startTime).getTime() + defaultCalendar.settings.defaultDurationMinutes * 60000)
          setEndDate([end.getFullYear(), padZero(end.getMonth() + 1), padZero(end.getDate())].join('-'))
          setEndTime([padZero(end.getHours()), padZero(end.getMinutes())].join(':'))
        } else {
          setEndDate(def.endDate)
          setEndTime(def.endTime)
        }
        setDeadlineDate(def.deadlineDate)
        setDeadlineTime(def.deadlineTime)
        setHasDeadline(false)
        setIsCompleted(false)
        setShowPriorityConfirmDialog(false)
        setPendingPriority(null)
        setIsAllDay(false)
        setLocation('')
        setOnlineMeetingUrl('')
        setSubmissionUrl('')
        setDescription(fromMessage?.description ?? '')
        setColor('')
        setAvailability('busy')
        setVisibility('default')
        setTimeZone(defaultCalendar?.settings?.timeZone || 'Asia/Ho_Chi_Minh')
        setGuests([])
        setGuestStatus('pending')
        setNewGuestEmail('')
        setGuestEmailError(null)
        setGuestCanModify(false)
        setGuestCanInviteOthers(true)
        setGuestCanSeeGuestList(true)
        setChecklist([])
        setNewSubtaskTitle('')
        setRecurrenceFreq('none')
        setReminders(defaultCalendar?.settings?.reminders.map((reminder, index) => ({
          id: 'calendar-reminder-' + index,
          method: reminder.method,
          ...minutesToReminderForm(reminder.minutesBefore),
        })) ?? [{ id: 'rem-1', method: 'in-app', quantity: 15, unit: 'minutes' }])
        if (fromMessage) {
          setAiPrompt(fromMessage.aiPrompt)
          if (fromMessage.canUseAi) setMessageToParse(fromMessage.aiPrompt)
        }
      }
      setErrors({})
      setGeneralError(null)
      setIsColorPickerOpen(false)
      setIsCustomRecurrenceOpen(false)
      setShowDeleteConfirm(false)
      setShowEditScopeModal(false)
      setPendingSavePayload(null)
      setIsDeleting(false)
      setDeleteRecurringMode('this')
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [isOpen, initialEvent, duplicateSourceEvent, duplicateTitlePrefix, initialDate, sourceMessage, categories, user?.email])

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }

  const handleTabChange = (nextType: EntryType) => {
    if (initialEvent) return
    setEntryType(nextType)
    clearError('entryType')
    if (nextType === 'task') {
      setHasDeadline(false)
      setCalendarId(taskCategory?.id ?? '')
      const config = PRIORITY_CONFIG[priority]
      if (config) {
        setColor(config.color)
        setReminders(
          config.defaultReminders.map((r, idx) => ({
            id: `rem-p-${idx}-${Date.now()}`,
            method: r.method,
            quantity: r.quantity,
            unit: r.unit,
          })),
        )
      }
    } else {
      if ((!calendarId || calendarId === taskCategory?.id) && editableCategories.length > 0) {
        const firstCat = editableCategories[0]
        if (firstCat) {
          setCalendarId(firstCat.id)
          setColor('')
        }
      }
    }
  }

  const handleCalendarSelect = (id: string) => {
    if (entryType === 'task') return
    setCalendarId(id)
    clearError('calendarId')
    if (!id) return
    const newCategory = categories.find((category) => category.id === id)
    const settings = newCategory?.settings
    if (settings?.privacy !== 'public' && visibility === 'public') {
      setVisibility('default')
    }
    if (settings?.timeZone && !initialEvent) {
      setTimeZone(settings.timeZone)
    }
    if (!settings || initialEvent) return
    setReminders(settings.reminders.map((reminder, index) => ({
      id: 'calendar-reminder-' + index,
      method: reminder.method,
      ...minutesToReminderForm(reminder.minutesBefore),
    })))
    if (entryType === 'event') {
      const end = new Date(new Date(startDate + 'T' + startTime).getTime() + settings.defaultDurationMinutes * 60000)
      if (!Number.isFinite(end.getTime())) return
      setEndDate([end.getFullYear(), padZero(end.getMonth() + 1), padZero(end.getDate())].join('-'))
      setEndTime([padZero(end.getHours()), padZero(end.getMinutes())].join(':'))
    }
  }

  const handleTimeZoneChange = (newTz: string) => {
    const oldTz = timeZone || selectedCategory?.settings?.timeZone || 'Asia/Ho_Chi_Minh'
    setTimeZone(newTz)
    if (!newTz || newTz === oldTz) return

    if (startDate && startTime) {
      const startIso = toCalendarInstant(`${startDate}T${startTime}:00`, oldTz)
      if (startIso) {
        const converted = formatInstantToWallTime(startIso, newTz)
        if (converted) {
          setStartDate(converted.date)
          setStartTime(converted.time)
        }
      }
    }

    if (endDate && endTime) {
      const endIso = toCalendarInstant(`${endDate}T${endTime}:00`, oldTz)
      if (endIso) {
        const converted = formatInstantToWallTime(endIso, newTz)
        if (converted) {
          setEndDate(converted.date)
          setEndTime(converted.time)
        }
      }
    }

    if (deadlineDate && deadlineTime) {
      const deadlineIso = toCalendarInstant(`${deadlineDate}T${deadlineTime}:00`, oldTz)
      if (deadlineIso) {
        const converted = formatInstantToWallTime(deadlineIso, newTz)
        if (converted) {
          setDeadlineDate(converted.date)
          setDeadlineTime(converted.time)
        }
      }
    }
  }

  const resolveGuestCandidate = async (rawInput: string): Promise<EventGuest | null> => {
    const error = validateGuestInput(
      rawInput,
      guests,
      user?.email,
      creatorEmail || initialEvent?.creator?.email,
      true,
      language,
    )
    if (error) {
      setGuestEmailError(error)
      return null
    }

    try {
      setIsResolvingGuest(true)
      const res = await calendarApi.resolveGuest(rawInput.trim())
      const resolvedEmail = res.data?.email?.trim().toLowerCase()
      if (!resolvedEmail) {
        setGuestEmailError(t('calendar.vm.userNotFound'))
        return null
      }

      const effectiveCreator = (creatorEmail || initialEvent?.creator?.email || '').trim().toLowerCase()
      if (effectiveCreator && resolvedEmail === effectiveCreator) {
        setGuestEmailError(t('calendar.vm.inviteCreatorBlocked'))
        return null
      }
      if (guests.some((g) => g.email.trim().toLowerCase() === resolvedEmail)) {
        setGuestEmailError(t('calendar.vm.guestAlreadyAdded'))
        return null
      }

      return {
        email: resolvedEmail,
        role: canManageGuests && guestCanModify ? 'editor' : 'viewer',
        canModify: canManageGuests ? guestCanModify : false,
        canInviteOthers: canManageGuests && guestCanModify ? true : guestCanInviteOthers,
        canSeeGuestList: guestCanSeeGuestList,
        status: 'pending',
      }
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      setGuestEmailError(maybeErr.message || t('calendar.vm.userNotFound'))
      return null
    } finally {
      setIsResolvingGuest(false)
    }
  }

  const handleAddGuest = async () => {
    if (isResolvingGuest) return
    const newGuest = await resolveGuestCandidate(newGuestEmail)
    if (!newGuest) return
    setGuests((prev) => [...prev, newGuest])
    setNewGuestEmail('')
    setGuestEmailError(null)
  }

  const handleToggleAllGuestCanModify = (checked: boolean) => {
    setGuestCanModify(checked)
    if (checked) {
      setGuestCanInviteOthers(true)
    }
    setGuests((prev) =>
      prev.map((g) => ({
        ...g,
        canModify: checked,
        canInviteOthers: checked ? true : g.canInviteOthers,
        role: checked ? 'editor' : 'viewer',
      })),
    )
  }

  const handleToggleAllGuestCanInviteOthers = (checked: boolean) => {
    setGuestCanInviteOthers(checked)
    if (!checked) {
      setGuestCanModify(false)
    }
    setGuests((prev) =>
      prev.map((g) => ({
        ...g,
        canInviteOthers: checked,
        canModify: checked ? g.canModify : false,
        role: checked && g.canModify ? 'editor' : 'viewer',
      })),
    )
  }

  const handleToggleAllGuestCanSeeGuestList = (checked: boolean) => {
    setGuestCanSeeGuestList(checked)
    setGuests((prev) =>
      prev.map((g) => ({
        ...g,
        canSeeGuestList: checked,
      })),
    )
  }

  const handleChangeGuestPermissionLevel = (
    email: string,
    level: 'viewer' | 'inviter' | 'editor',
  ) => {
    const cleanTarget = email.trim().toLowerCase()
    setGuests((prev) =>
      prev.map((g) => {
        if (g.email.trim().toLowerCase() !== cleanTarget) return g
        if (level === 'editor') {
          return { ...g, role: 'editor', canModify: true, canInviteOthers: true }
        }
        if (level === 'inviter') {
          return { ...g, role: 'viewer', canModify: false, canInviteOthers: true }
        }
        return { ...g, role: 'viewer', canModify: false, canInviteOthers: false }
      }),
    )
  }

  const handleRemoveGuest = (email: string) => {
    setGuests((prev) => prev.filter((g) => g.email !== email))
  }

  const handleRequestRemoveGuest = (email: string) => {
    setGuestToRemove(email)
  }

  const handleConfirmRemoveGuest = () => {
    if (guestToRemove) {
      handleRemoveGuest(guestToRemove)
      setGuestToRemove(null)
    }
  }

  const handleCancelRemoveGuest = () => {
    setGuestToRemove(null)
  }

  const handleConfirmLeaveEvent = async () => {
    await handleLeaveEvent()
    setShowLeaveConfirm(false)
  }

  const handleRespondInvite = async (status: 'accepted' | 'declined') => {
    if (!initialEvent) return
    if (isRecurring && !await confirmRecurring(status, initialEvent.entryType, initialEvent.title)) return
    try {
      setIsSubmitting(true)
      const realEventId = resolveEventBaseId(initialEvent)
      await calendarApi.respondInvite(realEventId, status)
      setGuestStatus(status)
      setGuests((prev) =>
        prev.map((g) =>
          user?.email && g.email.toLowerCase() === user.email.toLowerCase()
            ? { ...g, status }
            : g,
        ),
      )
      onSaved()
      window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
    } catch (err) {
      setGeneralError(err instanceof Error ? err.message : t('calendar.vm.respondInviteError'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLeaveEvent = async () => {
    if (!initialEvent) return
    try {
      setIsDeleting(true)
      const realEventId = resolveEventBaseId(initialEvent)
      await calendarApi.leaveEvent(realEventId)
      await onSaved()
      onClose()
    } catch (err) {
      setGeneralError(err instanceof Error ? err.message : t('calendar.vm.leaveEventError'))
    } finally {
      setIsDeleting(false)
    }
  }

  const isSelectedCategoryPublic = Boolean(
    entryType === 'event' && selectedCategory?.settings?.privacy === 'public',
  )
  const activeColor =
    color ||
    (entryType === 'task'
      ? PRIORITY_CONFIG[priority]?.color || '#3B82F6'
      : initialEvent?.googleSource?.calendarColor ||
      selectedCategory?.color ||
      (initialEvent?.calendarId === calendarId && initialEvent?.calendar?.color) ||
      '#2563EB')

  const handleSelectPriority = (newPriority: EventPriority) => {
    if (newPriority === priority) return
    if (entryType === 'task') {
      setPendingPriority(newPriority)
      setShowPriorityConfirmDialog(true)
    } else {
      setPriority(newPriority)
    }
  }

  const handleApplyPriorityConfig = () => {
    if (!pendingPriority) return
    setPriority(pendingPriority)
    const config = PRIORITY_CONFIG[pendingPriority]
    if (config) {
      setColor(config.color)
      setReminders(
        config.defaultReminders.map((r, idx) => ({
          id: `rem-p-${idx}-${Date.now()}`,
          method: r.method,
          quantity: r.quantity,
          unit: r.unit,
        })),
      )
    }
    setShowPriorityConfirmDialog(false)
    setPendingPriority(null)
  }

  const handleCancelPriorityChange = () => {
    setShowPriorityConfirmDialog(false)
    setPendingPriority(null)
  }

  const checklistCompletedCount = checklist.filter((i) => i.isCompleted).length
  const checklistTotalCount = checklist.length
  const checklistProgressPercent =
    checklistTotalCount > 0 ? Math.round((checklistCompletedCount / checklistTotalCount) * 100) : 0

  const handleToggleComplete = (): boolean => {
    const titleError = isCompleted ? undefined : validateEventTitle(title, language)
    if (titleError) {
      setErrors((prev) => ({ ...prev, title: titleError }))
      return false
    }
    setIsCompleted((prev) => !prev)
    return true
  }

  const handleAddReminder = () => {
    if (reminders.length >= 10) {
      setErrors((prev) => ({ ...prev, reminders: t('calendar.validation.remindersMaxModal') }))
      return
    }
    const newRem: ReminderFormItem = {
      id: `rem-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      method: 'in-app',
      quantity: 10,
      unit: 'minutes',
    }
    setReminders((prev) => [...prev, newRem])
    clearError('reminders')
  }

  const handleRemoveReminder = (id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id))
    clearError('reminders')
  }

  const handleUpdateReminder = (
    id: string,
    field: 'method' | 'quantity' | 'unit',
    value: ReminderMethod | number | ReminderUnit,
  ) => {
    setReminders((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r
        return { ...r, [field]: value }
      }),
    )
    clearError('reminders')
  }

  const handleAddSubtask = () => {
    const text = newSubtaskTitle.trim()
    const stepError = validateChecklistStep(text, checklist, language)
    if (stepError) {
      setErrors((prev) => ({ ...prev, checklist: stepError }))
      return
    }
    const newItem: SubtaskItem = {
      id: `step-${Date.now()}`,
      title: text,
      isCompleted: false,
    }
    setChecklist((prev) => [...prev, newItem])
    setNewSubtaskTitle('')
    clearError('checklist')
  }

  const handleToggleSubtask = (subtaskId: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === subtaskId ? { ...item, isCompleted: !item.isCompleted } : item)),
    )
  }

  const handleRemoveSubtask = (subtaskId: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== subtaskId))
    clearError('checklist')
  }

  const handleSelectRecurrence = (freq: RecurrenceFrequency) => {
    if (freq !== 'none' && entryType === 'task' && hasDeadline) {
      setPendingRecurrence(freq)
      return
    }
    applyRecurrence(freq)
  }

  const applyRecurrence = (freq: RecurrenceFrequency) => {
    if (freq === 'custom') {
      setIsCustomRecurrenceOpen(true)
    } else {
      setRecurrenceFreq(freq)
      setIsCustomRecurrenceOpen(false)
    }
  }

  const handleConfirmRecurrenceWithoutDeadline = () => {
    if (!pendingRecurrence) return
    setHasDeadline(false)
    applyRecurrence(pendingRecurrence)
    setPendingRecurrence(null)
  }

  const handleCancelRecurrenceChange = () => {
    setPendingRecurrence(null)
  }

  const handleToggleCustomDay = (day: number) => {
    setCustomDaysOfWeek((prev) => {
      if (prev.includes(day)) {
        if (prev.length === 1) return prev
        return prev.filter((d) => d !== day)
      }
      return [...prev, day].sort()
    })
  }

  const handleConfirmCustomRecurrence = () => {
    const err = validateCustomRecurrence(
      {
        interval: customInterval,
        unit: customUnit,
        daysOfWeek: customDaysOfWeek,
        endCondition: customEndCondition,
        untilDate: customUntilDate,
        count: customCount,
        startDate,
      },
      language,
    )
    if (err) {
      setCustomRecurrenceError(err)
      return
    }
    setCustomRecurrenceError(null)
    if (entryType === 'task' && hasDeadline) {
      setPendingRecurrence('custom')
      setIsCustomRecurrenceOpen(false)
      return
    }
    setRecurrenceFreq('custom')
    setIsCustomRecurrenceOpen(false)
  }

  const handleCancelCustomRecurrence = () => {
    setCustomRecurrenceError(null)
    setIsCustomRecurrenceOpen(false)
  }

  const getRecurrenceLabel = (): string => {
    switch (recurrenceFreq) {
      case 'none':
        return t('calendar.event.repeatNone')
      case 'daily':
        return t('calendar.event.repeatDaily')
      case 'weekly':
        return t('calendar.event.repeatWeekly')
      case 'monthly':
        return t('calendar.event.repeatMonthly')
      case 'yearly':
        return t('calendar.event.repeatYearly')
      case 'weekdays':
        return t('calendar.event.repeatWeekdays')
      case 'custom': {
        const unitMap: Record<string, string> = {
          day: t('calendar.event.unitDay'),
          week: t('calendar.event.unitWeek'),
          month: t('calendar.event.unitMonth'),
          year: t('calendar.event.unitYear'),
        }
        const unitStr = unitMap[customUnit] || t('calendar.event.unitWeek')
        if (customUnit === 'week') {
          const dayMap: Record<number, string> = {
            1: t('calendar.weekday.short.mon'),
            2: t('calendar.weekday.short.tue'),
            3: t('calendar.weekday.short.wed'),
            4: t('calendar.weekday.short.thu'),
            5: t('calendar.weekday.short.fri'),
            6: t('calendar.weekday.short.sat'),
            0: t('calendar.weekday.short.sun'),
          }
          const daysStr = customDaysOfWeek.map((d) => dayMap[d]).join(', ')
          return t('calendar.recurrence.customWeekdays', {
            interval: customInterval,
            days: daysStr,
          })
        }
        return t('calendar.recurrence.customEachUnit', {
          interval: customInterval,
          unit: unitStr,
        })
      }
      default:
        return t('calendar.event.repeatNone')
    }
  }

  const buildValidatedSubmission = async (): Promise<{
    payload: CreateEventInput
    recurrencePayload: RecurrenceConfig
    hasEventChanges: boolean
  } | null> => {
    setGeneralError(null)

    const activeTimeZone = timeZone || selectedCategory?.settings?.timeZone || 'Asia/Ho_Chi_Minh'
    const original = initialEvent?.isAllDay === isAllDay ? initialEvent : undefined
    const startIso = serializeEventTime(
      startDate, isAllDay ? '00:00:00' : `${startTime}:00`, activeTimeZone, original?.startDate, isAllDay,
    )
    const endIso = serializeEventTime(
      endDate, isAllDay ? '23:59:59' : `${endTime}:00`, activeTimeZone, original?.endDate, isAllDay,
    )

    let deadlineIso: string | null = null
    if (entryType === 'task' && hasDeadline && deadlineDate && recurrenceFreq === 'none') {
      deadlineIso = serializeEventTime(deadlineDate, isAllDay ? '23:59:59' : `${deadlineTime}:00`,
        activeTimeZone, original?.deadline, isAllDay)
    }

    const convertedReminders: ReminderItem[] = reminders.map((r) => ({
      method: r.method,
      minutesBefore: reminderFormToMinutes(r.quantity, r.unit),
    }))

    let recurrencePayload: RecurrenceConfig = { frequency: 'none', interval: 1 }
    if (recurrenceFreq !== 'none') {
      if (recurrenceFreq === 'custom') {
        recurrencePayload = {
          frequency: { day: 'daily', week: 'custom', month: 'monthly', year: 'yearly' }[customUnit] as RecurrenceFrequency,
          interval: customInterval,
          daysOfWeek: customUnit === 'week' ? customDaysOfWeek : undefined,
          until: customEndCondition === 'until' && customUntilDate
            ? new Date(customUntilDate + 'T23:59:59.999').toISOString()
            : null,
          count: customEndCondition === 'count' ? customCount : null,
        }
      } else if (recurrenceFreq === 'weekdays') {
        recurrencePayload = {
          frequency: 'weekdays',
          interval: 1,
          daysOfWeek: [1, 2, 3, 4, 5],
        }
      } else {
        recurrencePayload = {
          frequency: recurrenceFreq,
          interval: 1,
        }
      }
    }

    const submissionGuests = [...guests]
    if (newGuestEmail.trim()) {
      const newGuest = await resolveGuestCandidate(newGuestEmail)
      if (!newGuest) return null
      submissionGuests.push(newGuest)
      setGuests(submissionGuests)
      setNewGuestEmail('')
      setGuestEmailError(null)
    }

    const currentChecklist = [...checklist]
    if (entryType === 'task' && newSubtaskTitle.trim()) {
      const stepErr = validateChecklistStep(newSubtaskTitle, checklist, language)
      if (stepErr) {
        setErrors((prev) => ({ ...prev, checklist: stepErr }))
        return null
      }
      currentChecklist.push({
        id: `step-${crypto.randomUUID()}`,
        title: newSubtaskTitle.trim(),
        isCompleted: false,
      })
      setChecklist(currentChecklist)
      setNewSubtaskTitle('')
      clearError('checklist')
    }

    const normalizedTitle = title.trim()

    const payload: CreateEventInput = {
      title: normalizedTitle,
      entryType,
      priority,
      startDate: startIso,
      endDate: endIso,
      deadline: deadlineIso,
      isAllDay,
      calendarId: entryType === 'task' ? (taskCategory?.id || calendarId || null) : calendarId || null,
      location: entryType === 'event' ? location : '',
      onlineMeetingUrl: entryType === 'event' ? onlineMeetingUrl : '',
      submissionUrl: entryType === 'task' ? submissionUrl : '',
      description,
      color: color || (entryType === 'task' ? (PRIORITY_CONFIG[priority]?.color || '#3B82F6') : ''),
      availability,
      visibility:
        entryType === 'task' && visibility === 'default'
          ? 'private'
          : !isSelectedCategoryPublic && visibility === 'public'
            ? 'default'
            : visibility,
      timeZone: initialEvent && !initialEvent.timeZone && activeTimeZone === (selectedCategory?.settings?.timeZone || 'Asia/Ho_Chi_Minh')
        ? initialEvent.timeZone
        : activeTimeZone,
      guests: submissionGuests,
      sendInviteEmails,
      checklist: entryType === 'task' ? currentChecklist : [],
      reminders: convertedReminders,
      recurrence: recurrencePayload,
    }

    const validationErrors = validateEventForm(payload, language)
    const missingUntil =
      recurrenceFreq === 'custom' && customEndCondition === 'until' && !recurrencePayload.until
    if (missingUntil) {
      validationErrors.recurrence = t('calendar.validation.recurrenceRule')
    }
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return null
    }

    let hasEventChanges = true
    if (initialEvent) {
      const origStartMs = new Date(initialDate ? initialDate.toISOString() : initialEvent.startDate).getTime()
      const origDurationMs = Math.max(0, new Date(initialEvent.endDate).getTime() - new Date(initialEvent.startDate).getTime())
      const origEndMs = initialDate
        ? origStartMs + origDurationMs
        : new Date(initialEvent.endDate).getTime()
      const origDeadlineMs = initialEvent.deadline ? new Date(initialEvent.deadline).getTime() : null
      const nextDeadlineMs = payload.deadline ? new Date(payload.deadline).getTime() : null

      const origColor = initialEvent.inheritsCalendarColor ? '' : (initialEvent.color ?? '')
      const origRecurrence = initialEvent.recurrence ?? { frequency: 'none', interval: 1 }
      const nextRecurrence = payload.recurrence ?? { frequency: 'none', interval: 1 }

      const isSameGuests =
        JSON.stringify((initialEvent.guests ?? []).map((g) => ({
          email: g.email.trim().toLowerCase(),
          canModify: Boolean(g.canModify),
          canInviteOthers: g.canInviteOthers !== false,
          canSeeGuestList: g.canSeeGuestList !== false,
        }))) ===
        JSON.stringify((payload.guests ?? []).map((g) => ({
          email: g.email.trim().toLowerCase(),
          canModify: Boolean(g.canModify),
          canInviteOthers: g.canInviteOthers !== false,
          canSeeGuestList: g.canSeeGuestList !== false,
        })))

      const isSameReminders =
        JSON.stringify(initialEvent.reminders ?? []) === JSON.stringify(payload.reminders ?? [])
      const isSameChecklist =
        JSON.stringify(initialEvent.checklist ?? []) === JSON.stringify(payload.checklist ?? [])
      const isSameRecurrence =
        origRecurrence.frequency === nextRecurrence.frequency &&
        (origRecurrence.interval ?? 1) === (nextRecurrence.interval ?? 1) &&
        JSON.stringify(origRecurrence.daysOfWeek ?? []) === JSON.stringify(nextRecurrence.daysOfWeek ?? []) &&
        (origRecurrence.until ? new Date(origRecurrence.until).toISOString().slice(0, 10) : null) ===
        (nextRecurrence.until ? new Date(nextRecurrence.until).toISOString().slice(0, 10) : null) &&
        (origRecurrence.count ?? null) === (nextRecurrence.count ?? null)

      hasEventChanges =
        payload.title !== (initialEvent.title || getDefaultEventTitle(language)) ||
        (payload.description ?? '') !== (initialEvent.description ?? '') ||
        payload.priority !== initialEvent.priority ||
        Boolean(payload.isAllDay) !== Boolean(initialEvent.isAllDay) ||
        (payload.calendarId ?? null) !== (initialEvent.calendarId ?? null) ||
        (payload.location ?? '') !== (initialEvent.location ?? '') ||
        (payload.onlineMeetingUrl ?? '') !== (initialEvent.onlineMeetingUrl ?? '') ||
        (payload.submissionUrl ?? '') !== (initialEvent.submissionUrl ?? '') ||
        (payload.color ?? '') !== origColor ||
        payload.availability !== (initialEvent.availability ?? 'busy') ||
        payload.visibility !== (initialEvent.visibility ?? 'default') ||
        (entryType === 'task' && isCompleted !== Boolean(initialEvent.isCompleted)) ||
        Math.abs(new Date(payload.startDate).getTime() - origStartMs) > 59_000 ||
        Math.abs(new Date(payload.endDate).getTime() - origEndMs) > 59_000 ||
        origDeadlineMs !== nextDeadlineMs ||
        !isSameGuests ||
        !isSameReminders ||
        !isSameChecklist ||
        !isSameRecurrence
    }

    return { payload, recurrencePayload, hasEventChanges }
  }

  const resolveSavedEventId = (event: CalendarEvent | undefined, fallbackId = ''): string =>
    resolveEventBaseId(event) || fallbackId

  const handleCancelEditScope = () => {
    setShowEditScopeModal(false)
    setPendingSavePayload(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const submission = await buildValidatedSubmission()
    if (!submission) return

    const { payload, recurrencePayload, hasEventChanges } = submission

    if (initialEvent && !hasEventChanges && !hasPendingLinkedNotesChanges) {
      onClose()
      return
    }

    if (initialEvent && !hasEventChanges && hasPendingLinkedNotesChanges) {
      if (needsLinkScope) {
        setPendingSavePayload('links')
        setShowEditScopeModal(true)
        return
      }
      await saveLinksOnly()
      return
    }

    if (initialEvent && isRecurring) {
      if (recurrencePayload.frequency === 'none') {
        if (!await confirmRecurring('stop', entryType, title)) return
      } else {
        setPendingSavePayload(payload)
        setShowEditScopeModal(true)
        return
      }
    }

    await executeSave(payload)
  }

  const saveLinksOnly = async (scope?: NoteLinkScope) => {
    try {
      setIsSubmitting(true)
      const areLinksSaved = await onCommitLinkedNotes?.(resolveSavedEventId(initialEvent ?? undefined), { scope }) ?? true
      handleCancelEditScope()
      window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
      if (areLinksSaved) onClose()
    } finally {
      setIsSubmitting(false)
    }
  }

  const updateExistingEvent = async (event: CalendarEvent, payload: CreateEventInput, mode?: NoteLinkScope) => {
    const res = await calendarApi.updateEvent(resolveSavedEventId(event), {
      ...payload,
      isCompleted: entryType === 'task' ? isCompleted : false,
      ...(mode ? { mode, targetDate: initialDate?.toISOString() ?? event.startDate } : {}),
    })
    return resolveSavedEventId(res.data?.event, resolveSavedEventId(event))
  }

  const executeSave = async (
    payload: CreateEventInput,
    mode?: NoteLinkScope,
  ) => {
    try {
      setIsSubmitting(true)
      const areLinksCommitted = Boolean(initialEvent && mode && canScopeLinks && onCommitLinkedNotes)
      if (areLinksCommitted && !await onCommitLinkedNotes?.(resolveSavedEventId(initialEvent ?? undefined), { scope: mode, isBeforeSave: true })) {
        handleCancelEditScope()
        return
      }
      let savedEventId = ''
      if (initialEvent) {
        savedEventId = await updateExistingEvent(initialEvent, payload, mode)
      } else {
        const res = await calendarApi.createEvent(payload)
        savedEventId = resolveSavedEventId(res.data?.event)
      }
      const notesOk =
        savedEventId && onCommitLinkedNotes && !areLinksCommitted ? await onCommitLinkedNotes(savedEventId) : true
      setShowEditScopeModal(false)
      setPendingSavePayload(null)
      onSaved()
      window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
      if (notesOk || !initialEvent) {
        onClose()
      }
    } catch (err: unknown) {
      setShowEditScopeModal(false)
      const maybeErr = err as { fieldErrors?: Record<string, string>; message?: string }
      if (maybeErr.fieldErrors) {
        setErrors(maybeErr.fieldErrors)
      } else {
        setGeneralError(maybeErr.message || t('calendar.vm.saveEventError'))
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const saveAndReturnEventId = async (scope?: NoteLinkScope): Promise<string | null> => {
    const submission = await buildValidatedSubmission()
    if (!submission) return null

    const { payload, recurrencePayload, hasEventChanges } = submission
    const mode = isRecurring && recurrencePayload.frequency !== 'none' ? scope : undefined
    const areLinksFirst = Boolean(mode && canScopeLinks && hasPendingLinkedNotesChanges)
    try {
      setIsSubmitting(true)
      if (areLinksFirst && !await onCommitLinkedNotes?.(resolveSavedEventId(initialEvent ?? undefined), { scope: mode, isBeforeSave: true })) return null
      let savedEventId = initialEvent ? resolveSavedEventId(initialEvent, initialEvent.id) : ''
      if (!initialEvent) {
        const res = await calendarApi.createEvent(payload)
        savedEventId = resolveSavedEventId(res.data?.event)
      } else if (hasEventChanges) {
        savedEventId = await updateExistingEvent(initialEvent, payload, mode)
      }
      if (!savedEventId) return null
      if (hasPendingLinkedNotesChanges && onCommitLinkedNotes && !areLinksFirst) {
        const notesOk = await onCommitLinkedNotes(savedEventId)
        if (!notesOk) {
          onSaved()
          window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
          return null
        }
      }
      onSaved()
      window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
      return savedEventId
    } catch (err: unknown) {
      const maybeErr = err as { fieldErrors?: Record<string, string>; message?: string }
      if (maybeErr.fieldErrors) {
        setErrors(maybeErr.fieldErrors)
      } else {
        setGeneralError(maybeErr.message || t('calendar.vm.saveEventError'))
      }
      return null
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleConfirmEditScope = async (mode: NoteLinkScope) => {
    if (!pendingSavePayload) return
    if (pendingSavePayload === 'links') await saveLinksOnly(mode)
    else await executeSave(pendingSavePayload, mode)
  }

  const handleDeleteEvent = async (
    mode?: 'this' | 'following' | 'all',
    googleDeleteScope?: 'local_only' | 'both',
  ) => {
    if (!initialEvent) return
    try {
      setIsDeleting(true)
      setGeneralError(null)

      const realEventId = resolveEventBaseId(initialEvent)
      const targetDate = initialDate?.toISOString() ?? initialEvent.startDate

      const deleteMode = isRecurring ? mode ?? deleteRecurringMode : 'all'
      await calendarApi.deleteEvent(
        realEventId,
        deleteMode,
        isRecurring ? targetDate : undefined,
        googleDeleteScope,
      )

      if (deleteMode === 'all') {
        onRemoved(realEventId)
        void onSaved()
      } else {
        await onSaved()
      }
      onClose()
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      setGeneralError(maybeErr.message || t('calendar.vm.deleteEventRetryError'))
    } finally {
      setIsDeleting(false)
      setShowDeleteConfirm(false)
    }
  }

  const handleRespondJoinRequest = async (requestId: string, decision: 'approved' | 'rejected') => {
    if (!initialEvent) return
    const realId = resolveEventBaseId(initialEvent)
    if (!realId) return
    try {
      setHandlingRequestId(requestId)
      await calendarApi.respondJoinRequest(realId, requestId, decision)
      onSaved()
    } catch (err) {
      setGeneralError(err instanceof Error ? err.message : t('calendar.vm.joinRequestError'))
    } finally {
      setHandlingRequestId(null)
    }
  }

  return {
    entryType,
    taskCategory,
    confirmation,
    handleTabChange,
    title,
    setTitle: (val: string) => { setTitle(val); clearError('title') },
    calendarId,
    handleCalendarSelect,
    priority,
    setPriority,
    handleSelectPriority,
    showPriorityConfirmDialog,
    setShowPriorityConfirmDialog,
    pendingPriority,
    handleApplyPriorityConfig,
    handleCancelPriorityChange,
    hasDeadline,
    setHasDeadline,
    isCompleted,
    setIsCompleted,
    handleToggleComplete,
    checklistCompletedCount,
    checklistTotalCount,
    checklistProgressPercent,
    description,
    setDescription: (val: string) => { setDescription(val); clearError('description') },
    color,
    setColor,
    activeColor,
    timeZone,
    setTimeZone,
    handleTimeZoneChange,
    guests,
    sendInviteEmails,
    setSendInviteEmails,
    newGuestEmail,
    setNewGuestEmail: (val: string) => {
      setNewGuestEmail(val)
      setGuestEmailError(
        validateGuestInputWhileTyping(
          val,
          guests,
          user?.email,
          creatorEmail || initialEvent?.creator?.email,
          language,
        ),
      )
    },
    creatorEmail,
    guestEmailError,
    isResolvingGuest,
    selectedCategorySharedCount: (selectedCategory?.sharedWith ?? selectedCategory?.settings?.sharedWith ?? []).length,
    guestCanModify,
    setGuestCanModify,
    guestCanInviteOthers,
    setGuestCanInviteOthers,
    guestCanSeeGuestList,
    setGuestCanSeeGuestList,
    handleToggleAllGuestCanModify,
    handleToggleAllGuestCanInviteOthers,
    handleToggleAllGuestCanSeeGuestList,
    handleChangeGuestPermissionLevel,
    handleAddGuest,
    handleRemoveGuest,
    inputTimeZone: timeZone,
    isColorPickerOpen,
    setIsColorPickerOpen,
    availability,
    setAvailability,
    visibility,
    setVisibility,
    isSelectedCategoryPublic,
    reminders,
    handleAddReminder,
    handleRemoveReminder,
    handleUpdateReminder,
    recurrenceFreq,
    handleSelectRecurrence,
    pendingRecurrence,
    handleConfirmRecurrenceWithoutDeadline,
    handleCancelRecurrenceChange,
    isCustomRecurrenceOpen,
    setIsCustomRecurrenceOpen,
    customInterval,
    setCustomInterval,
    customUnit,
    setCustomUnit,
    customDaysOfWeek,
    handleToggleCustomDay,
    customEndCondition,
    setCustomEndCondition,
    customUntilDate,
    setCustomUntilDate,
    customCount,
    setCustomCount,
    handleConfirmCustomRecurrence,
    handleCancelCustomRecurrence,
    customRecurrenceError,
    getRecurrenceLabel,
    startDate,
    setStartDate: (val: string) => { setStartDate(val); clearError('startDate') },
    startTime,
    setStartTime: (val: string) => { setStartTime(val); clearError('startDate') },
    endDate,
    setEndDate: (val: string) => { setEndDate(val); clearError('endDate') },
    endTime,
    setEndTime: (val: string) => { setEndTime(val); clearError('endDate') },
    isAllDay,
    setIsAllDay,
    location,
    setLocation: (val: string) => { setLocation(val); clearError('location') },
    onlineMeetingUrl,
    setOnlineMeetingUrl: (val: string) => { setOnlineMeetingUrl(val); clearError('onlineMeetingUrl') },
    deadlineDate,
    setDeadlineDate: (val: string) => { setDeadlineDate(val); clearError('deadline') },
    deadlineTime,
    setDeadlineTime: (val: string) => { setDeadlineTime(val); clearError('deadline') },
    submissionUrl,
    setSubmissionUrl: (val: string) => { setSubmissionUrl(val); clearError('submissionUrl') },
    checklist,
    newSubtaskTitle,
    setNewSubtaskTitle: (val: string) => { setNewSubtaskTitle(val); clearError('checklist') },
    handleAddSubtask,
    handleToggleSubtask,
    handleRemoveSubtask,
    errors,
    isSubmitting,
    isDeleting,
    isRecurring,
    deleteRecurringMode,
    setDeleteRecurringMode,
    showDeleteConfirm,
    setShowDeleteConfirm,
    handleDeleteEvent,
    showEditScopeModal,
    handleConfirmEditScope,
    handleCancelEditScope,
    showLeaveConfirm,
    setShowLeaveConfirm,
    guestToRemove,
    handleRequestRemoveGuest,
    handleConfirmRemoveGuest,
    handleCancelRemoveGuest,
    handleConfirmLeaveEvent,
    generalError,
    aiPrompt,
    setAiPrompt: (val: string) => {
      setAiPrompt(val)
      if (aiError) setAiError(null)
    },
    isParsingAi,
    aiError,
    aiNotice,
    handleParseWithAi,
    handleSubmit,
    saveAndReturnEventId,
    isOwner,
    isGuest,
    isGoogleReadOnly,
    isGoogleLinked,
    currentGuest,
    guestStatus,
    setGuestStatus,
    canModify,
    canInviteOthers,
    canSeeGuestList,
    canManageGuests,
    editableCategories,
    handleRespondInvite,
    handlingRequestId,
    handleRespondJoinRequest,
  }
}
