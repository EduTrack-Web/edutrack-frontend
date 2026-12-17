import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatHolidayTooltip } from '@/modules/calendar/models/vietnameseHolidays'
import type { useCalendarViewModel } from '@/modules/calendar/viewmodels/useCalendarViewModel'
import { CalendarDateLabel } from './CalendarDateLabel'

interface CalendarYearViewProps {
  vm: ReturnType<typeof useCalendarViewModel>
  today: Date
  currentYear: number
  weekStartsOn: number
  shortWeekdays: string[]
  locale: string
}

export function CalendarYearView({
  vm,
  today,
  currentYear,
  weekStartsOn,
  shortWeekdays,
  locale,
}: CalendarYearViewProps) {
  const { language } = useTranslation()
  const activeLocale = locale || interfaceLocale(language)
  return (
    <div className="gcal-scrollbar mt-2.5 grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: 12 }).map((_, mIdx) => {
        const monthDate = new Date(currentYear, mIdx, 1)
        const monthName = monthDate.toLocaleDateString(activeLocale, { month: 'long' })
        const mDays = new Date(currentYear, mIdx + 1, 0).getDate()
        const mOffset = (monthDate.getDay() - weekStartsOn + 7) % 7

        return (
          <div
            className="cursor-pointer rounded-xl border border-slate-200/80 p-3 transition-all hover:border-blue-500 hover:shadow-xs dark:border-white/10 dark:hover:border-blue-400"
            key={mIdx}
            onClick={() => {
              vm.handleSelectDate(new Date(currentYear, mIdx, 1))
              vm.setViewMode('month')
            }}
          >
            <span className="block text-center text-xs font-bold capitalize text-slate-800 dark:text-white">
              {monthName}
            </span>

            <div className="mt-2 grid grid-cols-7 gap-0.5 text-center text-[10px] text-slate-400">
              {shortWeekdays.map((wd, wIdx) => (
                <div key={`${wd}-${wIdx}`}>{wd}</div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-0.5 text-center text-[10px]">
              {Array.from({ length: mOffset }).map((__, oIdx) => (
                <div className="size-5" key={`offset-${oIdx}`} />
              ))}
              {Array.from({ length: mDays }).map((__, dIdx) => {
                const dNum = dIdx + 1
                const mStr = mIdx + 1 < 10 ? `0${mIdx + 1}` : mIdx + 1
                const dStr = dNum < 10 ? `0${dNum}` : dNum
                const key = `${currentYear}-${mStr}-${dStr}`
                const isCurrentDay =
                  today.getDate() === dNum && today.getMonth() === mIdx && today.getFullYear() === currentYear
                const dayHolidays = vm.calendarPreferences.showVietnameseHolidays
                  ? (vm.holidaysBySolarDate[key] ?? [])
                  : []
                const yearCellTooltip =
                  dayHolidays
                    .map((holiday) => formatHolidayTooltip(holiday, vm.calendarPreferences.showLunarCalendar, language))
                    .join(' • ') || undefined

                return (
                  <div
                    className="relative mx-auto inline-flex min-h-5 items-center justify-center font-medium"
                    key={dNum}
                    title={yearCellTooltip}
                  >
                    <CalendarDateLabel
                      isToday={isCurrentDay}
                      lunarDate={vm.lunarDatesBySolarDate[key]}
                      showLunarCalendar={vm.calendarPreferences.showLunarCalendar}
                      solarDay={dNum}
                      variant="year"
                    />
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
