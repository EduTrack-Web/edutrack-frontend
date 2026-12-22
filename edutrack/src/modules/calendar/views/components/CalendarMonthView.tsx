import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import type { CalendarEvent, VietnameseHolidayItem } from '@/modules/calendar/models/calendar.types'
import { CALENDAR_KEYS } from '@/modules/calendar/models/calendarI18nKeys'
import { formatEventTime, type CalendarTranslateFn } from '@/modules/calendar/models/calendarViewUtils'
import { isFirstOrLastDayOfSolarMonth } from '@/modules/calendar/models/lunarCalendar'
import {
  formatHolidayTooltip,
  localizeHolidayName,
  VIETNAM_HOLIDAY_BADGE_CLASSES,
  VIETNAM_HOLIDAY_DOT_CLASS,
} from '@/modules/calendar/models/vietnameseHolidays'
import { getCalendarEventCardColors } from '@/modules/calendar/utils/calendarEventColors'
import type { useCalendarDragAndResize } from '@/modules/calendar/viewmodels/useCalendarDragAndResize'
import type { useCalendarViewModel } from '@/modules/calendar/viewmodels/useCalendarViewModel'
import { CalendarDateLabel } from './CalendarDateLabel'
import { TaskTickButton } from './TaskTickButton'

interface CalendarMonthViewProps {
  vm: ReturnType<typeof useCalendarViewModel>
  drag: ReturnType<typeof useCalendarDragAndResize>
  today: Date
  currentYear: number
  currentMonth: number
  weekdays: string[]
  shortWeekdays: string[]
  startOffset: number
  daysInCurrentMonth: number
  prevMonthLastDay: number
  totalGridCells: number
  allDayLabel: string
  hoveredDateCell: string | null
  setHoveredDateCell: (dateKey: string | null) => void
  eventsByDate: Record<string, CalendarEvent[]>
  onSelectHoliday: (holiday: VietnameseHolidayItem) => void
  onRequestToggleTask: (event: CalendarEvent) => void
  t: CalendarTranslateFn
}

