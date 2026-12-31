import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type { CalendarEvent, WeekStartDay } from '@/modules/calendar/models/calendar.types'
import { isRecurringCalendarEvent } from '@/modules/calendar/models/calendarHelpers'
import { calendarApi } from '@/modules/calendar/services/calendarApi'
import { LocalizedDateInput } from '@/shared/components/LocalizedDateInput'
import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import {
  filterShareableEvents,
  groupByCalendar,
  listEventYears,
  listOwnedEvents,
  MAX_SHARED_EVENTS,
  resolvePeriodRange,
  toggleSelectedEvent,
  type CustomPeriod,
  type EventPeriod,
  type EventSortOrder,
} from '@/modules/chat/models/chatEventPicker'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'
import { ThemeSelect } from '@/shared/components/ThemeSelect'
import { useToast } from '@/shared/viewmodels/useToast'

interface ChatShareEventsDialogProps {
  disabled: boolean
  onClose: () => void
  onShareLink: (content: string) => Promise<void>
}

const quickPeriods: ReadonlyArray<{ value: EventPeriod; labelKey:
  | 'chat.eventPicker.today'
  | 'chat.eventPicker.thisWeek'
  | 'chat.eventPicker.thisMonth'
  | 'chat.eventPicker.custom' }> = [
  { value: 'today', labelKey: 'chat.eventPicker.today' },
  { value: 'week', labelKey: 'chat.eventPicker.thisWeek' },
  { value: 'month', labelKey: 'chat.eventPicker.thisMonth' },
  { value: 'custom', labelKey: 'chat.eventPicker.custom' },
]

