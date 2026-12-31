import { useState } from 'react'

import { LocalizedDateInput } from '@/shared/components/LocalizedDateInput'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ThemeSelect } from '@/shared/components/ThemeSelect'
import { DialogCloseButton } from '@/shared/components/DialogCloseButton'

const WEEKDAY_BUTTONS: {
  day: number
  labelKey:
    | 'calendar.weekday.short.mon'
    | 'calendar.weekday.short.tue'
    | 'calendar.weekday.short.wed'
    | 'calendar.weekday.short.thu'
    | 'calendar.weekday.short.fri'
    | 'calendar.weekday.short.sat'
    | 'calendar.weekday.short.sun'
}[] = [
  { day: 1, labelKey: 'calendar.weekday.short.mon' },
  { day: 2, labelKey: 'calendar.weekday.short.tue' },
  { day: 3, labelKey: 'calendar.weekday.short.wed' },
  { day: 4, labelKey: 'calendar.weekday.short.thu' },
  { day: 5, labelKey: 'calendar.weekday.short.fri' },
  { day: 6, labelKey: 'calendar.weekday.short.sat' },
  { day: 0, labelKey: 'calendar.weekday.short.sun' },
]

interface EventCustomRecurrenceModalProps {
  isOpen: boolean
  customInterval: number
  customUnit: 'day' | 'week' | 'month' | 'year'
  customDaysOfWeek: number[]
  customEndCondition: 'never' | 'until' | 'count'
  customUntilDate: string
  customCount: number
  customRecurrenceError: string | null
  onIntervalChange: (val: number) => void
  onUnitChange: (unit: 'day' | 'week' | 'month' | 'year') => void
  onToggleDay: (day: number) => void
  onEndConditionChange: (cond: 'never' | 'until' | 'count') => void
  onUntilDateChange: (val: string) => void
  onCountChange: (val: number) => void
  onCancel: () => void
  onConfirm: () => void
}