export function CalendarMonthView({
  vm,
  drag,
  today,
  currentYear,
  currentMonth,
  weekdays,
  shortWeekdays,
  startOffset,
  daysInCurrentMonth,
  prevMonthLastDay,
  totalGridCells,
  allDayLabel,
  hoveredDateCell,
  setHoveredDateCell,
  eventsByDate,
  onSelectHoliday,
  onRequestToggleTask,
  t,
}: CalendarMonthViewProps) {
  const { language } = useTranslation()
  const locale = interfaceLocale(language)
  const {
    draggedEvent,
    dragOverTarget,
    setDragOverTarget,
    resizingEvent,
    pendingRecurringAction,
    isSuppressClickRef,
    handleDragStart,
    handleDragEnd,
    handleDropOnMonthDay,
  } = drag

  return (
    <div className="mt-2.5 flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="grid shrink-0 grid-cols-7 border-b border-slate-200 pb-2 text-center text-[11px] font-bold text-slate-600 sm:text-xs dark:border-white/10 dark:text-slate-400">
        {weekdays.map((wd, idx) => (
          <div key={`${wd}-${idx}`}>
            <span className="sm:hidden">{shortWeekdays[idx]}</span>
            <span className="hidden sm:inline">{wd}</span>
          </div>
        ))}
      </div>

      <div className="gcal-scrollbar min-h-0 flex-1 overflow-y-auto">
        <div className="grid min-h-full grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-100 border-b border-slate-100 dark:divide-white/5 dark:border-white/5">
          {Array.from({ length: totalGridCells }).map((_, idx) => {
            let cellDate: Date
            let isCurrentMonth = true

            if (idx < startOffset) {
              const prevD = prevMonthLastDay - startOffset + idx + 1
              cellDate = new Date(currentYear, currentMonth - 1, prevD)
              isCurrentMonth = false
            } else if (idx >= startOffset + daysInCurrentMonth) {
              const nextD = idx - (startOffset + daysInCurrentMonth) + 1
              cellDate = new Date(currentYear, currentMonth + 1, nextD)
              isCurrentMonth = false
            } else {
              const dNum = idx - startOffset + 1
              cellDate = new Date(currentYear, currentMonth, dNum)
            }

            const y = cellDate.getFullYear()
            const m = cellDate.getMonth() + 1
            const d = cellDate.getDate()
            const dateKey = `${y}-${m < 10 ? `0${m}` : m}-${d < 10 ? `0${d}` : d}`

            const isCurrentDay =
              today.getDate() === d &&
              today.getMonth() === cellDate.getMonth() &&
              today.getFullYear() === cellDate.getFullYear()

            const dayEvents = eventsByDate[dateKey] ?? []
            const isHovered = hoveredDateCell === dateKey
            const isDragTarget = dragOverTarget === dateKey

            return (
              <div
                className={`group relative flex min-h-[68px] min-w-0 flex-col p-1 transition-colors sm:min-h-[78px] sm:p-1.5 2xl:min-h-[96px] 2xl:p-2 ${
                  isDragTarget
                    ? 'bg-blue-50/80 ring-2 ring-inset ring-blue-500 dark:bg-blue-950/40'
                    : isCurrentMonth
                      ? 'bg-white hover:bg-slate-50/70 dark:bg-transparent dark:hover:bg-white/5'
                      : 'bg-slate-50/40 text-slate-300 dark:bg-white/2 dark:text-slate-600'
                }`}
                key={dateKey}
                onDragLeave={() => {
                  if (dragOverTarget === dateKey) setDragOverTarget(null)
                }}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  setDragOverTarget(dateKey)
                }}
                onDrop={(e) => handleDropOnMonthDay(e, cellDate)}
                onMouseEnter={() => setHoveredDateCell(dateKey)}
                onMouseLeave={() => setHoveredDateCell(null)}
              >
                <div className="relative flex items-center justify-center pb-0.5">
                  <CalendarDateLabel
                    isMuted={!isCurrentMonth}
                    isToday={isCurrentDay}
                    lunarDate={vm.lunarDatesBySolarDate[dateKey]}
                    showLunarCalendar={vm.calendarPreferences.showLunarCalendar}
                    showLunarMonth={isCurrentMonth && isFirstOrLastDayOfSolarMonth(cellDate)}
                    solarDay={d}
                    variant="month"
                  />

                  {isDragTarget && draggedEvent && (
                    <span className="max-w-full truncate rounded bg-blue-100 px-1 py-0.5 text-[9px] font-bold text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
                      {`${String(d).padStart(2, '0')}/${String(cellDate.getMonth() + 1).padStart(2, '0')} • ${formatEventTime(draggedEvent.startDate, draggedEvent.endDate, draggedEvent.isAllDay, allDayLabel)}`}
                    </span>
                  )}

                  {isHovered && isCurrentMonth && !isDragTarget && (
                    <button
                      aria-label={t(CALENDAR_KEYS.ADD_EVENT_ON_DAY, { day: d })}
                      className="absolute top-0 right-0 grid size-5 place-items-center rounded-full bg-slate-200/80 text-slate-700 hover:bg-blue-600 hover:text-white dark:bg-white/10 dark:text-white dark:hover:bg-blue-600"
                      onClick={() => vm.handleOpenCreateEvent(cellDate)}
                      title={t(CALENDAR_KEYS.ADD_EVENT_ON_DAY, { day: d })}
                      type="button"
                    >
                      <Icon className="size-3" name="plus" />
                    </button>
                  )}
                </div>

                <div className="flex-1 space-y-0.5 overflow-hidden">
                  {(vm.activeFilterTab === 'task' ? [] : (vm.holidaysBySolarDate[dateKey] ?? []))
                    .slice(0, 2)
                    .map((holiday) => (
                      <button
                        className={`flex w-full cursor-pointer items-center gap-1 rounded-md border px-1 py-0.5 text-left text-[10px] font-semibold transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-green-600 sm:gap-1.5 sm:px-1.5 sm:text-[11px] ${VIETNAM_HOLIDAY_BADGE_CLASSES}`}
                        key={holiday.id}
                        onClick={(event) => {
                          event.stopPropagation()
                          onSelectHoliday(holiday)
                        }}
                        title={formatHolidayTooltip(holiday, vm.calendarPreferences.showLunarCalendar, language)}
                        type="button"
                      >
                        <span className={`size-1.5 shrink-0 rounded-full ${VIETNAM_HOLIDAY_DOT_CLASS}`} />
                        <span className="min-w-0 flex-1 truncate">{localizeHolidayName(holiday, language)}</span>
                      </button>
                    ))}
                  {dayEvents.slice(0, 3).map((event) => {
                    const cardColors = getCalendarEventCardColors(event.color || event.calendar?.color)
                    const isTask = event.entryType === 'task'
                    const isBeingDragged = draggedEvent?.id === event.id

                    return (
                      <div
                        className={`group/chip flex w-full items-center gap-1 rounded-md px-1 py-0.5 text-left text-[10px] font-semibold shadow-2xs transition-all hover:scale-[1.02] sm:gap-1.5 sm:px-1.5 sm:text-[11px] ${
                          isBeingDragged
                            ? 'opacity-40 ring-2 ring-blue-500 scale-[0.98]'
                            : event.isGoogleReadOnly
                              ? 'cursor-pointer'
                              : 'cursor-grab active:cursor-grabbing'
                        }`}
                        draggable={!event.isGoogleReadOnly}
                        key={event.id}
                        onClick={(e) => {
                          e.stopPropagation()
                          if (
                            isSuppressClickRef.current ||
                            resizingEvent ||
                            draggedEvent ||
                            pendingRecurringAction
                          )
                            return
                          vm.handleOpenEditEvent(event)
                        }}
                        onDragEnd={handleDragEnd}
                        onDragStart={(e) => handleDragStart(e, event)}
                        style={cardColors}
                      >
                        {isTask ? (
                          <TaskTickButton
                            isCompleted={event.isCompleted}
                            onToggle={() => onRequestToggleTask(event)}
                            size="sm"
                          />
                        ) : (
                          <span className="size-1.5 shrink-0 rounded-full bg-current" />
                        )}
                        <span
                          className={`min-w-0 flex-1 truncate text-left ${event.isCompleted ? 'line-through' : ''}`}
                        >
                          {!event.isAllDay && (
                            <span className="mr-1">
                              {new Date(event.startDate).toLocaleTimeString(locale, {
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: false,
                              })}
                            </span>
                          )}
                          {event.title}
                        </span>
                      </div>
                    )
                  })}

                  {dayEvents.length > 3 && (
                    <div className="px-1 text-[10px] font-bold text-slate-500 hover:text-blue-600 dark:text-slate-400">
                      {t(CALENDAR_KEYS.MORE_ITEMS, { count: dayEvents.length - 3 })}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