const toIsoDay = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function ChatShareEventsDialog({ disabled, onClose, onShareLink }: ChatShareEventsDialogProps) {
  const { user } = useAuth()
  const { language, t } = useTranslation()
  const { showToast } = useToast()
  const [now] = useState(() => new Date())
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStartDay>(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [query, setQuery] = useState('')
  const [calendarId, setCalendarId] = useState('')
  const [sortOrder, setSortOrder] = useState<EventSortOrder>('latest')
  const [period, setPeriod] = useState<EventPeriod>('all')
  const [customUnit, setCustomUnit] = useState<CustomPeriod['unit']>('day')
  const [customDate, setCustomDate] = useState(() => toIsoDay(new Date()))
  const [customMonth, setCustomMonth] = useState(() => new Date().getMonth() + 1)
  const [customYear, setCustomYear] = useState(() => new Date().getFullYear())
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set())
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [sendError, setSendError] = useState<string | null>(null)
  const userId = user?.id ?? ''

  useEffect(() => {
    let active = true
    void Promise.all([
      calendarApi.getEvents({ entryType: 'event' }),
      calendarApi.getPreferences().catch(() => null),
    ])
      .then(([eventsResult, preferencesResult]) => {
        if (!active) return
        setEvents(listOwnedEvents(eventsResult.data.events, userId))
        if (preferencesResult) setWeekStartsOn(preferencesResult.data.preferences.weekStartsOn ?? 1)
        setIsLoading(false)
      })
      .catch((error: unknown) => {
        if (!active) return
        showToast(error instanceof ApiError ? error.message : t('chat.integrations.loadListError'), 'error')
        onClose()
      })
    return () => {
      active = false
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  useEffect(() => {
    if (isSending) return undefined
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [isSending, onClose])

  const calendarOptions = useMemo(() => [
    { value: '', label: t('chat.eventPicker.allCalendars') },
    ...groupByCalendar(filterShareableEvents(events, { query: '', calendarId: '', range: null }))
      .map((group) => ({ value: group.id, label: group.name ?? t('chat.eventPicker.noCalendar') })),
  ], [events, t])

  const upcomingCount = useMemo(() => filterShareableEvents(events, {
    query: '',
    calendarId: '',
    range: resolvePeriodRange('upcoming', { unit: 'year', year: now.getFullYear() }, now, weekStartsOn),
  }).length, [events, now, weekStartsOn])

  const groups = useMemo(() => {
    const custom: CustomPeriod = customUnit === 'day'
      ? { unit: 'day', date: customDate }
      : customUnit === 'month'
        ? { unit: 'month', year: customYear, month: customMonth }
        : { unit: 'year', year: customYear }
    return groupByCalendar(filterShareableEvents(events, {
      query,
      calendarId,
      range: resolvePeriodRange(period, custom, now, weekStartsOn),
    }, sortOrder))
  }, [calendarId, customDate, customMonth, customUnit, customYear, events, now, period, query, sortOrder, weekStartsOn])

  const yearOptions = useMemo(
    () => listEventYears(events, now.getFullYear()).map((year) => ({ value: String(year), label: String(year) })),
    [events, now],
  )
  const monthOptions = useMemo(
    () => Array.from({ length: 12 }, (_, index) => ({
      value: String(index + 1),
      label: new Date(2026, index, 1).toLocaleDateString(interfaceLocale(language), { month: 'long' }),
    })),
    [language],
  )

  const isFull = selectedIds.length >= MAX_SHARED_EVENTS

  const toggleGroup = (groupId: string) => {
    setCollapsedIds((current) => {
      const next = new Set(current)
      if (!next.delete(groupId)) next.add(groupId)
      return next
    })
  }

  const sendSelected = async () => {
    if (isSending || disabled || selectedIds.length === 0) return
    const queue = events
      .filter((event) => selectedIds.includes(event.id))
      .sort((first, second) => Date.parse(first.startDate) - Date.parse(second.startDate))
    setIsSending(true)
    setSendError(null)
    let sentCount = 0
    try {
      for (const event of queue) {
        const result = await calendarApi.enableEventShare(event.id, false)
        await onShareLink(`${event.title}\n/calendar/shared/${result.data.shareToken}`)
        sentCount += 1
        setSelectedIds((current) => current.filter((id) => id !== event.id))
      }
      onClose()
    } catch (error) {
      const reason = error instanceof ApiError ? error.message : t('chat.integrations.shareEventError')
      setSendError(sentCount > 0
        ? `${t('chat.eventPicker.partial', { sent: sentCount, total: queue.length })} ${reason}`
        : reason)
    } finally {
      setIsSending(false)
    }
  }

  const chipClass = (active: boolean) => `min-h-8 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
    active
      ? 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 dark:bg-white/8 dark:text-slate-300 dark:hover:bg-white/12'
  }`

  const closeIfIdle = () => {
    if (!isSending) onClose()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-4"
      onMouseDown={closeIfIdle}
      role="presentation"
    >
      <div
        aria-labelledby="share-events-title"
        aria-modal="true"
        className="flex h-[min(44rem,92dvh)] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:p-6 dark:border-[#213352] dark:bg-[#0b1424]"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="flex shrink-0 items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-[#052659] dark:text-white" id="share-events-title">
              {t('chat.integrations.shareEventTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-white/60">
              {t('chat.eventPicker.hint', { max: MAX_SHARED_EVENTS })}
            </p>
          </div>
          <button
            aria-label={t('chat.common.close')}
            className="grid size-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-palette-50 disabled:opacity-45 dark:text-white/65 dark:hover:bg-white/10"
            disabled={isSending}
            onClick={onClose}
            type="button"
          >
            <ChatActionIcon className="size-4" name="close" />
          </button>
        </div>

        <div className="mt-3 shrink-0 space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <ChatActionIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400 dark:text-white/45" name="search" />
              <input
                aria-label={t('chat.integrations.searchEventPlaceholder')}
                className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-palette-900 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:placeholder:text-white/45 dark:focus:border-palette-500"
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('chat.integrations.searchEventPlaceholder')}
                type="search"
                value={query}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <ThemeSelect
                align="left"
                ariaLabel={t('chat.eventPicker.calendarFilter')}
                className="min-h-10 w-full sm:w-40"
                onChange={setCalendarId}
                options={calendarOptions}
                value={calendarId}
              />
              <ThemeSelect
                ariaLabel={t('chat.eventPicker.sort')}
                className="min-h-10 w-full sm:w-44"
                onChange={setSortOrder}
                options={[
                  { value: 'latest', label: t('chat.eventPicker.sortLatest') },
                  { value: 'earliest', label: t('chat.eventPicker.sortEarliest') },
                ]}
                value={sortOrder}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button aria-pressed={period === 'all'} className={chipClass(period === 'all')} onClick={() => setPeriod('all')} type="button">
              {t('chat.integrations.filterAll', { count: events.length })}
            </button>
            <button aria-pressed={period === 'upcoming'} className={chipClass(period === 'upcoming')} onClick={() => setPeriod('upcoming')} type="button">
              {t('chat.integrations.filterUpcoming', { count: upcomingCount })}
            </button>
            {quickPeriods.map((item) => (
              <button
                aria-pressed={period === item.value}
                className={chipClass(period === item.value)}
                key={item.value}
                onClick={() => setPeriod(item.value)}
                type="button"
              >
                {t(item.labelKey)}
              </button>
            ))}
          </div>

          {period === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <ThemeSelect
                align="left"
                ariaLabel={t('chat.eventPicker.unit')}
                className="min-h-10"
                onChange={setCustomUnit}
                options={[
                  { value: 'day', label: t('chat.eventPicker.byDay') },
                  { value: 'month', label: t('chat.eventPicker.byMonth') },
                  { value: 'year', label: t('chat.eventPicker.byYear') },
                ]}
                value={customUnit}
              />
              {customUnit === 'day' && (
                <LocalizedDateInput
                  aria-label={t('chat.eventPicker.day')}
                  className="min-h-10 w-40 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-[#052659] dark:border-[#213352] dark:bg-[#111d33] dark:text-white"
                  onChange={setCustomDate}
                  value={customDate}
                />
              )}
              {customUnit === 'month' && (
                <ThemeSelect
                  align="left"
                  ariaLabel={t('chat.eventPicker.month')}
                  className="min-h-10"
                  onChange={(value) => setCustomMonth(Number(value))}
                  options={monthOptions}
                  value={String(customMonth)}
                />
              )}
              {customUnit !== 'day' && (
                <ThemeSelect
                  align="left"
                  ariaLabel={t('chat.eventPicker.year')}
                  className="min-h-10"
                  onChange={(value) => setCustomYear(Number(value))}
                  options={yearOptions}
                  value={String(customYear)}
                />
              )}
            </div>
          )}
        </div>

        <div className="gcal-scrollbar mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          {isLoading ? (
            <p className="py-6 text-center text-xs font-semibold text-slate-500 dark:text-white/60">{t('chat.common.loading')}</p>
          ) : groups.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-white/60">
              {t(events.length === 0 ? 'chat.integrations.noEvents' : 'chat.integrations.noMatchingEvents')}
            </p>
          ) : groups.map((group) => {
            const isCollapsed = collapsedIds.has(group.id)
            const name = group.name ?? t('chat.eventPicker.noCalendar')
            return (
              <section aria-label={name} key={group.id}>
                <button
                  aria-expanded={!isCollapsed}
                  className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-palette-700 dark:hover:bg-white/8"
                  onClick={() => toggleGroup(group.id)}
                  type="button"
                >
                  <ChatActionIcon className="size-4 shrink-0 text-slate-500 dark:text-white/60" name={isCollapsed ? 'chevronRight' : 'chevronDown'} />
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: group.color }} />
                  <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-[#052659] dark:text-white">{name}</span>
                  <span className="shrink-0 text-xs font-semibold text-slate-500 dark:text-white/60">
                    {t('chat.eventPicker.count', { count: group.items.length })}
                  </span>
                </button>
                {!isCollapsed && (
                  <ul className="mt-1 space-y-1.5">
                    {group.items.map(({ event, startsAt }) => {
                      const isSelected = selectedIds.includes(event.id)
                      const isBlocked = isSending || (isFull && !isSelected)
                      return (
                        <li key={event.id}>
                          <label
                            className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                              isSelected
                                ? 'border-palette-900 bg-palette-50 dark:border-palette-500 dark:bg-palette-900/40'
                                : 'border-slate-200 bg-slate-50 dark:border-[#213352] dark:bg-[#111d33]'
                            } ${isBlocked ? 'cursor-not-allowed opacity-55' : 'cursor-pointer hover:bg-palette-50 dark:hover:bg-[#172642]'}`}
                          >
                            <input
                              checked={isSelected}
                              className="size-4 shrink-0 accent-palette-900 dark:accent-palette-200"
                              disabled={isBlocked}
                              onChange={() => setSelectedIds((current) => toggleSelectedEvent(current, event.id))}
                              type="checkbox"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-extrabold text-[#052659] dark:text-white">{event.title}</span>
                              <span className="mt-0.5 block text-xs text-slate-500 dark:text-white/60">
                                {event.isAllDay
                                  ? `${startsAt.toLocaleDateString(interfaceLocale(language), { dateStyle: 'short' })} · ${t('chat.eventPicker.allDay')}`
                                  : startsAt.toLocaleString(interfaceLocale(language), { dateStyle: 'short', timeStyle: 'short' })}
                                {isRecurringCalendarEvent(event) && ` · ${t('chat.eventPicker.recurring')}`}
                              </span>
                            </span>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            )
          })}
        </div>

        <div className="mt-3 shrink-0 border-t border-slate-200 pt-3 dark:border-[#192740]">
          {sendError && <p className="mb-2 text-xs font-semibold text-red-600 dark:text-red-300" role="alert">{sendError}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p aria-live="polite" className={`text-xs font-bold ${isFull ? 'text-amber-700 dark:text-amber-300' : 'text-slate-600 dark:text-white/70'}`}>
              {t(isFull ? 'chat.eventPicker.full' : 'chat.eventPicker.selected', { count: selectedIds.length, max: MAX_SHARED_EVENTS })}
            </p>
            <div className="flex items-center gap-2">
              {selectedIds.length > 0 && (
                <button
                  className="min-h-10 rounded-xl px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:text-white/75 dark:hover:bg-white/10"
                  disabled={isSending}
                  onClick={() => setSelectedIds([])}
                  type="button"
                >
                  {t('chat.eventPicker.clear')}
                </button>
              )}
              <button
                className="min-h-10 rounded-xl bg-palette-900 px-5 text-sm font-bold text-white transition hover:bg-palette-950 disabled:cursor-not-allowed disabled:opacity-45 dark:ring-1 dark:ring-palette-500/40"
                disabled={isSending || disabled || selectedIds.length === 0}
                onClick={() => void sendSelected()}
                type="button"
              >
                {isSending ? t('chat.common.sending') : t('chat.eventPicker.send', { count: selectedIds.length })}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
