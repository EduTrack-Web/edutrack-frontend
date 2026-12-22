import type { MutableRefObject, RefObject } from 'react'
import { Copy } from 'lucide-react'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import type { CalendarEvent, VietnameseHolidayItem } from '@/modules/calendar/models/calendar.types'
import { CALENDAR_KEYS } from '@/modules/calendar/models/calendarI18nKeys'
import {
  formatDayHeader,
  formatEventTime,
  type CalendarTranslateFn,
} from '@/modules/calendar/models/calendarViewUtils'
import { formatLunarDateLabel, getLunarDateTooltip } from '@/modules/calendar/models/lunarCalendar'
import {
  formatHolidayLunarSubtitle,
  getHolidayNote,
  localizeHolidayName,
  VIETNAM_HOLIDAY_BADGE_CLASSES,
  VIETNAM_HOLIDAY_DOT_CLASS,
} from '@/modules/calendar/models/vietnameseHolidays'
import type { useCalendarViewModel } from '@/modules/calendar/viewmodels/useCalendarViewModel'

interface CalendarListViewProps {
  vm: ReturnType<typeof useCalendarViewModel>
  listContainerRef: RefObject<HTMLDivElement | null>
  listAnchorRef: RefObject<HTMLDivElement | null>
  shouldAutoScrollListRef: MutableRefObject<boolean>
  isProgrammaticListScrollRef: MutableRefObject<boolean>
  sortedListDates: string[]
  eventsByDate: Record<string, CalendarEvent[]>
  todayKey: string
  listScrollTargetKey: string | null
  allDayLabel: string
  locale: string
  onSelectHoliday: (holiday: VietnameseHolidayItem) => void
  onDuplicateEvent: (event: CalendarEvent) => void
  onRequestDeleteEvent: (event: CalendarEvent) => void
  t: CalendarTranslateFn
}

