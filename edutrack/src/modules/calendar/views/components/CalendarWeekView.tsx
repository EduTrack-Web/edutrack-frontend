import type { RefObject } from 'react'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { CalendarEvent, VietnameseHolidayItem } from '@/modules/calendar/models/calendar.types'
import {
  formatEventTime,
  formatMinutesToHHMM,
  HOUR_HEIGHT,
  HOURS_24,
} from '@/modules/calendar/models/calendarViewUtils'
import {
  formatHolidayTooltip,
  localizeHolidayName,
  VIETNAM_HOLIDAY_BADGE_CLASSES,
  VIETNAM_HOLIDAY_DOT_CLASS,
} from '@/modules/calendar/models/vietnameseHolidays'
import { getCalendarEventCardColors } from '@/modules/calendar/utils/calendarEventColors'
import type { layoutDayTimedSegments } from '@/modules/calendar/utils/calendarLayout'

type TimedSegmentLayout = ReturnType<typeof layoutDayTimedSegments>[number]
import type { useCalendarDragAndResize } from '@/modules/calendar/viewmodels/useCalendarDragAndResize'
import type { useCalendarViewModel } from '@/modules/calendar/viewmodels/useCalendarViewModel'
import { CalendarDateLabel } from './CalendarDateLabel'
import { TaskTickButton } from './TaskTickButton'

export interface WeekDayColumn {
  date: Date
  dateKey: string
  dayNum: number
  weekdayLabel?: string
}

interface CalendarWeekViewProps {
  vm: ReturnType<typeof useCalendarViewModel>
  drag: ReturnType<typeof useCalendarDragAndResize>
  timeGridRef: RefObject<HTMLDivElement | null>
  today: Date
  timeZoneHeaderLabel: string
  allDayLabel: string
  shortWeekdays: string[]
  weekDays: WeekDayColumn[]
  hasAnyWeekAllDay: boolean
  eventsByDate: Record<string, CalendarEvent[]>
  weekTimedSegmentsByDate: Record<string, TimedSegmentLayout[]>
  currentIndicatorTop: number
  onSelectHoliday: (holiday: VietnameseHolidayItem) => void
  onRequestToggleTask: (event: CalendarEvent) => void
}

