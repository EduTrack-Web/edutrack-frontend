import { findGoogleAccount } from '@/modules/calendar/models/googleAccounts'
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { RefreshCw, Settings } from 'lucide-react'
import { Icon } from '@/shared/components/Icon'
import { ThemeSelect } from '@/shared/components/ThemeSelect'
import type {
  CalendarCategory,
  CalendarEvent,
  VietnameseHolidayItem,
} from '@/modules/calendar/models/calendar.types'
import { nextFullHour, readEventMessage } from '@/modules/calendar/models/eventFromMessage'
import { readOccurrence } from '@/modules/calendar/models/linkedOccurrences'
import { toLocalDateKey } from '@/modules/calendar/models/lunarCalendar'
import { CALENDAR_KEYS } from '@/modules/calendar/models/calendarI18nKeys'
import { isRecurringCalendarEvent } from '@/modules/calendar/models/calendarHelpers'
import {
  formatMinutesToHHMM,
  getTimeZoneOffsetLabel,
  HOUR_HEIGHT,
  SHORT_WEEKDAY_KEYS,
  WEEKDAY_KEYS,
} from '@/modules/calendar/models/calendarViewUtils'
import { useCalendarViewModel, type CalendarViewMode } from '@/modules/calendar/viewmodels/useCalendarViewModel'
import { useCalendarDragAndResize } from '@/modules/calendar/viewmodels/useCalendarDragAndResize'
import { interfaceLocale, type TranslationKey } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { CalendarConfirmDialog } from './components/CalendarConfirmDialog'
import { CalendarCreateButton } from './components/CalendarCreateButton'
import { CalendarDayView } from './components/CalendarDayView'
import { CalendarListView } from './components/CalendarListView'
import { CalendarMonthView } from './components/CalendarMonthView'
import { CalendarOpeningOverlay } from './components/CalendarOpeningOverlay'
import { CalendarSidebar } from './components/CalendarSidebar'
import { CalendarWeekView } from './components/CalendarWeekView'
import { CalendarYearView } from './components/CalendarYearView'
import { RecurringConfirmationDialog } from './components/RecurringConfirmationDialog'

const loadEventModal = () => import('./components/EventModal').then((m) => ({ default: m.EventModal }))
const EventModal = lazy(loadEventModal)
const CategoryModal = lazy(() =>
  import('./components/CategoryModal').then((m) => ({ default: m.CategoryModal })),
)
const CalendarIcsModal = lazy(() =>
  import('./components/CalendarIcsModal').then((m) => ({ default: m.CalendarIcsModal })),
)
const CalendarSettingsModal = lazy(() =>
  import('./components/CalendarSettingsModal').then((m) => ({ default: m.CalendarSettingsModal })),
)
const GoogleCalendarSelectModal = lazy(() =>
  import('./components/GoogleCalendarSelectModal').then((m) => ({
    default: m.GoogleCalendarSelectModal,
  })),
)
const HolidayDetailModal = lazy(() =>
  import('./components/HolidayDetailModal').then((m) => ({ default: m.HolidayDetailModal })),
)
const GoogleSyncConflictModal = lazy(() =>
  import('./components/GoogleSyncConflictModal').then((m) => ({
    default: m.GoogleSyncConflictModal,
  })),
)
const ConfirmDeleteGoogleEventModal = lazy(() =>
  import('./components/ConfirmDeleteGoogleEventModal').then((m) => ({
    default: m.ConfirmDeleteGoogleEventModal,
  })),
)
const ConfirmUnlinkGoogleCalendarModal = lazy(() =>
  import('./components/ConfirmUnlinkGoogleCalendarModal').then((m) => ({
    default: m.ConfirmUnlinkGoogleCalendarModal,
  })),
)
const RecurrenceScopeModal = lazy(() =>
  import('./components/RecurrenceScopeModal').then((m) => ({ default: m.RecurrenceScopeModal })),
)
import '../styles/calendarScrollbar.css'
import {
  buildEventsByDateMap,
  buildTimedSegmentsForDate,
  formatDateKey,
  isFirstOccurrenceInSeries,
  layoutDayTimedSegments,
  unifyMultiDaySegmentWidths,
} from '../utils/calendarLayout'

const VIEW_OPTIONS: ReadonlyArray<{ mode: CalendarViewMode; labelKey: TranslationKey }> = [
  { mode: 'day', labelKey: CALENDAR_KEYS.VIEW_DAY },
  { mode: 'week', labelKey: CALENDAR_KEYS.VIEW_WEEK },
  { mode: 'month', labelKey: CALENDAR_KEYS.VIEW_MONTH },
  { mode: 'year', labelKey: CALENDAR_KEYS.VIEW_YEAR },
  { mode: 'list', labelKey: CALENDAR_KEYS.VIEW_LIST },
]

