import { LocalizedDateInput } from '@/shared/components/LocalizedDateInput'
import { TimeInput } from '@/shared/components/TimeInput'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '../../../../shared/components/Icon'
import { ThemeSelect } from '../../../../shared/components/ThemeSelect'
import type { RecurrenceFrequency } from '../../models/calendar.types'

interface EventTimeRecurrenceSectionProps {
  mode: 'event' | 'task'
  canModify: boolean
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  isAllDay: boolean
  recurrenceFreq: RecurrenceFrequency
  recurrenceLabel: string
  errors: Record<string, string>
  onStartDateChange: (val: string) => void
  onStartTimeChange: (val: string) => void
  onEndDateChange: (val: string) => void
  onEndTimeChange: (val: string) => void
  onAllDayChange: (val: boolean) => void
  onSelectRecurrence: (freq: RecurrenceFrequency) => void
  onOpenCustomRecurrence: () => void
}

export function EventTimeRecurrenceSection({
  mode,
  canModify,
  startDate,
  startTime,
  endDate,
  endTime,
  isAllDay,
  recurrenceFreq,
  recurrenceLabel,
  errors,
  onStartDateChange,
  onStartTimeChange,
  onEndDateChange,
  onEndTimeChange,
  onAllDayChange,
  onSelectRecurrence,
  onOpenCustomRecurrence,
}: EventTimeRecurrenceSectionProps) {
  const { t } = useTranslation()
  const isTask = mode === 'task'
  const allDayId = isTask ? 'task-is-allday' : 'event-is-allday'
  const recurrenceErrorId = isTask ? 'task-recurrence-error' : 'event-recurrence-error'

  return (
    <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-white/5 dark:bg-white/5">
      <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
        {t(isTask ? 'calendar.event.timeSectionTask' : 'calendar.event.timeSectionEvent')}
      </span>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 overflow-hidden rounded-xl border border-slate-200/90 bg-white p-2.5 shadow-2xs sm:p-3 dark:border-white/10 dark:bg-white/5">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {t('calendar.event.startLabel')}
          </span>
          <div className="flex items-center gap-1.5">
            <LocalizedDateInput
              aria-invalid={Boolean(errors.startDate)}
              aria-label={t(isTask ? 'calendar.event.taskStartDateAria' : 'calendar.event.startDateAria')}
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1.5 text-xs font-semibold text-slate-800 transition-all focus-within:border-palette-700 dark:focus-within:border-palette-500 focus-within:bg-white dark:border-white/10 dark:bg-white/10 dark:text-white dark:focus-within:bg-[#071c3d]"
              disabled={!canModify}
              onChange={onStartDateChange}
              value={startDate}
            />
            {!isAllDay && (
              <TimeInput
                aria-label={t(isTask ? 'calendar.event.taskStartTimeAria' : 'calendar.event.startTimeAria')}
                className="w-[88px] shrink-0 rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1.5 text-xs font-bold text-slate-800 transition-all focus-within:border-palette-700 dark:focus-within:border-palette-500 focus-within:bg-white dark:border-white/10 dark:bg-white/10 dark:text-white dark:focus-within:bg-[#071c3d]"
                disabled={!canModify}
                onChange={onStartTimeChange}
                value={startTime}
              />
            )}
          </div>
        </div>

        <div className="space-y-1.5 overflow-hidden rounded-xl border border-slate-200/90 bg-white p-2.5 shadow-2xs sm:p-3 dark:border-white/10 dark:bg-white/5">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {t('calendar.event.endLabel')}
          </span>
          <div className="flex items-center gap-1.5">
            <LocalizedDateInput
              aria-invalid={Boolean(errors.endDate)}
              aria-label={t(isTask ? 'calendar.event.taskEndDateAria' : 'calendar.event.endDateAria')}
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1.5 text-xs font-semibold text-slate-800 transition-all focus-within:border-palette-700 dark:focus-within:border-palette-500 focus-within:bg-white dark:border-white/10 dark:bg-white/10 dark:text-white dark:focus-within:bg-[#071c3d]"
              disabled={!canModify}
              onChange={onEndDateChange}
              value={endDate}
            />
            {!isAllDay && (
              <TimeInput
                aria-label={t(isTask ? 'calendar.event.taskEndTimeAria' : 'calendar.event.endTimeAria')}
                className="w-[88px] shrink-0 rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1.5 text-xs font-bold text-slate-800 transition-all focus-within:border-palette-700 dark:focus-within:border-palette-500 focus-within:bg-white dark:border-white/10 dark:bg-white/10 dark:text-white dark:focus-within:bg-[#071c3d]"
                disabled={!canModify}
                onChange={onEndTimeChange}
                value={endTime}
              />
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 pt-1 dark:border-white/5">
        <label className="flex cursor-pointer select-none items-center gap-2" htmlFor={allDayId}>
          <input
            checked={isAllDay}
            className="size-4 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 disabled:cursor-default disabled:opacity-75"
            disabled={!canModify}
            id={allDayId}
            onChange={(e) => onAllDayChange(e.target.checked)}
            type="checkbox"
          />
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            {t('calendar.ui.allDay')}
          </span>
        </label>

        <div className="flex items-center gap-1.5 text-xs">
          <ThemeSelect
            align="left"
            ariaDescribedBy={errors.recurrence ? recurrenceErrorId : undefined}
            ariaInvalid={Boolean(errors.recurrence)}
            className="rounded-lg font-medium"
            disabled={!canModify}
            onChange={(value) => onSelectRecurrence(value as RecurrenceFrequency)}
            options={[
              { value: 'none', label: t('calendar.event.repeatNone') },
              { value: 'daily', label: t('calendar.event.repeatDaily') },
              { value: 'weekly', label: t('calendar.event.repeatWeekly') },
              { value: 'monthly', label: t('calendar.event.repeatMonthly') },
              { value: 'yearly', label: t('calendar.event.repeatYearly') },
              { value: 'weekdays', label: t('calendar.event.repeatWeekdays') },
              { value: 'custom', label: t('calendar.event.repeatCustom') },
            ]}
            size="compact"
            value={recurrenceFreq}
          />

          {errors.recurrence && (
            <p className="mt-1 text-xs text-red-600" id={recurrenceErrorId}>
              {errors.recurrence}
            </p>
          )}
          {recurrenceFreq === 'custom' && (
            <button
              className="flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-100 disabled:cursor-default disabled:opacity-75 dark:bg-blue-950/40 dark:text-blue-300"
              disabled={!canModify}
              onClick={onOpenCustomRecurrence}
              title={t('calendar.event.editRecurrenceTitle')}
              type="button"
            >
              <Icon className="size-3" name="edit" />
              <span>{recurrenceLabel}</span>
            </button>
          )}
        </div>
      </div>

      {(errors.startDate || errors.endDate) && (
        <p className="text-xs font-semibold text-rose-500">
          {errors.startDate || errors.endDate}
        </p>
      )}
    </div>
  )
}