export function EventCustomRecurrenceModal({
  isOpen,
  customInterval,
  customUnit,
  customDaysOfWeek,
  customEndCondition,
  customUntilDate,
  customCount,
  customRecurrenceError,
  onIntervalChange,
  onUnitChange,
  onToggleDay,
  onEndConditionChange,
  onUntilDateChange,
  onCountChange,
  onCancel,
  onConfirm,
}: EventCustomRecurrenceModalProps) {
  const { t } = useTranslation()
  const [intervalDraft, setIntervalDraft] = useState('')
  const [isIntervalFocused, setIsIntervalFocused] = useState(false)
  const [countDraft, setCountDraft] = useState('')
  const [isCountFocused, setIsCountFocused] = useState(false)

  if (!isOpen) return null

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-60 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-2xs"
      role="dialog"
    >
      <div
        className="dialog-panel relative w-full max-w-md space-y-4 p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="pr-9 text-base font-bold text-slate-900 dark:text-white">
          {t('calendar.event.customRecurrenceTitle')}
        </h3>
        <DialogCloseButton onClick={onCancel} />

        <div className="flex items-center gap-3 text-xs">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {t('calendar.event.repeatEvery')}
          </span>
          <input
            className="w-16 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-800 outline-hidden dark:border-white/10 dark:bg-white/5 dark:text-white"
            inputMode="numeric"
            max={99}
            min={1}
            onBlur={() => {
              setIsIntervalFocused(false)
              const parsed = Number(intervalDraft)
              if (!intervalDraft || !Number.isFinite(parsed) || parsed < 1) {
                onIntervalChange(1)
              } else {
                onIntervalChange(Math.min(99, Math.trunc(parsed)))
              }
            }}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 2)
              setIntervalDraft(digits)
              onIntervalChange(digits === '' ? 0 : Number(digits))
            }}
            onFocus={() => {
              setIntervalDraft(customInterval > 0 ? String(customInterval) : '')
              setIsIntervalFocused(true)
            }}
            type="text"
            value={isIntervalFocused ? intervalDraft : customInterval}
          />
          <ThemeSelect
            align="left"
            ariaLabel={t('calendar.category.reminderUnitAria')}
            className="font-semibold"
            onChange={(value) => onUnitChange(value as 'day' | 'week' | 'month' | 'year')}
            options={[
              { value: 'day', label: t('calendar.event.unitDay') },
              { value: 'week', label: t('calendar.event.unitWeek') },
              { value: 'month', label: t('calendar.event.unitMonth') },
              { value: 'year', label: t('calendar.event.unitYear') },
            ]}
            size="compact"
            value={customUnit}
          />
        </div>

        {customUnit === 'week' && (
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('calendar.event.repeatOn')}
            </span>
            <div className="flex items-center gap-1.5">
              {WEEKDAY_BUTTONS.map((btn) => {
                const isSelected = customDaysOfWeek.includes(btn.day)
                return (
                  <button
                    className={`size-8 rounded-full text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-palette-900 text-white shadow-xs dark:bg-palette-200 dark:text-palette-950'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:hover:bg-white/15 dark:bg-white/10 dark:text-slate-300'
                    }`}
                    key={btn.day}
                    onClick={() => onToggleDay(btn.day)}
                    type="button"
                  >
                    {t(btn.labelKey)}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t('calendar.event.endsLabel')}
          </span>
          <div className="space-y-2 text-xs">
            <label className="flex cursor-pointer items-center gap-2" htmlFor="end-never">
              <input
                checked={customEndCondition === 'never'}
                className="size-4 text-blue-600"
                id="end-never"
                name="endCondition"
                onChange={() => onEndConditionChange('never')}
                type="radio"
              />
              <span className="text-slate-700 dark:text-slate-300">
                {t('calendar.event.endsNever')}
              </span>
            </label>

            <div className="flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-2" htmlFor="end-until">
                <input
                  checked={customEndCondition === 'until'}
                  className="size-4 text-blue-600"
                  id="end-until"
                  name="endCondition"
                  onChange={() => onEndConditionChange('until')}
                  type="radio"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  {t('calendar.event.endsUntil')}
                </span>
              </label>
              <LocalizedDateInput
                aria-label={t('calendar.event.endsUntilAria')}
                className="w-36 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 dark:border-white/10 dark:bg-white/5 dark:text-white"
                disabled={customEndCondition !== 'until'}
                onChange={onUntilDateChange}
                value={customUntilDate}
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-2" htmlFor="end-count">
                <input
                  checked={customEndCondition === 'count'}
                  className="size-4 text-blue-600"
                  id="end-count"
                  name="endCondition"
                  onChange={() => onEndConditionChange('count')}
                  type="radio"
                />
                <span className="text-slate-700 dark:text-slate-300">
                  {t('calendar.event.endsAfter')}
                </span>
              </label>
              <input
                aria-label={t('calendar.event.endsCountAria')}
                className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-hidden dark:border-white/10 dark:bg-white/5 dark:text-white"
                disabled={customEndCondition !== 'count'}
                inputMode="numeric"
                max={365}
                min={1}
                onBlur={() => {
                  setIsCountFocused(false)
                  const parsed = Number(countDraft)
                  if (!countDraft || !Number.isFinite(parsed) || parsed < 1) {
                    onCountChange(1)
                  } else {
                    onCountChange(Math.min(365, Math.trunc(parsed)))
                  }
                }}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 3)
                  setCountDraft(digits)
                  onCountChange(digits === '' ? 0 : Number(digits))
                }}
                onFocus={() => {
                  setCountDraft(customCount > 0 ? String(customCount) : '')
                  setIsCountFocused(true)
                }}
                type="text"
                value={isCountFocused ? countDraft : customCount}
              />
              <span className="text-slate-500">{t('calendar.event.endsTimes')}</span>
            </div>
          </div>
        </div>

        {customRecurrenceError && (
          <p className="text-xs font-semibold text-rose-500" role="alert">
            {customRecurrenceError}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3 dark:border-white/10">
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            onClick={onCancel}
            type="button"
          >
            {t('calendar.common.cancel')}
          </button>
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
            onClick={onConfirm}
            type="button"
          >
            {t('calendar.event.doneButton')}
          </button>
        </div>
      </div>
    </div>
  )
}