export function CalendarPage() {
  const vm = useCalendarViewModel()
  const [searchParams, setSearchParams] = useSearchParams()
  const { state: navigationState } = useLocation() as { state: unknown }
  const linkedEventId = searchParams.get('linkedEventId')
  const linkedOccurrence = readOccurrence(searchParams.get('occurrence'))
  const shouldCreateEvent = searchParams.get('create') === '1'
  const openedLinkedEventIdRef = useRef<string | null>(null)
  const openedCreateEventRef = useRef(false)
  const { handleOpenCreateEvent, handleOpenLinkedEvent, isLoading: isCalendarLoading } = vm

  const isOpeningFromLink = shouldCreateEvent || Boolean(linkedEventId)
  const cancelOpening = useCallback(() => {
    openedLinkedEventIdRef.current = null
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.delete('create')
      next.delete('linkedEventId')
      next.delete('occurrence')
      return next
    }, { replace: true })
  }, [setSearchParams])

  useEffect(() => {
    if (isOpeningFromLink) void loadEventModal().catch(() => undefined)
  }, [isOpeningFromLink])

  useEffect(() => () => {
    openedLinkedEventIdRef.current = null
  }, [])

  useEffect(() => {
    if (!shouldCreateEvent) {
      openedCreateEventRef.current = false
      return
    }
    if (isCalendarLoading || openedCreateEventRef.current) return
    const timer = window.setTimeout(() => {
      openedCreateEventRef.current = true
      const message = readEventMessage(navigationState)
      if (message) handleOpenCreateEvent(nextFullHour(new Date()), message)
      else handleOpenCreateEvent()
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        next.delete('create')
        return next
      }, { replace: true })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [shouldCreateEvent, isCalendarLoading, handleOpenCreateEvent, navigationState, setSearchParams])

  useEffect(() => {
    if (!linkedEventId) {
      openedLinkedEventIdRef.current = null
      return
    }
    if (isCalendarLoading || openedLinkedEventIdRef.current === linkedEventId) return
    openedLinkedEventIdRef.current = linkedEventId
    const isWanted = () => openedLinkedEventIdRef.current === linkedEventId
    void handleOpenLinkedEvent(linkedEventId, isWanted, linkedOccurrence).finally(() => {
      if (!isWanted()) return
      setSearchParams((current) => {
        const next = new URLSearchParams(current)
        next.delete('linkedEventId')
        next.delete('occurrence')
        return next
      }, { replace: true })
    })
  }, [linkedEventId, linkedOccurrence, isCalendarLoading, handleOpenLinkedEvent, setSearchParams])
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const allDayLabel = t(CALENDAR_KEYS.ALL_DAY)
  const timeGridRef = useRef<HTMLDivElement>(null)
  const dayGridRef = useRef<HTMLDivElement>(null)
  const listContainerRef = useRef<HTMLDivElement>(null)
  const listAnchorRef = useRef<HTMLDivElement>(null)
  const shouldAutoScrollListRef = useRef(true)
  const [listScrollSignal, setListScrollSignal] = useState(0)
  const isProgrammaticListScrollRef = useRef(false)
  const [hoveredDateCell, setHoveredDateCell] = useState<string | null>(null)

  const [eventToDelete, setEventToDelete] = useState<CalendarEvent | null>(null)
  const [pendingListGoogleDeleteScope, setPendingListGoogleDeleteScope] = useState<
    'local_only' | 'both' | null
  >(null)
  const [isDeletingEvent, setIsDeletingEvent] = useState(false)
  const [pendingToggleTask, setPendingToggleTask] = useState<CalendarEvent | null>(null)
  const [isTogglingTask, setIsTogglingTask] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null)
  const [isDeletingCategory, setIsDeletingCategory] = useState(false)
  const [icsCategory, setIcsCategory] = useState<CalendarCategory | null>(null)

  const drag = useCalendarDragAndResize({
    hourHeight: HOUR_HEIGHT,
    formatMinutesToHHMM,
    onMoveEvent: vm.handleMoveEvent,
  })
  const {
    pendingRecurringAction,
    setPendingRecurringAction,
    handleConfirmRecurringMove,
  } = drag

  useEffect(() => {
    const timers = new WeakMap<HTMLElement, number>()
    const activeElements = new Set<HTMLElement>()

    const handleScrollCapture = (event: Event) => {
      const target = event.target
      if (!(target instanceof HTMLElement) || !target.classList.contains('gcal-scrollbar')) return

      target.dataset.scrolling = 'true'
      activeElements.add(target)

      const existingTimer = timers.get(target)
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer)
      }

      const nextTimer = window.setTimeout(() => {
        delete target.dataset.scrolling
        activeElements.delete(target)
        timers.delete(target)
      }, 850)
      timers.set(target, nextTimer)
    }

    document.addEventListener('scroll', handleScrollCapture, { capture: true, passive: true })
    return () => {
      document.removeEventListener('scroll', handleScrollCapture, { capture: true })
      for (const el of activeElements) {
        const timerId = timers.get(el)
        if (timerId !== undefined) window.clearTimeout(timerId)
        delete el.dataset.scrolling
      }
      activeElements.clear()
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (
        vm.isEventModalOpen ||
        vm.isCategoryModalOpen ||
        eventToDelete ||
        pendingRecurringAction ||
        pendingToggleTask ||
        !vm.undoAction
      ) {
        return
      }
      e.preventDefault()
      void vm.handleUndo()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    eventToDelete,
    pendingRecurringAction,
    pendingToggleTask,
    vm,
  ])

  const handleRequestToggleTask = (event: CalendarEvent) => {
    if (isRecurringCalendarEvent(event)) {
      setPendingToggleTask(event)
      return
    }
    void vm.handleToggleComplete(event.id, event.isCompleted)
  }
  const [isCalendarSettingsOpen, setIsCalendarSettingsOpen] = useState(false)
  const [isReturnToSettingsOnSelectClose, setIsReturnToSettingsOnSelectClose] = useState(false)
  const [selectedHoliday, setSelectedHoliday] = useState<VietnameseHolidayItem | null>(null)
  const currentYear = vm.currentDate.getFullYear()
  const currentMonth = vm.currentDate.getMonth()
  const today = new Date()
  const [selectedCalendarId] = vm.selectedCategoryIds
  const selectedSettings = vm.selectedCategoryIds.length === 1
    ? vm.categories.find((category) => category.id === selectedCalendarId)?.settings
    : undefined

  const weekStartsOn = vm.calendarPreferences.weekStartsOn
  const orderedWeekdayIndexes = Array.from({ length: 7 }, (_, idx) => (idx + weekStartsOn) % 7)
  const weekdays = orderedWeekdayIndexes.map((dayIndex) => t(WEEKDAY_KEYS[dayIndex] ?? WEEKDAY_KEYS[0]))
  const shortWeekdays = orderedWeekdayIndexes.map((dayIndex) =>
    t(SHORT_WEEKDAY_KEYS[dayIndex] ?? SHORT_WEEKDAY_KEYS[0]),
  )
  const timeZoneHeaderLabel = getTimeZoneOffsetLabel(selectedSettings?.timeZone)

  const listAnchorKey = toLocalDateKey(vm.currentDate)
  const todayKey = toLocalDateKey(today)

  useEffect(() => {
    shouldAutoScrollListRef.current = true
  }, [vm.viewMode, listAnchorKey, vm.activeFilterTab, listScrollSignal])

  useEffect(() => {
    if (vm.viewMode === 'week' || vm.viewMode === 'day') {
      const scrollTimer = window.setTimeout(() => {
        const curH = new Date().getHours()
        const targetH = Math.max(0, Math.min(18, curH > 7 ? curH - 1 : 7))
        const targetScroll = targetH * HOUR_HEIGHT
        if (timeGridRef.current) timeGridRef.current.scrollTop = targetScroll
        if (dayGridRef.current) dayGridRef.current.scrollTop = targetScroll
      }, 50)
      return () => window.clearTimeout(scrollTimer)
    }
  }, [vm.viewMode])

  const userCategoryIds = new Set(vm.categories.map((c) => c.id))
  const visibleEvents = vm.events.filter(
    (event) =>
      Boolean(event.googleSource) ||
      !event.calendarId ||
      !userCategoryIds.has(event.calendarId) ||
      vm.selectedCategoryIds.includes(event.calendarId),
  )
  const eventsByDate = buildEventsByDateMap(visibleEvents)

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1)
  const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0)
  const startOffset = (firstDayOfMonth.getDay() - weekStartsOn + 7) % 7
  const daysInCurrentMonth = lastDayOfMonth.getDate()
  const prevMonthLastDay = new Date(currentYear, currentMonth, 0).getDate()
  const totalGridCells = Math.ceil((startOffset + daysInCurrentMonth) / 7) * 7

  const currentDayOfWeek = vm.currentDate.getDay()
  const weekOffset = (currentDayOfWeek - weekStartsOn + 7) % 7
  const weekStart = new Date(
    vm.currentDate.getFullYear(),
    vm.currentDate.getMonth(),
    vm.currentDate.getDate() - weekOffset,
  )
  const weekDays = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + idx)
    const y = d.getFullYear()
    const m = d.getMonth() + 1
    const dayNum = d.getDate()
    const dateKey = `${y}-${m < 10 ? `0${m}` : m}-${dayNum < 10 ? `0${dayNum}` : dayNum}`
    return { date: d, dateKey, dayNum, weekdayLabel: weekdays[idx] }
  })

  const selectedDayKey = `${vm.currentDate.getFullYear()}-${vm.currentDate.getMonth() + 1 < 10 ? `0${vm.currentDate.getMonth() + 1}` : vm.currentDate.getMonth() + 1}-${vm.currentDate.getDate() < 10 ? `0${vm.currentDate.getDate()}` : vm.currentDate.getDate()}`
  const selectedDayEvents = eventsByDate[selectedDayKey] ?? []
  const selectedDayHolidays = vm.activeFilterTab === 'task' ? [] : (vm.holidaysBySolarDate[selectedDayKey] ?? [])
  const selectedDayAllDayEvents = selectedDayEvents.filter((e) => e.isAllDay)
  const selectedDayTimedSegments = (() => {
    const dayDateKeys = new Set<string>([selectedDayKey])
    for (const ev of selectedDayEvents) {
      if (ev.isAllDay) continue
      const startD = new Date(ev.startDate)
      const endD = new Date(ev.endDate)
      const cursor = new Date(startD.getFullYear(), startD.getMonth(), startD.getDate())
      const endDay = new Date(endD.getFullYear(), endD.getMonth(), endD.getDate())
      let guard = 0
      while (cursor <= endDay && guard < 31) {
        dayDateKeys.add(formatDateKey(cursor))
        cursor.setDate(cursor.getDate() + 1)
        guard++
      }
    }
    const rawByDate: Record<string, ReturnType<typeof layoutDayTimedSegments>> = {}
    for (const key of dayDateKeys) {
      const [y, m, d] = key.split('-').map(Number)
      if (y && m && d) {
        rawByDate[key] = layoutDayTimedSegments(
          buildTimedSegmentsForDate(eventsByDate[key] ?? [], new Date(y, m - 1, d)),
        )
      }
    }
    return unifyMultiDaySegmentWidths(rawByDate)[selectedDayKey] ?? []
  })()

  const weekTimedSegmentsByDate = (() => {
    const rawByDate: Record<string, ReturnType<typeof layoutDayTimedSegments>> = {}
    for (const wd of weekDays) {
      rawByDate[wd.dateKey] = layoutDayTimedSegments(
        buildTimedSegmentsForDate(eventsByDate[wd.dateKey] ?? [], wd.date),
      )
    }
    return unifyMultiDaySegmentWidths(rawByDate)
  })()

  const isSelectedDateToday =
    today.getDate() === vm.currentDate.getDate() &&
    today.getMonth() === vm.currentDate.getMonth() &&
    today.getFullYear() === vm.currentDate.getFullYear()

  const currentMinuteRatio = today.getHours() * 60 + today.getMinutes()
  const currentIndicatorTop = (currentMinuteRatio / 60) * HOUR_HEIGHT

  const hasAnyWeekAllDay = weekDays.some(
    (wd) =>
      (eventsByDate[wd.dateKey] ?? []).some((e) => e.isAllDay) ||
      (vm.activeFilterTab !== 'task' && (vm.holidaysBySolarDate[wd.dateKey] ?? []).length > 0),
  )

  const listDateSet = new Set<string>(Object.keys(eventsByDate))
  listDateSet.add(listAnchorKey)
  if (vm.activeFilterTab !== 'task') {
    const yearPrefix = `${currentYear}-`
    for (const dateKey of Object.keys(vm.holidaysBySolarDate)) {
      if (dateKey.startsWith(yearPrefix) && (vm.holidaysBySolarDate[dateKey]?.length ?? 0) > 0) {
        listDateSet.add(dateKey)
      }
    }
  }
  const sortedListDates = Array.from(listDateSet).sort()
  const listScrollTargetKey =
    sortedListDates.find((dateKey) => dateKey >= listAnchorKey) ??
    sortedListDates[sortedListDates.length - 1] ??
    null
  const holidayCacheCount = Object.keys(vm.holidaysBySolarDate).length

  useEffect(() => {
    if (vm.viewMode !== 'list' || vm.isLoading || !shouldAutoScrollListRef.current) return
    const container = listContainerRef.current
    const anchorEl = listAnchorRef.current
    if (!container || !anchorEl) return

    const frameId = window.requestAnimationFrame(() => {
      isProgrammaticListScrollRef.current = true
      container.scrollTop = Math.max(0, anchorEl.offsetTop - 8)
      window.setTimeout(() => {
        isProgrammaticListScrollRef.current = false
      }, 50)
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [vm.viewMode, vm.isLoading, listAnchorKey, listScrollTargetKey, holidayCacheCount, vm.activeFilterTab, listScrollSignal])

  return (
    <div className="w-full lg:flex lg:h-full lg:min-h-0 lg:flex-col">
      <div className="flex flex-col gap-3 sm:gap-4 lg:min-h-0 lg:flex-1 lg:flex-row lg:items-stretch lg:gap-4">
        <CalendarSidebar
          categories={vm.categories}
          currentDate={vm.currentDate}
          googleIntegrations={vm.googleIntegrations}
          googleSyncJobs={vm.googleSyncJobs}
          isGoogleConfigured={vm.isGoogleConfigured}
          isSavingPreferences={vm.isSavingPreferences}
          onDeleteCategory={(catId) => setCategoryToDelete(catId)}
          onOpenCalendarSettings={() => setIsCalendarSettingsOpen(true)}
          onOpenCreateCategory={vm.handleOpenCreateCategory}
          onOpenCreateEvent={() => vm.handleOpenCreateEvent()}
          onOpenEditCategory={vm.handleOpenEditCategory}
          onOpenGoogleConflicts={() => vm.setIsConflictModalOpen(true)}
          onOpenIcsModal={(cat) => setIcsCategory(cat)}
          onOpenSelectGoogleCalendars={(integration) => {
            setIsReturnToSettingsOnSelectClose(false)
            vm.setSelectingCalendarsIntegrationId(integration.id)
          }}
          onOpenUnlinkGoogleModal={(integration) => vm.setUnlinkingIntegration(integration)}
          onQuickChangeColor={vm.handleQuickChangeColor}
          onReconnectGoogleAccount={(integrationId) =>
            vm.handleStartGoogleSyncLink({ mode: 'reconnect', integrationId })
          }
          onRetryGoogleJob={(jobId) => void vm.handleRetryGoogleSyncJob(jobId)}
          onSelectDate={vm.handleSelectDate}
          onShowAllCategories={vm.handleShowAllCategories}
          onShowOnlyCategory={vm.handleShowOnlyCategory}
          onStartGoogleSyncLink={() => vm.handleStartGoogleSyncLink({ mode: 'add' })}
          onSyncGoogleIntegration={(integrationId) =>
            void vm.handleSyncGoogleIntegration(integrationId)
          }
          onToggleCategoryVisibility={vm.handleToggleCategoryVisibility}
          onToggleGoogleCalendarVisibility={(calendarConnectionId, isVisible) =>
            void vm.handleToggleGoogleCalendarVisibility(calendarConnectionId, isVisible)
          }
          onUpdatePreferences={vm.handleUpdateCalendarPreferences}
          preferences={vm.calendarPreferences}
          selectedCategoryIds={vm.selectedCategoryIds}
          syncingGoogleIntegrationId={vm.syncingGoogleIntegrationId}
        />

        <main className="flex min-w-0 flex-1 flex-col rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-xs sm:p-3.5 lg:min-h-0 lg:overflow-hidden lg:p-4 dark:border-white/10 dark:bg-white/5">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 sm:pb-3 dark:border-white/10">
            <div className="flex min-w-max flex-1 items-center gap-1.5 2xl:gap-2.5">
              <button
                className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold whitespace-nowrap text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 2xl:px-3.5 2xl:py-1.5 dark:border-white/10 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                onClick={() => {
                  shouldAutoScrollListRef.current = true
                  setListScrollSignal((n) => n + 1)
                  vm.handleToday()
                }}
                type="button"
              >
                {t(CALENDAR_KEYS.TODAY)}
              </button>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  aria-label={t(CALENDAR_KEYS.PREV_ARIA)}
                  className="grid size-7 place-items-center rounded-full text-slate-500 hover:bg-slate-100 2xl:size-8 dark:text-slate-400 dark:hover:bg-white/10"
                  onClick={vm.handlePrev}
                  type="button"
                >
                  <Icon className="size-4" name="arrowLeft" />
                </button>
                <button
                  aria-label={t(CALENDAR_KEYS.NEXT_ARIA)}
                  className="grid size-7 place-items-center rounded-full text-slate-500 hover:bg-slate-100 2xl:size-8 dark:text-slate-400 dark:hover:bg-white/10"
                  onClick={vm.handleNext}
                  type="button"
                >
                  <Icon className="size-4" name="arrowRight" />
                </button>
              </div>

              <h2 className="min-w-0 truncate text-sm font-bold whitespace-nowrap capitalize text-slate-900 sm:text-base 2xl:text-lg dark:text-white">
                {vm.dateTitleLabel}
              </h2>
            </div>

            <div className="flex w-full flex-wrap items-center justify-between gap-1.5 sm:w-auto sm:justify-end 2xl:gap-2">
              <div className="flex flex-auto items-center gap-1.5 sm:flex-none xl:hidden">
                <ThemeSelect
                  align="left"
                  ariaLabel={t(CALENDAR_KEYS.VIEW_SELECT_ARIA)}
                  className="h-10 flex-auto rounded-xl px-2.5 py-1 sm:flex-none lg:h-8 lg:rounded-lg"
                  onChange={(value) => vm.setViewMode(value as CalendarViewMode)}
                  options={VIEW_OPTIONS.map((opt) => ({
                    value: opt.mode,
                    label: t(opt.labelKey),
                  }))}
                  size="compact"
                  value={vm.viewMode}
                />

                <ThemeSelect
                  align="left"
                  ariaLabel={t(CALENDAR_KEYS.FILTER_SELECT_ARIA)}
                  className="h-10 flex-auto rounded-xl px-2.5 py-1 font-semibold sm:flex-none lg:h-8 lg:rounded-lg"
                  onChange={(value) => vm.setActiveFilterTab(value as 'all' | 'event' | 'task')}
                  options={[
                    { value: 'all', label: t(CALENDAR_KEYS.FILTER_ALL) },
                    { value: 'event', label: t(CALENDAR_KEYS.FILTER_EVENT) },
                    { value: 'task', label: t(CALENDAR_KEYS.FILTER_TASK) },
                  ]}
                  size="compact"
                  value={vm.activeFilterTab}
                />
              </div>

              <div className="hidden items-center gap-1.5 xl:flex 2xl:gap-2">
                <div className="flex rounded-xl bg-slate-100 p-0.5 2xl:p-1 dark:bg-white/10">
                  {VIEW_OPTIONS.map((opt) => (
                    <button
                      className={`shrink-0 rounded-lg px-2 py-1 text-xs font-bold whitespace-nowrap transition-all 2xl:px-2.5 ${vm.viewMode === opt.mode
                        ? 'bg-white text-palette-900 shadow-xs dark:bg-slate-800 dark:text-palette-200'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      key={opt.mode}
                      onClick={() => vm.setViewMode(opt.mode)}
                      type="button"
                    >
                      {t(opt.labelKey)}
                    </button>
                  ))}
                </div>

                <div className="flex rounded-xl bg-slate-100 p-0.5 2xl:p-1 dark:bg-white/10">
                  <button
                    className={`shrink-0 rounded-lg px-2 py-1 text-xs font-semibold whitespace-nowrap transition-all ${vm.activeFilterTab === 'all'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    onClick={() => vm.setActiveFilterTab('all')}
                    type="button"
                  >
                    {t(CALENDAR_KEYS.FILTER_ALL)}
                  </button>
                  <button
                    className={`shrink-0 rounded-lg px-2 py-1 text-xs font-semibold whitespace-nowrap transition-all ${vm.activeFilterTab === 'event'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    onClick={() => vm.setActiveFilterTab('event')}
                    type="button"
                  >
                    {t(CALENDAR_KEYS.FILTER_EVENT)}
                  </button>
                  <button
                    className={`shrink-0 rounded-lg px-2 py-1 text-xs font-semibold whitespace-nowrap transition-all ${vm.activeFilterTab === 'task'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    onClick={() => vm.setActiveFilterTab('task')}
                    type="button"
                  >
                    {t(CALENDAR_KEYS.FILTER_TASK)}
                  </button>
                </div>
              </div>

              <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5 2xl:gap-2">
              {vm.googleConflicts.length > 0 && (
                <button
                  aria-label={t('calendar.google.resolveConflicts')}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 text-xs font-bold whitespace-nowrap text-amber-800 shadow-2xs transition-colors hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-200"
                  onClick={() => vm.setIsConflictModalOpen(true)}
                  type="button"
                >
                  <Icon className="size-3.5 shrink-0" name="warning" />
                  <span className="hidden sm:inline">{t(CALENDAR_KEYS.CONFLICTS_BADGE)}</span>
                  <span>({vm.googleConflicts.length})</span>
                </button>
              )}

              {(() => {
                const connectedIntegrations = vm.googleIntegrations.filter(
                  (acc) => acc.status === 'connected',
                )
                const reconnectAccount = vm.googleIntegrations.find(
                  (acc) => acc.status === 'reconnect_required',
                )
                const primaryOrFirst = connectedIntegrations[0]
                const isSyncingAny =
                  vm.isSyncingAllGoogle || Boolean(vm.syncingGoogleIntegrationId)
                const syncButtonTitle =
                  connectedIntegrations.length > 1
                    ? t(CALENDAR_KEYS.SYNC_ALL_TITLE, { count: connectedIntegrations.length })
                    : primaryOrFirst
                      ? t(CALENDAR_KEYS.SYNC_ONE_TITLE, { email: primaryOrFirst.displayName || primaryOrFirst.googleEmail })
                      : t('calendar.google.syncNow')

                return (
                  <>
                    {primaryOrFirst && (
                      <button
                        aria-label={syncButtonTitle}
                        className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-2 text-xs font-bold whitespace-nowrap text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60 lg:h-8 lg:min-h-8 lg:min-w-8 2xl:px-3 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                        disabled={isSyncingAny}
                        onClick={() => void vm.handleSyncAllGoogleIntegrations()}
                        title={syncButtonTitle}
                        type="button"
                      >
                        <RefreshCw
                          aria-hidden="true"
                          className={`size-3.5 shrink-0 ${isSyncingAny ? 'animate-spin text-palette-700 dark:text-palette-200' : ''}`}
                        />
                        <span className="hidden 2xl:inline">
                          {isSyncingAny ? t(CALENDAR_KEYS.SYNCING_BUTTON) : t(CALENDAR_KEYS.SYNC_BUTTON)}
                        </span>
                      </button>
                    )}

                    {reconnectAccount && (
                      <button
                        aria-label={t('calendar.google.reauthorize')}
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-2.5 text-xs font-bold whitespace-nowrap text-rose-700 shadow-2xs transition-colors hover:bg-rose-100 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-200"
                        disabled={!vm.isGoogleConfigured}
                        onClick={() =>
                          vm.handleStartGoogleSyncLink({
                            mode: 'reconnect',
                            integrationId: reconnectAccount.id,
                          })
                        }
                        type="button"
                      >
                        <span>{t(CALENDAR_KEYS.RECONNECT_BUTTON)}</span>
                      </button>
                    )}
                  </>
                )
              })()}

              <button
                aria-label={t('calendar.settings.openAria')}
                className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-2 text-xs font-bold whitespace-nowrap text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 lg:h-8 lg:min-h-8 lg:min-w-8 2xl:px-3 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                onClick={() => setIsCalendarSettingsOpen(true)}
                title={t('calendar.settings.openAria')}
                type="button"
              >
                <Settings aria-hidden="true" className="size-4 shrink-0" />
                <span className="hidden 2xl:inline">{t('calendar.settings.button')}</span>
              </button>
              </div>

            </div>
          </div>

          {vm.isLoading ? (
            <div className="flex flex-1 flex-col items-center justify-center py-20 text-center">
              <Icon className="size-8 animate-spin text-blue-600" name="clock" />
              <p className="mt-3 text-xs font-semibold text-slate-400">{t(CALENDAR_KEYS.LOADING)}</p>
            </div>
          ) : vm.viewMode === 'day' ? (
            <CalendarDayView
              allDayLabel={allDayLabel}
              currentIndicatorTop={currentIndicatorTop}
              dayGridRef={dayGridRef}
              drag={drag}
              isSelectedDateToday={isSelectedDateToday}
              locale={locale}
              onRequestToggleTask={handleRequestToggleTask}
              onSelectHoliday={setSelectedHoliday}
              selectedDayAllDayEvents={selectedDayAllDayEvents}
              selectedDayEvents={selectedDayEvents}
              selectedDayHolidays={selectedDayHolidays}
              selectedDayKey={selectedDayKey}
              selectedDayTimedSegments={selectedDayTimedSegments}
              t={t}
              vm={vm}
            />
          ) : vm.viewMode === 'week' ? (
            <CalendarWeekView
              allDayLabel={allDayLabel}
              currentIndicatorTop={currentIndicatorTop}
              eventsByDate={eventsByDate}
              hasAnyWeekAllDay={hasAnyWeekAllDay}
              drag={drag}
              onRequestToggleTask={handleRequestToggleTask}
              onSelectHoliday={setSelectedHoliday}
              shortWeekdays={shortWeekdays}
              timeGridRef={timeGridRef}
              timeZoneHeaderLabel={timeZoneHeaderLabel}
              today={today}
              vm={vm}
              weekDays={weekDays}
              weekTimedSegmentsByDate={weekTimedSegmentsByDate}
            />
          ) : vm.viewMode === 'month' ? (
            <CalendarMonthView
              allDayLabel={allDayLabel}
              currentMonth={currentMonth}
              currentYear={currentYear}
              daysInCurrentMonth={daysInCurrentMonth}
              drag={drag}
              eventsByDate={eventsByDate}
              hoveredDateCell={hoveredDateCell}
              onRequestToggleTask={handleRequestToggleTask}
              onSelectHoliday={setSelectedHoliday}
              prevMonthLastDay={prevMonthLastDay}
              setHoveredDateCell={setHoveredDateCell}
              shortWeekdays={shortWeekdays}
              startOffset={startOffset}
              t={t}
              today={today}
              totalGridCells={totalGridCells}
              vm={vm}
              weekdays={weekdays}
            />
          ) : vm.viewMode === 'year' ? (
            <CalendarYearView
              currentYear={currentYear}
              locale={locale}
              shortWeekdays={shortWeekdays}
              today={today}
              vm={vm}
              weekStartsOn={weekStartsOn}
            />
          ) : (
            <CalendarListView
              allDayLabel={allDayLabel}
              eventsByDate={eventsByDate}
              isProgrammaticListScrollRef={isProgrammaticListScrollRef}
              listAnchorRef={listAnchorRef}
              listContainerRef={listContainerRef}
              listScrollTargetKey={listScrollTargetKey}
              locale={locale}
              onDuplicateEvent={vm.handleDuplicateEvent}
              onRequestDeleteEvent={setEventToDelete}
              onSelectHoliday={setSelectedHoliday}
              shouldAutoScrollListRef={shouldAutoScrollListRef}
              sortedListDates={sortedListDates}
              t={t}
              todayKey={todayKey}
              vm={vm}
            />
          )}
        </main>
      </div>
      <CalendarCreateButton onClick={() => vm.handleOpenCreateEvent()} />

      {vm.confirmation && <RecurringConfirmationDialog confirmation={vm.confirmation} />}
      {isOpeningFromLink && !vm.isEventModalOpen && (
        <CalendarOpeningOverlay
          label={t(shouldCreateEvent ? 'calendar.page.openingForm' : 'calendar.page.openingEvent')}
          onCancel={cancelOpening}
        />
      )}
      <Suspense
        fallback={
          <CalendarOpeningOverlay
            label={t(vm.editingEvent ? 'calendar.page.openingEvent' : 'calendar.page.openingForm')}
            onCancel={vm.handleCloseEventModal}
          />
        }
      >
        {vm.isEventModalOpen && (
          <EventModal
            categories={vm.categories.filter((category) => !category.settings?.archived || category.id === vm.editingEvent?.calendarId)}
            duplicateSourceEvent={vm.duplicateSourceEvent}
            initialDate={vm.selectedModalDate}
            initialEvent={vm.editingEvent}
            isFirstOccurrence={
              vm.editingEvent
                ? isFirstOccurrenceInSeries(vm.allExpandedEvents, vm.editingEvent, vm.selectedModalDate)
                : true
            }
            isOpen={vm.isEventModalOpen}
            onClose={vm.handleCloseEventModal}
            onDuplicate={vm.handleDuplicateEvent}
            onOpenCreateCategory={vm.handleOpenCreateCategory}
            onRemoved={vm.removeEventFromView}
            onSaved={() => vm.refreshData(true)}
            sourceMessage={vm.sourceMessage}
          />
        )}
      </Suspense>
      <Suspense fallback={null}>

        {vm.isCategoryModalOpen && (
          <CategoryModal
            initialCategory={vm.editingCategory}
            isOpen={vm.isCategoryModalOpen}
            onClose={() => vm.setIsCategoryModalOpen(false)}
            onSaved={() => vm.refreshData(true)}
          />
        )}

        {Boolean(icsCategory) && (
          <CalendarIcsModal
            category={icsCategory}
            isOpen={Boolean(icsCategory)}
            onClose={() => setIcsCategory(null)}
            onImported={() => vm.refreshData(true)}
          />
        )}
      </Suspense>

      <CalendarConfirmDialog
        cancelLabel={t('calendar.common.cancel')}
        confirmLabel={isDeletingCategory ? t('calendar.event.deleting') : t('calendar.page.deleteCategoryConfirm')}
        description={
          <>
            <p>
              {t('calendar.page.deleteCategoryDesc', {
                name:
                  vm.categories.find((c) => c.id === categoryToDelete)?.name ||
                  t('calendar.page.thisCalendarFallback'),
              })}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {t('calendar.page.deleteCategoryNote')}
            </p>
          </>
        }
        iconName="trash"
        isOpen={Boolean(categoryToDelete)}
        isSubmitting={isDeletingCategory}
        onCancel={() => setCategoryToDelete(null)}
        onConfirm={async () => {
          if (!categoryToDelete) return
          setIsDeletingCategory(true)
          await vm.handleDeleteCategory(categoryToDelete)
          setIsDeletingCategory(false)
          setCategoryToDelete(null)
        }}
        title={t('calendar.page.deleteCategoryTitle')}
      />

      <Suspense fallback={null}>
        {eventToDelete && (() => {
        const isEventToDeleteRecurring = isRecurringCalendarEvent(eventToDelete)
        const isGoogleLinked = Boolean(
          eventToDelete.syncOrigin === 'google' ||
          eventToDelete.hasGoogleMappings ||
          eventToDelete.googleSource,
        )

        if (isGoogleLinked && !pendingListGoogleDeleteScope) {
          return (
            <ConfirmDeleteGoogleEventModal
              writeBack={findGoogleAccount(vm.googleIntegrations, eventToDelete.googleSource?.accountEmail)?.syncToGoogleEnabled ?? true}
              isDeleting={isDeletingEvent}
              isOpen={true}
              isReadOnly={Boolean(eventToDelete.isGoogleReadOnly)}
              onClose={() => {
                setPendingListGoogleDeleteScope(null)
                setEventToDelete(null)
              }}
              onConfirm={async (scope) => {
                if (!isEventToDeleteRecurring) {
                  setIsDeletingEvent(true)
                  await vm.handleDeleteEvent(
                    eventToDelete.id,
                    undefined,
                    eventToDelete.startDate,
                    scope,
                  )
                  setIsDeletingEvent(false)
                  setPendingListGoogleDeleteScope(null)
                  setEventToDelete(null)
                  return
                }
                setPendingListGoogleDeleteScope(scope)
              }}
              title={eventToDelete.title}
            />
          )
        }

        if (isEventToDeleteRecurring) {
          return (
            <RecurrenceScopeModal
              action="delete"
              entryType={eventToDelete.entryType}
              isFirstOccurrence={isFirstOccurrenceInSeries(vm.allExpandedEvents, eventToDelete)}
              isOpen={true}
              isSubmitting={isDeletingEvent}
              onCancel={() => {
                setPendingListGoogleDeleteScope(null)
                setEventToDelete(null)
              }}
              onConfirm={async (mode) => {
                setIsDeletingEvent(true)
                await vm.handleDeleteEvent(
                  eventToDelete.id,
                  mode,
                  eventToDelete.startDate,
                  pendingListGoogleDeleteScope ?? undefined,
                )
                setIsDeletingEvent(false)
                setPendingListGoogleDeleteScope(null)
                setEventToDelete(null)
              }}
              targetDate={new Date(eventToDelete.startDate)}
              title={eventToDelete.title}
            />
          )
        }
        return (
          <CalendarConfirmDialog
            cancelLabel={t('calendar.common.cancel')}
            confirmLabel={isDeletingEvent ? t('calendar.event.deleting') : t('calendar.event.confirmDelete')}
            description={t('calendar.page.deleteEventDesc', { title: eventToDelete.title })}
            iconName="trash"
            isOpen={true}
            isSubmitting={isDeletingEvent}
            onCancel={() => setEventToDelete(null)}
            onConfirm={async () => {
              if (!eventToDelete) return
              setIsDeletingEvent(true)
              await vm.handleDeleteEvent(eventToDelete.id, undefined, eventToDelete.startDate)
              setIsDeletingEvent(false)
              setEventToDelete(null)
            }}
            title={t(
              eventToDelete.entryType === 'task'
                ? 'calendar.page.deleteTaskTitle'
                : 'calendar.page.deleteEventTitle',
            )}
          />
        )
      })()}

      {pendingRecurringAction && (
        <RecurrenceScopeModal
          action="update"
          entryType={pendingRecurringAction.event.entryType}
          isFirstOccurrence={isFirstOccurrenceInSeries(vm.allExpandedEvents, pendingRecurringAction.event)}
          isOpen={true}
          onCancel={() => setPendingRecurringAction(null)}
          onConfirm={(mode) => void handleConfirmRecurringMove(mode)}
          targetDate={new Date(pendingRecurringAction.targetDate)}
          title={pendingRecurringAction.event.title}
        />
      )}

      {pendingToggleTask && (
        <RecurrenceScopeModal
          action={pendingToggleTask.isCompleted ? 'reopen' : 'complete'}
          entryType={pendingToggleTask.entryType}
          isFirstOccurrence={isFirstOccurrenceInSeries(vm.allExpandedEvents, pendingToggleTask)}
          isOpen={true}
          isSubmitting={isTogglingTask}
          onCancel={() => setPendingToggleTask(null)}
          onConfirm={async (mode) => {
            setIsTogglingTask(true)
            await vm.handleToggleComplete(
              pendingToggleTask.id,
              pendingToggleTask.isCompleted,
              mode,
              pendingToggleTask.startDate,
            )
            setIsTogglingTask(false)
            setPendingToggleTask(null)
          }}
          targetDate={new Date(pendingToggleTask.startDate)}
          title={pendingToggleTask.title}
        />
      )}
      {isCalendarSettingsOpen && (
        <CalendarSettingsModal
          googleIntegrations={vm.googleIntegrations}
          isGoogleConfigured={vm.isGoogleConfigured}
          isOpen={isCalendarSettingsOpen}
          isSaving={vm.isSavingPreferences}
          pendingGoogleSettingsUpdate={vm.pendingGoogleSettingsUpdate}
          onClose={() => setIsCalendarSettingsOpen(false)}
          onOpenSelectGoogleCalendars={(integration) => {
            setIsReturnToSettingsOnSelectClose(true)
            vm.setSelectingCalendarsIntegrationId(integration.id)
          }}
          onSetPrimaryGoogleAccount={vm.handleSetPrimaryGoogleAccount}
          onStartAddGoogleAccount={() => vm.handleStartGoogleSyncLink({ mode: 'add' })}
          onToggleSyncFromGoogle={vm.handleToggleSyncFromGoogle}
          onToggleSyncToGoogle={vm.handleToggleSyncToGoogle}
          onUpdatePreferences={vm.handleUpdateCalendarPreferences}
          preferences={vm.calendarPreferences}
        />
      )}

      {Boolean(vm.selectingCalendarsIntegration) && (
        <GoogleCalendarSelectModal
          integration={vm.selectingCalendarsIntegration}
          isOpen={Boolean(vm.selectingCalendarsIntegration)}
          isRefreshing={vm.isRefreshingGoogleCalendars}
          isSaving={vm.isSavingGoogleCalendarSelection}
          onBack={
            isReturnToSettingsOnSelectClose
              ? () => {
                setIsReturnToSettingsOnSelectClose(false)
                vm.setSelectingCalendarsIntegrationId(null)
                setIsCalendarSettingsOpen(true)
              }
              : undefined
          }
          onClose={() => {
            setIsReturnToSettingsOnSelectClose(false)
            vm.setSelectingCalendarsIntegrationId(null)
          }}
          onRefreshList={(integrationId) => void vm.handleRefreshGoogleCalendars(integrationId)}
          onSaveSelection={async (integrationId, selectedIds, removedActions) => {
            const saved = await vm.handleSaveGoogleCalendarSelection(
              integrationId,
              selectedIds,
              removedActions,
            )
            if (saved && isReturnToSettingsOnSelectClose) {
              setIsReturnToSettingsOnSelectClose(false)
              setIsCalendarSettingsOpen(true)
            }
          }}
        />
      )}
      </Suspense>

      {vm.undoAction && (
        <div
          aria-live="polite"
          className="calendar-undo-bar fixed bottom-5 left-1/2 z-60 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-slate-700/80 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl dark:border-white/15 dark:bg-slate-800"
          role="status"
        >
          <span className="max-w-[240px] truncate">{vm.undoAction.label}</span>
          <button
            className="rounded-lg bg-blue-500/20 px-2.5 py-1 text-xs font-bold text-blue-300 transition-colors hover:bg-blue-500/30 disabled:opacity-50"
            disabled={vm.isUndoing}
            onClick={() => void vm.handleUndo()}
            type="button"
          >
            {vm.isUndoing ? t('calendar.page.undoing') : t('calendar.page.undo')}
          </button>
          <button
            aria-label={t('calendar.page.closeUndoAria')}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            onClick={vm.dismissUndo}
            type="button"
          >
            <Icon className="size-3.5" name="close" />
          </button>
        </div>
      )}
      <Suspense fallback={null}>
        {Boolean(selectedHoliday) && (
          <HolidayDetailModal
            holiday={selectedHoliday}
            onClose={() => setSelectedHoliday(null)}
            showLunarCalendar={vm.calendarPreferences.showLunarCalendar}
          />
        )}

        {vm.isConflictModalOpen && (
          <GoogleSyncConflictModal
            conflicts={vm.googleConflicts}
            isOpen={vm.isConflictModalOpen}
            onClose={() => vm.setIsConflictModalOpen(false)}
            onResolve={(conflictId, payload) =>
              void vm.handleResolveGoogleConflict(conflictId, payload)
            }
            resolvingConflictId={vm.resolvingConflictId}
          />
        )}

        {Boolean(vm.unlinkingIntegration) && (
          <ConfirmUnlinkGoogleCalendarModal
            googleEmail={
              vm.unlinkingIntegration?.displayName
                ? `${vm.unlinkingIntegration.displayName} · ${vm.unlinkingIntegration.googleEmail}`
                : (vm.unlinkingIntegration?.googleEmail ?? '')
            }
            isOpen={Boolean(vm.unlinkingIntegration)}
            isUnlinking={vm.isUnlinkingGoogle}
            onClose={() => vm.setUnlinkingIntegration(null)}
            onConfirm={() => void vm.handleConfirmUnlinkGoogle()}
          />
        )}
      </Suspense>

    </div>
  )
}
