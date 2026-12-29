import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { clearReturnPath, loginPath } from '@/modules/auth/services/returnPath'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useToast } from '@/shared/viewmodels/useToast'
import type { CalendarEvent, RecurrenceConfig } from '../models/calendar.types'
import { calendarApi } from '../services/calendarApi'
import { buildEventsByDateMap } from '../utils/calendarLayout'
import { expandAllRecurringEvents } from '../utils/recurrenceExpander'

export interface PublicCalendarMeta {
  id: string
  name: string
  color: string
  description: string
  timeZone: string
  ownerName: string
}

interface PublicEventRaw {
  id: string
  title: string
  description: string
  startDate: string
  endDate: string
  isAllDay: boolean
  location: string
  onlineMeetingUrl: string
  color: string
  timeZone?: string
  recurrence?: RecurrenceConfig
  exceptionDates: string[]
  isMaskedBusy: boolean
}

export type PublicCalendarEvent = CalendarEvent & { isMaskedBusy?: boolean }

function toCalendarEventAdapter(item: PublicEventRaw, categoryId: string): PublicCalendarEvent {
  return {
    id: item.id,
    userId: '',
    calendarId: categoryId,
    entryType: 'event',
    title: item.title,
    description: item.description,
    priority: 'medium',
    startDate: item.startDate,
    endDate: item.endDate,
    isAllDay: item.isAllDay,
    location: item.location,
    onlineMeetingUrl: item.onlineMeetingUrl,
    submissionUrl: '',
    color: item.color,
    availability: item.isMaskedBusy ? 'busy' : 'free',
    visibility: item.isMaskedBusy ? 'private' : 'public',
    timeZone: item.timeZone,
    isCompleted: false,
    checklist: [],
    reminders: [],
    recurrence: item.recurrence,
    exceptionDates: item.exceptionDates,
    isMaskedBusy: item.isMaskedBusy,
  }
}

export function usePublicCalendarViewModel() {
  const { publicToken = '' } = useParams<{ publicToken: string }>()
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [category, setCategory] = useState<PublicCalendarMeta | null>(null)
  const [rawEvents, setRawEvents] = useState<PublicEventRaw[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [currentDate, setCurrentDate] = useState(() => new Date())
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isOwnCalendar, setIsOwnCalendar] = useState(false)
  const [isSubscribing, setIsSubscribing] = useState(false)
  const { t } = useTranslation()
  const [isExporting, setIsExporting] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<PublicCalendarEvent | null>(null)

  const fetchPublicData = useCallback(async () => {
    try {
      setIsLoading(true)
      setErrorMsg(null)
      const res = await calendarApi.getPublicCalendar(publicToken)
      if (res.data) {
        setCategory(res.data.category)
        setRawEvents(res.data.events)
        if (user) {
          const catRes = await calendarApi.getCategories().catch(() => null)
          const matched = catRes?.data?.categories?.find((c) => c.id === res.data.category.id)
          setIsOwnCalendar(Boolean(matched && matched.myRole === 'owner'))
          setIsSubscribed(Boolean(matched?.isSubscribed))
        }
      }
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      setErrorMsg(maybeErr.message || t('calendar.public.notFoundDesc'))
      setCategory(null)
    } finally {
      setIsLoading(false)
    }
  }, [publicToken, t, user])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (active) void fetchPublicData()
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [fetchPublicData])

  useEffect(() => {
    if (user) clearReturnPath()
  }, [user])

  const loginHref = loginPath(`/calendar/public/${publicToken}`)

  const handleToggleSubscribe = async () => {
    if (!category) return
    if (!user) {
      navigate(loginHref)
      return
    }
    try {
      setIsSubscribing(true)
      if (isSubscribed) {
        await calendarApi.unsubscribePublicCalendar(category.id)
        setIsSubscribed(false)
        showToast(t('calendar.vm.publicUnsubscribed'), 'info')
      } else {
        await calendarApi.subscribePublicCalendar(publicToken)
        setIsSubscribed(true)
        showToast(t('calendar.vm.publicSubscribed'), 'success')
      }
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      showToast(maybeErr.message || t('calendar.vm.publicSubscribeError'), 'error')
    } finally {
      setIsSubscribing(false)
    }
  }

  const handleExportIcs = async () => {
    try {
      setIsExporting(true)
      await calendarApi.exportPublicCalendarIcs(publicToken)
      showToast(t('calendar.vm.publicExportSuccess'), 'success')
    } catch {
      showToast(t('calendar.vm.publicExportError'), 'error')
    } finally {
      setIsExporting(false)
    }
  }

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const windowStart = new Date(year, month - 1, 1)
  const windowEnd = new Date(year, month + 2, 0, 23, 59, 59)

  const adapted = category ? rawEvents.map((e) => toCalendarEventAdapter(e, category.id)) : []
  const expanded = expandAllRecurringEvents(adapted, windowStart, windowEnd)
  const eventsByDate = buildEventsByDateMap(expanded)

  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startOffset = (firstDay.getDay() + 6) % 7
  const totalCells = Math.ceil((startOffset + lastDay.getDate()) / 7) * 7

  const goPrevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const goNextMonth = () => setCurrentDate(new Date(year, month + 1, 1))
  const goToday = () => setCurrentDate(new Date())

  return {
    user,
    category,
    isLoading,
    errorMsg,
    currentDate,
    year,
    month,
    startOffset,
    totalCells,
    eventsByDate,
    isSubscribed,
    isOwnCalendar,
    isSubscribing,
    isExporting,
    selectedEvent,
    setSelectedEvent,
    handleToggleSubscribe,
    loginHref,
    handleExportIcs,
    goPrevMonth,
    goNextMonth,
    goToday,
  }
}