export function CalendarWeekView({
  vm,
  drag,
  timeGridRef,
  today,
  timeZoneHeaderLabel,
  allDayLabel,
  shortWeekdays,
  weekDays,
  hasAnyWeekAllDay,
  eventsByDate,
  weekTimedSegmentsByDate,
  currentIndicatorTop,
  onSelectHoliday,
  onRequestToggleTask,
}: CalendarWeekViewProps) {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const {
    draggedEvent,
    dragOverTarget,
    setDragOverTarget,
    dragPreview,
    setDragPreview,
    resizingEvent,
    pendingRecurringAction,
    isSuppressClickRef,
    handleResizeStart,
    handleDragStart,
    handleDragEnd,
    handleTimedColumnDragOver,
    handleDropOnTimedColumn,
    handleDropOnAllDaySlot,
  } = drag

  return (
    <div className="gcal-scrollbar mt-2.5 flex min-h-0 flex-1 flex-col overflow-x-auto overflow-y-hidden rounded-xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-transparent">
      <div className="flex min-h-0 min-w-[520px] flex-1 flex-col sm:min-w-0">
        <div className="flex shrink-0 border-b border-slate-200 bg-slate-50/50 dark:border-white/10 dark:bg-white/5">
          <div className="flex w-11 sm:w-16 shrink-0 select-none items-end justify-center border-r border-slate-200/70 pb-2 text-[10px] sm:text-[11px] font-semibold text-slate-400 dark:border-white/10">
            {timeZoneHeaderLabel}
          </div>

          <div className="grid flex-1 grid-cols-7 divide-x divide-slate-200/70 py-2 sm:py-2.5 text-center dark:divide-white/10">
            {weekDays.map((wd, weekIndex) => {
              const isCurrentDay =
                today.getDate() === wd.dayNum &&
                today.getMonth() === wd.date.getMonth() &&
                today.getFullYear() === wd.date.getFullYear()

              return (
                <div className="px-0.5 sm:px-1" key={wd.dateKey}>
                  <span
                    className={`block text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider ${
                      isCurrentDay
                        ? 'font-bold text-blue-600 dark:text-blue-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="sm:hidden">{shortWeekdays[weekIndex]}</span>
                    <span className="hidden sm:inline">{wd.weekdayLabel}</span>
                  </span>
                  <span className="mt-0.5 inline-flex justify-center">
                    <CalendarDateLabel
                      isToday={isCurrentDay}
                      lunarDate={vm.lunarDatesBySolarDate[wd.dateKey]}
                      showLunarCalendar={vm.calendarPreferences.showLunarCalendar}
                      showLunarMonth={weekIndex === 0}
                      solarDay={wd.dayNum}
                      variant="week"
                    />
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {(hasAnyWeekAllDay || Boolean(draggedEvent)) && (
          <div className="flex shrink-0 border-b border-slate-200 bg-slate-50/30 py-1 dark:border-white/10 dark:bg-white/2">
            <div className="flex w-11 sm:w-16 shrink-0 items-center justify-end border-r border-slate-200/70 pr-1.5 sm:pr-2 text-[10px] font-medium whitespace-nowrap text-slate-400 dark:border-white/10">
              {allDayLabel}
            </div>
            <div className="grid flex-1 grid-cols-7 divide-x divide-slate-200/70 px-0.5 dark:divide-white/10">
              {weekDays.map((wd) => {
                const dayAllDays = (eventsByDate[wd.dateKey] ?? []).filter((e) => e.isAllDay)
                const dayHolidays =
                  vm.activeFilterTab === 'task' ? [] : (vm.holidaysBySolarDate[wd.dateKey] ?? [])
                const allDayKey = `week-allday-${wd.dateKey}`
                const isOver = dragOverTarget === allDayKey
                return (
                  <div
                    className={`min-h-[26px] space-y-1 rounded px-1 transition-colors ${
                      isOver ? 'bg-blue-100/70 ring-1 ring-blue-500 dark:bg-blue-900/40' : ''
                    }`}
                    key={`allday-${wd.dateKey}`}
                    onDragLeave={() => {
                      if (dragOverTarget === allDayKey) setDragOverTarget(null)
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      e.dataTransfer.dropEffect = 'move'
                      setDragOverTarget(allDayKey)
                    }}
                    onDrop={(e) => handleDropOnAllDaySlot(e, wd.date)}
                  >
                    {dayHolidays.map((holiday) => (
                      <button
                        className={`flex w-full cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 text-left text-[11px] font-semibold shadow-2xs transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-green-600 ${VIETNAM_HOLIDAY_BADGE_CLASSES}`}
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
                    {dayAllDays.map((event) => {
                      const cardColors = getCalendarEventCardColors(event.color || event.calendar?.color)
                      const isTaskItem = event.entryType === 'task'
                      const isBeingDragged = draggedEvent?.id === event.id
                      return (
                        <div
                          className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold shadow-2xs hover:shadow-md ${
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
                          {isTaskItem && (
                            <TaskTickButton
                              isCompleted={event.isCompleted}
                              onToggle={() => onRequestToggleTask(event)}
                              size="sm"
                            />
                          )}
                          <span
                            className={`min-w-0 flex-1 truncate text-left ${event.isCompleted ? 'line-through' : ''}`}
                          >
                            {event.title}
                          </span>
                        </div>
                      )
                    })}
                    {isOver && dayAllDays.length === 0 && (
                      <span className="block text-center text-[9px] font-bold text-blue-600 dark:text-blue-400">
                        {t('calendar.weekView.addAllDay')}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div
          className="gcal-scrollbar relative flex max-h-[560px] flex-1 select-none overflow-y-auto lg:max-h-none lg:min-h-0"
          ref={timeGridRef}
        >
          <div className="w-11 sm:w-16 shrink-0 border-r border-slate-200/70 bg-white dark:border-white/10 dark:bg-transparent">
            {HOURS_24.map((h, i) => (
              <div className="relative h-[48px]" key={h.hour}>
                {i > 0 && (
                  <span className="absolute -top-2.5 right-1.5 sm:right-2 select-none text-[10px] font-medium text-slate-400">
                    {h.label}
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="relative grid flex-1 grid-cols-7 divide-x divide-slate-100 dark:divide-white/5">
            {weekDays.map((wd) => {
              const isCurrentDay =
                today.getDate() === wd.dayNum &&
                today.getMonth() === wd.date.getMonth() &&
                today.getFullYear() === wd.date.getFullYear()

              const timedSegments = weekTimedSegmentsByDate[wd.dateKey] ?? []
              const columnKey = `week-col-${wd.dateKey}`

              return (
                <div
                  className="relative"
                  key={wd.dateKey}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                      setDragPreview((prev) => (prev?.columnKey === columnKey ? null : prev))
                    }
                  }}
                  onDragOver={(e) => handleTimedColumnDragOver(e, columnKey)}
                  onDrop={(e) => handleDropOnTimedColumn(e, wd.date)}
                >
                  {HOURS_24.map((h) => (
                    <div
                      className="relative h-[48px] cursor-pointer border-b border-slate-100 transition-colors hover:bg-blue-50/20 dark:border-white/5 dark:hover:bg-white/5"
                      key={h.hour}
                      onClick={() => {
                        const clickD = new Date(
                          wd.date.getFullYear(),
                          wd.date.getMonth(),
                          wd.date.getDate(),
                          h.hour,
                          0,
                          0,
                        )
                        vm.handleOpenCreateEvent(clickD)
                      }}
                      title={t('calendar.dayView.addSlotTitle', { time: h.label })}
                    />
                  ))}

                  {dragPreview?.columnKey === columnKey && draggedEvent && (
                    <div
                      className="pointer-events-none absolute inset-x-0.5 z-30 flex items-center gap-1 rounded border-2 border-dashed border-blue-500 bg-blue-600/20 px-1.5 text-[10px] font-bold text-blue-950 dark:text-blue-100 shadow-sm backdrop-blur-2xs"
                      style={{
                        top: `${(dragPreview.startMin / 60) * HOUR_HEIGHT}px`,
                        height: `${Math.max(20, ((dragPreview.endMin - dragPreview.startMin) / 60) * HOUR_HEIGHT)}px`,
                      }}
                    >
                      <span className="shrink-0 rounded bg-blue-600 px-1 py-0.5 text-[9px] font-extrabold text-white">
                        {dragPreview.label}
                      </span>
                      <span className="truncate">{draggedEvent.title}</span>
                    </div>
                  )}

                  {isCurrentDay && (
                    <div
                      className="pointer-events-none absolute inset-x-0 z-30 flex items-center"
                      style={{ top: `${currentIndicatorTop}px` }}
                    >
                      <div className="-ml-1.5 size-2.5 rounded-full bg-red-500 shadow-xs" />
                      <div className="flex-1 border-t-2 border-red-500" />
                    </div>
                  )}

                  {timedSegments.map((seg) => {
                    const {
                      event,
                      segmentId,
                      startMin,
                      durationMin,
                      isZeroDuration,
                      isStartSegment,
                      isEndSegment,
                      leftPct,
                      widthPct,
                      zIndex,
                    } = seg
                    const top = (startMin / 60) * HOUR_HEIGHT
                    const height = isZeroDuration ? 20 : Math.max(20, (durationMin / 60) * HOUR_HEIGHT)
                    const activeResize = resizingEvent?.segmentId === segmentId ? resizingEvent : null
                    const isResizingThis = Boolean(activeResize)
                    const cardHeight = activeResize ? activeResize.currentHeight : height
                    const cardColors = getCalendarEventCardColors(event.color || event.calendar?.color)
                    const isTask = event.entryType === 'task'
                    const isBeingDragged = draggedEvent?.id === event.id
                    const effectiveEndIso = activeResize ? activeResize.previewEndDate : event.endDate
                    const timeRangeText = formatEventTime(event.startDate, effectiveEndIso, false, allDayLabel, locale)
                    const resizeEndD = activeResize ? new Date(activeResize.previewEndDate) : null
                    const resizePreviewLabel = resizeEndD
                      ? formatMinutesToHHMM(resizeEndD.getHours() * 60 + resizeEndD.getMinutes())
                      : ''
                    const roundedClass =
                      isStartSegment && isEndSegment
                        ? 'rounded-md'
                        : isStartSegment
                          ? 'rounded-t-md rounded-b-xs'
                          : isEndSegment
                            ? 'rounded-b-md rounded-t-xs'
                            : 'rounded-xs'

                    return (
                      <div
                        className={`group/item absolute overflow-hidden border-[1.5px] border-white dark:border-[#021024] px-1.5 py-0.5 shadow-sm transition-all hover:z-30! hover:shadow-md ${roundedClass} ${
                          event.isCompleted ? 'line-through' : ''
                        } ${
                          isBeingDragged
                            ? 'opacity-40 ring-2 ring-blue-500 scale-[0.98]'
                            : event.isGoogleReadOnly
                              ? 'cursor-pointer'
                              : 'cursor-grab active:cursor-grabbing'
                        }`}
                        draggable={!event.isGoogleReadOnly}
                        key={segmentId}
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
                        style={{
                          top: `${top}px`,
                          height: `${cardHeight}px`,
                          left: `calc(${leftPct}% + 2px)`,
                          width: `calc(${widthPct}% - 4px)`,
                          zIndex,
                          ...cardColors,
                        }}
                        title={`${event.title} (${formatEventTime(event.startDate, event.endDate, event.isAllDay, allDayLabel)})`}
                      >
                        {height < 32 ? (
                          <div className="flex h-full items-center justify-between text-[10px] font-semibold leading-tight">
                            <span className="flex min-w-0 items-center gap-1">
                              {isTask && (
                                <TaskTickButton
                                  isCompleted={event.isCompleted}
                                  onToggle={() => onRequestToggleTask(event)}
                                  size="sm"
                                />
                              )}
                              <span className="font-bold shrink-0">{timeRangeText}</span>
                              <span className="truncate font-medium">{event.title}</span>
                            </span>
                            {isTask && (
                              <span
                                className={`ml-1 size-1.5 shrink-0 rounded-xs ${event.deadline ? 'bg-amber-300' : 'bg-current'}`}
                              />
                            )}
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center justify-between text-[10px] font-semibold leading-tight">
                              <span className="flex min-w-0 items-center gap-1">
                                {isTask && (
                                  <TaskTickButton
                                    isCompleted={event.isCompleted}
                                    onToggle={() => onRequestToggleTask(event)}
                                    size="sm"
                                  />
                                )}
                                <span className="truncate">{timeRangeText}</span>
                              </span>
                              {isTask && (
                                <span
                                  className={`ml-1 size-1.5 shrink-0 rounded-xs ${event.deadline ? 'bg-amber-300' : 'bg-current'}`}
                                />
                              )}
                            </div>
                            <div className="mt-0.5 truncate text-xs font-bold leading-tight">
                              {event.title}
                            </div>
                          </>
                        )}

                        {isEndSegment && !event.isGoogleReadOnly && (
                          <div
                            aria-label={t('calendar.dayView.resizeAria')}
                            className={`absolute bottom-0 inset-x-0 h-2 cursor-ns-resize transition-opacity bg-black/20 flex items-center justify-center z-30 ${
                              isResizingThis ? 'opacity-100' : 'opacity-0 group-hover/item:opacity-100'
                            }`}
                            onClick={(e) => {
                              e.stopPropagation()
                              e.preventDefault()
                            }}
                            onPointerDown={(e) => handleResizeStart(e, event, segmentId, height)}
                            title={t('calendar.dayView.resizeTitle')}
                          >
                            {isResizingThis ? (
                              <span className="pointer-events-none -translate-y-3 rounded bg-slate-900/90 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
                                → {resizePreviewLabel}
                              </span>
                            ) : (
                              <div className="h-0.5 w-4 rounded-full bg-current pointer-events-none" />
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
