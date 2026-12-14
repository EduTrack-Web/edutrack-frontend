import { Icon } from '@/shared/components/Icon'
import type { ReminderMethod, ReminderUnit } from '@/modules/calendar/models/calendar.types'
import type { CalendarTranslateFn } from '@/modules/calendar/models/calendarViewUtils'
import type { useEventModalViewModel } from '@/modules/calendar/viewmodels/useEventModalViewModel'

interface EventRemindersSectionProps {
  reminders: ReturnType<typeof useEventModalViewModel>['reminders']
  canModify: boolean
  error?: string
  onUpdateReminder: (id: string, field: 'method' | 'quantity' | 'unit', value: ReminderMethod | number | ReminderUnit) => void
  onRemoveReminder: (id: string) => void
  onAddReminder: () => void
  t: CalendarTranslateFn
}

export function EventRemindersSection({
  reminders,
  canModify,
  error,
  onUpdateReminder,
  onRemoveReminder,
  onAddReminder,
  t,
}: EventRemindersSectionProps) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-1 grid size-8 shrink-0 place-items-center text-slate-400">
        <Icon className="size-4.5" name="bell" />
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        {reminders.map((rem) => (
          <div className="flex flex-wrap items-center gap-2" key={rem.id}>
            <select
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-hidden disabled:opacity-75 disabled:cursor-default dark:border-white/10 dark:bg-white/5 dark:text-white"
              disabled={!canModify}
              onChange={(e) => onUpdateReminder(rem.id, 'method', e.target.value as ReminderMethod)}
              value={rem.method}
            >
              <option value="in-app">{t('calendar.event.reminderInAppShort')}</option>
              <option value="email">{t('calendar.event.reminderEmailShort')}</option>
            </select>

            <input
              className="w-16 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-hidden disabled:opacity-75 disabled:cursor-default dark:border-white/10 dark:bg-white/5 dark:text-white"
              disabled={!canModify}
              max={999}
              min={1}
              onChange={(e) => onUpdateReminder(rem.id, 'quantity', Math.max(1, Number(e.target.value) || 1))}
              type="number"
              value={rem.quantity}
            />

            <select
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-hidden disabled:opacity-75 disabled:cursor-default dark:border-white/10 dark:bg-white/5 dark:text-white"
              disabled={!canModify}
              onChange={(e) => onUpdateReminder(rem.id, 'unit', e.target.value as ReminderUnit)}
              value={rem.unit}
            >
              <option value="minutes">{t('calendar.category.unitMinutes')}</option>
              <option value="hours">{t('calendar.category.unitHours')}</option>
              <option value="days">{t('calendar.category.unitDays')}</option>
              <option value="weeks">{t('calendar.category.unitWeeks')}</option>
            </select>

            {canModify && (
              <button
                aria-label={t('calendar.event.removeReminderAria')}
                className="grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                onClick={() => onRemoveReminder(rem.id)}
                type="button"
              >
                <Icon className="size-3.5" name="close" />
              </button>
            )}
          </div>
        ))}

        {canModify && (
          <button
            className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
            onClick={onAddReminder}
            type="button"
          >
            {t('calendar.event.addReminderButton')}
          </button>
        )}
        {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}
      </div>
    </div>
  )
}
