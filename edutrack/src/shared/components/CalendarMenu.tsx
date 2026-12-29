import { useState } from 'react'

import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import { buildCalendarMonthGrid, toLocalIsoDate } from '@/shared/utils/calendarGrid'

interface CalendarMenuProps {
  value: string
  min?: string
  max?: string
  allowEmpty?: boolean
  onSelect: (isoDate: string) => void
}

const WEEKDAY_KEYS = [
  'dashboard.weekday.mon', 'dashboard.weekday.tue', 'dashboard.weekday.wed', 'dashboard.weekday.thu',
  'dashboard.weekday.fri', 'dashboard.weekday.sat', 'dashboard.weekday.sun',
] as const
const YEARS_PER_PAGE = 12
const MIN_YEAR = 1900
const MAX_YEAR = 2100

const NAV_CLASS = 'grid size-8 place-items-center rounded-lg text-slate-600 transition hover:bg-palette-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-white/10'
const FOOTER_CLASS = 'rounded-lg px-2 py-1 text-xs font-bold text-palette-900 transition hover:bg-palette-100 disabled:opacity-40 dark:text-palette-200 dark:hover:bg-white/10'
const cellClass = (isSelected: boolean, isCurrent: boolean, isMuted = false): string =>
  `grid h-8 w-full place-items-center rounded-lg text-xs tabular-nums transition disabled:cursor-not-allowed disabled:opacity-30 ${
    isSelected
      ? 'bg-palette-900 font-bold text-white dark:bg-palette-200 dark:text-palette-950'
      : isMuted
        ? 'text-slate-400 hover:bg-palette-50 dark:text-slate-500 dark:hover:bg-white/5'
        : 'font-semibold text-palette-950 hover:bg-palette-100 dark:text-slate-100 dark:hover:bg-white/10'
  } ${isCurrent && !isSelected ? 'ring-1 ring-palette-500' : ''}`

export function CalendarMenu({ value, min = '', max = '', allowEmpty = false, onSelect }: CalendarMenuProps) {
  const { language, t } = useTranslation()
  const today = toLocalIsoDate(new Date())
  const start = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : max && today > max ? max : today
  const [year, setYear] = useState(Number(start.slice(0, 4)))
  const [month, setMonth] = useState(Number(start.slice(5, 7)))
  const [view, setView] = useState<'days' | 'months' | 'years'>('days')
  const firstYear = year - ((year - MIN_YEAR) % YEARS_PER_PAGE)
  const isAllowed = (date: string) => (!min || date >= min) && (!max || date <= max)

  const shift = (direction: number) => {
    const months = view === 'days' ? direction : view === 'months' ? direction * 12 : direction * 12 * YEARS_PER_PAGE
    const next = new Date(year, month - 1 + months, 1)
    setYear(Math.min(Math.max(next.getFullYear(), MIN_YEAR), MAX_YEAR))
    setMonth(next.getMonth() + 1)
  }
  const title = view === 'days'
    ? t('dashboard.datePicker.monthYear', { month, year })
    : view === 'months' ? String(year) : `${firstYear} – ${Math.min(firstYear + YEARS_PER_PAGE - 1, MAX_YEAR)}`

  return (
    <>
      <div className="mb-2 flex items-center justify-between gap-1">
        <button
          aria-label={t(view === 'days' ? 'dashboard.datePicker.prevMonth' : 'common.picker.previous')}
          className={NAV_CLASS}
          onClick={() => shift(-1)}
          type="button"
        >
          <Icon className="size-3.5" name="arrowLeft" />
        </button>
        <button
          aria-label={`${title}. ${t('common.picker.chooseMonthYear')}`}
          className="flex min-h-8 items-center gap-1 rounded-lg px-2 text-sm font-extrabold text-palette-900 transition hover:bg-palette-100 dark:text-white dark:hover:bg-white/10"
          onClick={() => setView(view === 'days' ? 'years' : 'days')}
          type="button"
        >
          {title}
          <Icon className={`size-3 transition-transform ${view === 'days' ? '' : 'rotate-180'}`} name="chevronDown" />
        </button>
        <button
          aria-label={t(view === 'days' ? 'dashboard.datePicker.nextMonth' : 'common.picker.next')}
          className={NAV_CLASS}
          onClick={() => shift(1)}
          type="button"
        >
          <Icon className="size-3.5" name="arrowRight" />
        </button>
      </div>

      {view === 'days' && (
        <>
          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {WEEKDAY_KEYS.map((key) => <span key={key}>{t(key)}</span>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {buildCalendarMonthGrid(year, month).map((cell) => (
              <button
                aria-current={cell.date === today ? 'date' : undefined}
                aria-label={cell.date.split('-').reverse().join('/')}
                aria-pressed={cell.date === value}
                className={cellClass(cell.date === value, cell.date === today, !cell.inCurrentMonth)}
                disabled={!isAllowed(cell.date)}
                key={cell.date}
                onClick={() => onSelect(cell.date)}
                type="button"
              >
                {cell.dayNumber}
              </button>
            ))}
          </div>
        </>
      )}
      {view === 'months' && (
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: 12 }, (_, index) => index + 1).map((item) => (
            <button
              className={cellClass(item === month, false)}
              key={item}
              onClick={() => { setMonth(item); setView('days') }}
              type="button"
            >
              {new Date(2000, item - 1, 1).toLocaleDateString(interfaceLocale(language), { month: 'short' })}
            </button>
          ))}
        </div>
      )}
      {view === 'years' && (
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: YEARS_PER_PAGE }, (_, index) => firstYear + index).filter((item) => item <= MAX_YEAR).map((item) => (
            <button
              className={cellClass(item === year, item === Number(today.slice(0, 4)))}
              disabled={Boolean((min && `${item}-12-31` < min) || (max && `${item}-01-01` > max))}
              key={item}
              onClick={() => { setYear(item); setView('months') }}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-2 dark:border-white/10">
        {allowEmpty
          ? <button className={FOOTER_CLASS} onClick={() => onSelect('')} type="button">{t('dashboard.datePicker.clear')}</button>
          : <span />}
        <button className={FOOTER_CLASS} disabled={!isAllowed(today)} onClick={() => onSelect(today)} type="button">
          {t('dashboard.datePicker.today')}
        </button>
      </div>
    </>
  )
}
