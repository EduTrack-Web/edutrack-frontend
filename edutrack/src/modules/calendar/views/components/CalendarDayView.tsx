import type { RefObject } from 'react'
import { calendarDisplayName } from '@/modules/calendar/models/calendarName'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import type { CalendarEvent, VietnameseHolidayItem } from '@/modules/calendar/models/calendar.types'
import { CALENDAR_KEYS } from '@/modules/calendar/models/calendarI18nKeys'
import {
  formatEventTime,
  formatMinutesToHHMM,
  HOUR_HEIGHT,
  HOURS_24,
  type CalendarTranslateFn,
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

interface CalendarDayViewProps {
  vm: ReturnType<typeof useCalendarViewModel>
  drag: ReturnType<typeof useCalendarDragAndResize>
  dayGridRef: RefObject<HTMLDivElement | null>
  locale: string
  allDayLabel: string
  selectedDayKey: string
  isSelectedDateToday: boolean
  currentIndicatorTop: number
  selectedDayEvents: CalendarEvent[]
  selectedDayHolidays: VietnameseHolidayItem[]
  selectedDayAllDayEvents: CalendarEvent[]
  selectedDayTimedSegments: TimedSegmentLayout[]
  onSelectHoliday: (holiday: VietnameseHolidayItem) => void
  onRequestToggleTask: (event: CalendarEvent) => void
  t: CalendarTranslateFn
}

export function CalendarDayView({
  vm,
  drag,
  dayGridRef,
  locale,
  allDayLabel,
  selectedDayKey,
  isSelectedDateToday,
  currentIndicatorTop,
  selectedDayEvents,
  selectedDayHolidays,
  selectedDayAllDayEvents,
  selectedDayTimedSegments,
  onSelectHoliday,
  onRequestToggleTask,
  t,
}: CalendarDayViewProps) {
  const { language } = useTranslation()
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
    <div className="mt-2.5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-white/10 dark:bg-transparent">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/60 p-2.5 sm:px-4 dark:border-white/10 dark:bg-white/5">
        <div className="flex flex-wrap items-center gap-2">
          <CalendarDateLabel
            isToday={isSelectedDateToday}
            lunarDate={vm.lunarDatesBySolarDate[selectedDayKey]}
            showLunarCalendar={vm.calendarPreferences.showLunarCalendar}
            showLunarMonth
            solarDay={vm.currentDate.getDate()}
            variant="day"
          />
          <h3 className="text-sm font-bold capitalize text-slate-900 sm:text-base dark:text-white">
            {vm.currentDate.toLocaleDateString(locale, { weekday: 'long' })}
          </h3>
          {isSelectedDateToday && (
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
              {t(CALENDAR_KEYS.TODAY)}
            </span>
          )}
          <span className="text-xs whitespace-nowrap text-slate-500 dark:text-slate-400">
            {t(CALENDAR_KEYS.ITEMS_COUNT, {
              count: selectedDayEvents.length + selectedDayHolidays.length,
            })}
          </span>
        </div>
        <button
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white shadow-2xs transition-colors hover:bg-blue-700"
          onClick={() => vm.handleOpenCreateEvent(vm.currentDate)}
          type="button"
        >
          {t(CALENDAR_KEYS.ADD_ITEM_TO_DAY)}
        </button>
      </div>

      {(selectedDayAllDayEvents.length > 0 || selectedDayHolidays.length > 0 || Boolean(draggedEvent)) && (
        <div
          className={`flex items-center border-b border-slate-200 bg-slate-50/30 p-2 sm:px-3 transition-colors dark:border-white/10 dark:bg-white/2 ${
            dragOverTarget === 'day-allday'
              ? 'bg-blue-100/60 ring-2 ring-inset ring-blue-500 dark:bg-blue-950/40'
              : ''
          }`}
          onDragLeave={() => {
            if (dragOverTarget === 'day-allday') setDragOverTarget(null)
          }}
          onDragOver={(e) => {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'move'
            setDragOverTarget('day-allday')
          }}
          onDrop={(e) => handleDropOnAllDaySlot(e, vm.currentDate)}
        >
          <span className="w-11 sm:w-16 shrink-0 pr-1.5 sm:pr-2 text-right text-[10px] font-semibold whitespace-nowrap text-slate-400">
            {allDayLabel}
          </span>
          <div className="flex flex-1 flex-wrap items-center gap-1.5 min-h-[28px]">
            {selectedDayHolidays.map((holiday) => (
              <button
                className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-semibold shadow-2xs transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-green-600 ${VIETNAM_HOLIDAY_BADGE_CLASSES}`}
                key={holiday.id}
                onClick={(event) => {
                  event.stopPropagation()
                  onSelectHoliday(holiday)
                }}
                title={formatHolidayTooltip(holiday, vm.calendarPreferences.showLunarCalendar, language)}
                type="button"
              >
                <span className={`size-1.5 shrink-0 rounded-full ${VIETNAM_HOLIDAY_DOT_CLASS}`} />
                <span className="min-w-0 truncate text-left">{localizeHolidayName(holiday, language)}</span>
              </button>
            ))}
            {selectedDayAllDayEvents.map((event) => {
              const cardColors = getCalendarEventCardColors(event.color || event.calendar?.color)
              const isTaskItem = event.entryType === 'task'
              const isBeingDragged = draggedEvent?.id === event.id
              return (
                <div
                  className={`flex max-w-full min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold shadow-2xs transition-all hover:scale-[1.01] ${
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
                    if (isSuppressClickRef.current || resizingEvent || draggedEvent || pendingRecurringAction) return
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
                  <span className={`min-w-0 flex-1 truncate text-left ${event.isCompleted ? 'line-through' : ''}`}>
                    {event.title}
                  </span>
                </div>
              )
            })}
            {dragOverTarget === 'day-allday' && (
              <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400 animate-pulse">
                {t('calendar.dayView.dropAllDay')}
              </span>
            )}
          </div>
        </div>
      )}

      <div
        className="gcal-scrollbar relative flex max-h-[560px] flex-1 select-none overflow-y-auto lg:max-h-none lg:min-h-0"
        ref={dayGridRef}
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

        <div
          className="relative flex-1"
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setDragPreview((prev) => (prev?.columnKey === 'day-column' ? null : prev))
            }
          }}
          onDragOver={(e) => handleTimedColumnDragOver(e, 'day-column')}
          onDrop={(e) => handleDropOnTimedColumn(e, vm.currentDate)}
        >
          {HOURS_24.map((h) => (
            <div
              className="relative h-[48px] cursor-pointer border-b border-slate-100 transition-colors hover:bg-blue-50/20 dark:border-white/5 dark:hover:bg-white/5"
              key={h.hour}
              onClick={() => {
                const clickD = new Date(
                  vm.currentDate.getFullYear(),
                  vm.currentDate.getMonth(),
                  vm.currentDate.getDate(),
                  h.hour,
                  0,
                  0,
                )
                vm.handleOpenCreateEvent(clickD)
              }}
              title={t('calendar.dayView.addSlotTitle', { time: h.label })}
            />
          ))}

          {dragPreview?.columnKey === 'day-column' && draggedEvent && (
            <div
              className="pointer-events-none absolute inset-x-2 z-30 flex items-center gap-1.5 rounded-xl border-2 border-dashed border-blue-500 bg-blue-600/20 px-2.5 text-[11px] font-bold text-blue-950 dark:text-blue-100 shadow-sm backdrop-blur-2xs"
              style={{
                top: `${(dragPreview.startMin / 60) * HOUR_HEIGHT}px`,
                height: `${Math.max(24, ((dragPreview.endMin - dragPreview.startMin) / 60) * HOUR_HEIGHT)}px`,
              }}
            >
              <span className="shrink-0 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                {dragPreview.label}
              </span>
              <span className="truncate">{draggedEvent.title}</span>
            </div>
          )}

          {isSelectedDateToday && (
            <div
              className="pointer-events-none absolute inset-x-0 z-30 flex items-center"
              style={{ top: `${currentIndicatorTop}px` }}
            >
              <div className="-ml-1.5 size-2.5 rounded-full bg-red-500 shadow-xs" />
              <div className="flex-1 border-t-2 border-red-500" />
            </div>
          )}

          {selectedDayTimedSegments.map((seg) => {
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
            const height = isZeroDuration ? 26 : Math.max(26, (durationMin / 60) * HOUR_HEIGHT)
            const activeResize = resizingEvent?.segmentId === segmentId ? resizingEvent : null
            const isResizingThis = Boolean(activeResize)
            const cardHeight = activeResize ? activeResize.currentHeight : height
            const cardColors = getCalendarEventCardColors(event.color || event.calendar?.color)
            const isTask = event.entryType === 'task'
            const isBeingDragged = draggedEvent?.id === event.id
            const effectiveEndIso = activeResize ? activeResize.previewEndDate : event.endDate
            const segmentTimeLabel = formatEventTime(event.startDate, effectiveEndIso, false, allDayLabel, locale)
            const resizeEndD = activeResize ? new Date(activeResize.previewEndDate) : null
            const resizePreviewLabel = resizeEndD
              ? formatMinutesToHHMM(resizeEndD.getHours() * 60 + resizeEndD.getMinutes())
              : ''
            const roundedClass =
              isStartSegment && isEndSegment
                ? 'rounded-xl'
                : isStartSegment
                  ? 'rounded-t-xl rounded-b-xs border-b-dashed'
                  : isEndSegment
                    ? 'rounded-b-xl rounded-t-xs border-t-dashed'
                    : 'rounded-xs border-y-dashed'

            return (
              <div
                className={`group/item absolute overflow-hidden border-[1.5px] border-white dark:border-[#021024] px-2.5 py-1 shadow-sm transition-all hover:z-30! hover:shadow-md ${roundedClass} ${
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
                  if (isSuppressClickRef.current || resizingEvent || draggedEvent || pendingRecurringAction) return
                  vm.handleOpenEditEvent(event)
                }}
                onDragEnd={handleDragEnd}
                onDragStart={(e) => handleDragStart(e, event)}
                style={{
                  top: `${top}px`,
                  height: `${cardHeight}px`,
                  left: `calc(${leftPct}% + 4px)`,
                  width: `calc(${widthPct}% - 8px)`,
                  zIndex,
                  ...cardColors,
                }}
                title={`${event.title} (${formatEventTime(event.startDate, event.endDate, false, allDayLabel, locale)})`}
              >
                <div className="flex h-full items-center justify-between text-xs font-semibold leading-tight">
                  <span className="flex min-w-0 items-center gap-1.5">
                    {isTask && (
                      <TaskTickButton
                        isCompleted={event.isCompleted}
                        onToggle={() => onRequestToggleTask(event)}
                      />
                    )}
                    <Icon className="size-3 shrink-0" name="clock" />
                    <span className="font-bold shrink-0">{segmentTimeLabel}</span>
                    <span className="truncate">{event.title}</span>
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {widthPct >= 50 && event.calendar ? (
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-current/30 ring-inset">
                        {calendarDisplayName(event.calendar.name, t)}
                      </span>
                    ) : widthPct >= 50 && isTask ? (
                      <span className="rounded-sm px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-current/30 ring-inset">
                        {t('calendar.dayView.independent')}
                      </span>
                    ) : null}
                    {widthPct >= 50 && isTask && event.calendar && (
                      <span className="rounded-sm px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-current/30 ring-inset">
                        {t('calendar.dayView.taskBadge')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-1 truncate text-sm font-bold leading-snug sm:text-base">
                  {event.title}
                </div>

                {height >= 70 && event.location && (
                  <div className="mt-1 flex items-center gap-1 truncate text-xs">
                    <Icon className="size-3 shrink-0" name="mapPin" />
                    <span>{event.location}</span>
                  </div>
                )}

                {height >= 95 && event.description && (
                  <p className="mt-1 line-clamp-2 text-xs">{event.description}</p>
                )}

                {isEndSegment && !event.isGoogleReadOnly && (
                  <div
                    aria-label={t('calendar.dayView.resizeAria')}
                    className={`absolute bottom-0 inset-x-0 h-2.5 cursor-ns-resize transition-opacity bg-black/20 flex items-center justify-center z-30 ${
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
                      <span className="pointer-events-none -translate-y-3 rounded bg-slate-900/90 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                        → {resizePreviewLabel}
                      </span>
                    ) : (
                      <div className="h-0.5 w-6 rounded-full bg-current pointer-events-none" />
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