export function CalendarListView({
  vm,
  listContainerRef,
  listAnchorRef,
  shouldAutoScrollListRef,
  isProgrammaticListScrollRef,
  sortedListDates,
  eventsByDate,
  todayKey,
  listScrollTargetKey,
  allDayLabel,
  locale,
  onSelectHoliday,
  onDuplicateEvent,
  onRequestDeleteEvent,
  t,
}: CalendarListViewProps) {
  const { language } = useTranslation()
  return (
    <div
      className="gcal-scrollbar relative mt-2 max-h-[560px] flex-1 divide-y divide-slate-100 overflow-y-auto pt-1 pr-1 lg:max-h-none lg:min-h-0 dark:divide-white/5"
      onScroll={() => {
        if (!isProgrammaticListScrollRef.current) {
          shouldAutoScrollListRef.current = false
        }
      }}
      ref={listContainerRef}
    >
      {sortedListDates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-400 dark:bg-white/10">
            <Icon className="size-6" name="calendar" />
          </div>
          <p className="mt-2 text-xs font-semibold text-slate-500">{t(CALENDAR_KEYS.EMPTY_EVENTS)}</p>
        </div>
      ) : (
        sortedListDates.map((dateKey) => {
          const dayEvents = eventsByDate[dateKey] ?? []
          const listLunarDate = vm.lunarDatesBySolarDate[dateKey]
          const listLunarTooltip = listLunarDate
            ? getLunarDateTooltip(listLunarDate, {
                prefix: t('calendar.lunar.tooltipPrefix'),
                leapSuffix: t('calendar.lunar.leapSuffix'),
              })
            : ''
          const dayHolidays = vm.activeFilterTab === 'task' ? [] : (vm.holidaysBySolarDate[dateKey] ?? [])
          const isTodayRow = dateKey === todayKey
          const isAnchorRow = dateKey === listScrollTargetKey
          const hasAnyItems = dayHolidays.length > 0 || dayEvents.length > 0

          return (
            <div
              className="py-4 first:pt-2"
              key={dateKey}
              ref={isAnchorRow ? listAnchorRef : undefined}
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <span className={isTodayRow ? 'text-blue-600 dark:text-blue-400' : undefined}>
                  {formatDayHeader(dateKey, locale)}
                </span>
                {isTodayRow && (
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                    {t(CALENDAR_KEYS.TODAY)}
                  </span>
                )}
                {vm.calendarPreferences.showLunarCalendar && listLunarDate && (
                  <span
                    aria-label={listLunarTooltip}
                    className="rounded-md bg-[#C1E8FF]/35 px-1.5 py-0.5 text-[11px] font-semibold normal-case tracking-normal text-[#052659] dark:bg-[#548383]/25 dark:text-[#C1E8FF]"
                    title={listLunarTooltip}
                  >
                    {t('calendar.lunar.tooltipPrefix')}: {formatLunarDateLabel(listLunarDate, true)}
                    {listLunarDate.isLeapMonth && (
                      <span className="sr-only">{t('calendar.lunar.leapSrOnly')}</span>
                    )}
                  </span>
                )}
              </div>

              {!hasAnyItems ? (
                <p className="rounded-xl border border-dashed border-slate-200/80 px-3 py-2.5 text-xs text-slate-400 dark:border-white/10 dark:text-slate-500">
                  {t('calendar.holiday.emptyToday')}
                </p>
              ) : (
                <div className="space-y-2">
                  {dayHolidays.map((holiday) => {
                    const lunarSubtitle = formatHolidayLunarSubtitle(
                      holiday,
                      vm.calendarPreferences.showLunarCalendar,
                      language,
                    )
                    const noteText = getHolidayNote(holiday, {
                      typePublic: t('calendar.holiday.typePublic'),
                      typeCompensatory: t('calendar.holiday.typeCompensatory'),
                      typeObservance: t('calendar.holiday.typeObservance'),
                    })
                    return (
                      <button
                        className={`group flex w-full min-w-0 cursor-pointer items-center justify-between rounded-xl border p-3 text-left transition-all hover:opacity-90 sm:px-4 ${VIETNAM_HOLIDAY_BADGE_CLASSES}`}
                        key={holiday.id}
                        onClick={() => onSelectHoliday(holiday)}
                        type="button"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                          <span className={`size-3 shrink-0 rounded-full ${VIETNAM_HOLIDAY_DOT_CLASS}`} />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="break-words text-sm font-semibold">{localizeHolidayName(holiday, language)}</span>
                              <span className="inline-flex items-center gap-1 rounded-full border border-current/25 bg-white/70 px-2 py-0.5 text-[11px] font-semibold dark:bg-black/20">
                                {t('calendar.holiday.calendarName')}
                              </span>
                              <span className="rounded-md bg-white/70 px-1.5 py-0.5 text-[10px] font-bold dark:bg-black/20">
                                {noteText}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs opacity-85">
                              <span>{t('calendar.holiday.allDay')}</span>
                              {lunarSubtitle && <span>• {lunarSubtitle}</span>}
                            </div>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                  {dayEvents.map((event) => {
                    const isTask = event.entryType === 'task'
                    const eventColor = event.color || event.calendar?.color || '#2563EB'

                    return (
                      <div
                        className={`group flex min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 transition-all hover:border-slate-300 hover:bg-white sm:px-4 dark:border-white/5 dark:bg-white/5 dark:hover:border-white/15 dark:hover:bg-white/10 ${
                          event.isCompleted ? 'opacity-50' : ''
                        }`}
                        key={event.id}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                          {isTask ? (
                            <button
                              aria-label={t(
                                event.isCompleted
                                  ? 'calendar.listView.reopenAria'
                                  : 'calendar.listView.completeAria',
                              )}
                              className={`grid size-5 shrink-0 place-items-center rounded-md border transition-all ${
                                event.isCompleted
                                  ? 'border-emerald-600 bg-emerald-600 text-white'
                                  : 'border-slate-300 hover:border-emerald-500 dark:border-white/20'
                              }`}
                              onClick={() => vm.handleToggleComplete(event.id, event.isCompleted)}
                              type="button"
                            >
                              {event.isCompleted && <Icon className="size-3.5" name="check" />}
                            </button>
                          ) : (
                            <span
                              className="size-3 shrink-0 rounded-full"
                              style={{ backgroundColor: eventColor }}
                            />
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`break-words text-sm font-semibold text-slate-900 dark:text-white ${
                                  event.isCompleted ? 'line-through text-slate-400 dark:text-slate-500' : ''
                                }`}
                              >
                                {event.title}
                              </span>

                              {event.calendar ? (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white"
                                  style={{ backgroundColor: event.calendar.color }}
                                >
                                  {event.calendar.name === 'Nhiệm vụ & Deadline'
                                    ? t('calendar.event.tabTask')
                                    : event.calendar.name}
                                </span>
                              ) : isTask ? (
                                <span className="rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-white/10 dark:text-slate-300">
                                  {t('calendar.listView.independentTask')}
                                </span>
                              ) : null}

                              {isTask && event.priority && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-white"
                                  style={{
                                    backgroundColor:
                                      event.priority === 'urgent'
                                        ? '#EF4444'
                                        : event.priority === 'high'
                                          ? '#F59E0B'
                                          : event.priority === 'medium'
                                            ? '#3B82F6'
                                            : '#64748B',
                                  }}
                                >
                                  <Icon className="size-2.5 shrink-0" name="flag" />
                                  {t(`calendar.event.priority.${event.priority}`)}
                                </span>
                              )}

                              {event.deadline && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-rose-200/70 bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:border-rose-500/20 dark:bg-rose-950/40 dark:text-rose-300">
                                  <Icon className="size-3 shrink-0" name="clock" />
                                  {t('calendar.listView.deadlinePrefix')}{' '}
                                  {new Date(event.deadline).toLocaleDateString(locale, {
                                    day: '2-digit',
                                    month: '2-digit',
                                  })}
                                  {!event.isAllDay
                                    ? ` ${new Date(event.deadline).toLocaleTimeString(locale, {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        hour12: false,
                                      })}`
                                    : ''}
                                </span>
                              )}

                              {event.availability === 'free' && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200/70 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-300">
                                  <span className="size-1.5 rounded-full bg-emerald-500" />
                                  {t('calendar.readOnly.availabilityFree')}
                                </span>
                              )}

                              {event.recurrence && event.recurrence.frequency !== 'none' && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-100/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-white/10 dark:bg-white/10 dark:text-slate-300">
                                  <Icon className="size-3 shrink-0" name="refresh" />
                                  {t('calendar.listView.repeatBadge')}
                                </span>
                              )}
                            </div>

                            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                              <span>
                                {formatEventTime(event.startDate, event.endDate, event.isAllDay, allDayLabel, locale)}
                              </span>
                              {event.location && (
                                <span className="flex min-w-0 items-center gap-1 break-words">
                                  <Icon className="size-3 shrink-0 text-slate-400" name="mapPin" />
                                  <span className="break-words">{event.location}</span>
                                </span>
                              )}
                              {event.onlineMeetingUrl && (
                                <a
                                  className="flex items-center gap-1 text-blue-600 underline hover:text-blue-700 dark:text-blue-400"
                                  href={event.onlineMeetingUrl}
                                  rel="noreferrer"
                                  target="_blank"
                                  title={event.onlineMeetingUrl}
                                >
                                  <Icon className="size-3" name="link" />
                                  {t('calendar.listView.attachedLink')}
                                </a>
                              )}
                              {event.submissionUrl && (
                                <a
                                  className="flex items-center gap-1 text-blue-600 underline hover:text-blue-700 dark:text-blue-400"
                                  href={event.submissionUrl}
                                  rel="noreferrer"
                                  target="_blank"
                                  title={event.submissionUrl}
                                >
                                  <Icon className="size-3" name="link" />
                                  {t('calendar.listView.submissionLink')}
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                          <button
                            aria-label={t('calendar.event.duplicate')}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                            onClick={() => onDuplicateEvent(event)}
                            title={t('calendar.event.duplicate')}
                            type="button"
                          >
                            <Copy className="size-4" />
                          </button>
                          <button
                            aria-label={t('calendar.listView.editAria')}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                            onClick={() => vm.handleOpenEditEvent(event)}
                            type="button"
                          >
                            <Icon className="size-4" name="edit" />
                          </button>
                          <button
                            aria-label={t('calendar.listView.deleteAria')}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                            onClick={() => onRequestDeleteEvent(event)}
                            type="button"
                          >
                            <Icon className="size-4" name="trash" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })
      )}
    </div>
  )
}
