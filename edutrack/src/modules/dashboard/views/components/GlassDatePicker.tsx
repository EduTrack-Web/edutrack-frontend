import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  buildCalendarMonthGrid,
  computeFloatingPosition,
  formatIsoDateDisplay,
  toLocalIsoDate,
} from '@/modules/dashboard/models/dashboardHelpers'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface GlassDatePickerProps {
  ariaLabel: string
  value: string
  onChange: (value: string) => void
  className?: string
}

const WEEKDAY_HEADER_KEYS = [
  'dashboard.weekday.mon',
  'dashboard.weekday.tue',
  'dashboard.weekday.wed',
  'dashboard.weekday.thu',
  'dashboard.weekday.fri',
  'dashboard.weekday.sat',
  'dashboard.weekday.sun',
] as const

const parseYearMonth = (iso: string): { year: number; month: number } => {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(iso)
  if (match) {
    return { year: Number(match[1]), month: Number(match[2]) }
  }
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

export function GlassDatePicker({
  ariaLabel,
  value,
  onChange,
  className = '',
}: GlassDatePickerProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const initialYm = parseYearMonth(value)
  const [viewYear, setViewYear] = useState(initialYm.year)
  const [viewMonth, setViewMonth] = useState(initialYm.month)
  const [position, setPosition] = useState({ left: 12, top: 12, width: 264, maxHeight: 320 })

  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return undefined
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setIsOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const nextPos = computeFloatingPosition(
        rect,
        { width: window.innerWidth, height: window.innerHeight },
        264,
        296,
        240,
      )
      setPosition({ ...nextPos, width: Math.min(nextPos.width, 276) })
    }
    const closeOnViewportScroll = (event?: Event) => {
      if (event && event.target instanceof Node && menuRef.current?.contains(event.target)) {
        return
      }
      setIsOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', closeOnViewportScroll, true)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', closeOnViewportScroll, true)
    }
  }, [isOpen])

  const toggle = () => {
    if (isOpen) {
      setIsOpen(false)
      return
    }
    const ym = parseYearMonth(value)
    setViewYear(ym.year)
    setViewMonth(ym.month)
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      const nextPos = computeFloatingPosition(
        rect,
        { width: window.innerWidth, height: window.innerHeight },
        264,
        296,
        240,
      )
      setPosition({ ...nextPos, width: Math.min(nextPos.width, 276) })
    }
    setIsOpen(true)
  }

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth - 1 + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth() + 1)
  }

  const todayIso = toLocalIsoDate(new Date())
  const days = buildCalendarMonthGrid(viewYear, viewMonth)
  const displayValue = formatIsoDateDisplay(value)

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={toggle}
        className={`glass-select-trigger glass-select-trigger--compact min-w-[132px] ${className}`}
      >
        <span
          className={
            displayValue
              ? 'tabular-nums text-palette-950 dark:text-white'
              : 'text-slate-400 dark:text-slate-400'
          }
        >
          {displayValue || t('dashboard.datePicker.placeholder')}
        </span>
        <Icon className="size-3.5 shrink-0 text-slate-500 dark:text-slate-300" name="calendar" />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            role="dialog"
            aria-label={ariaLabel}
            data-glass-datepicker-menu="true"
            style={{
              left: position.left,
              top: position.top,
              width: position.width,
              maxHeight: position.maxHeight,
            }}
            className="glass-select-menu hover-scrollbar !z-[80] overflow-y-auto !p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label={t('dashboard.datePicker.prevMonth')}
                onClick={() => shiftMonth(-1)}
                className="grid size-7 place-items-center rounded-lg text-slate-600 transition hover:bg-palette-100 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <Icon className="size-3.5" name="arrowLeft" />
              </button>
              <span className="text-xs font-extrabold text-palette-900 dark:text-white">
                {t('dashboard.datePicker.monthYear', { month: viewMonth, year: viewYear })}
              </span>
              <button
                type="button"
                aria-label={t('dashboard.datePicker.nextMonth')}
                onClick={() => shiftMonth(1)}
                className="grid size-7 place-items-center rounded-lg text-slate-600 transition hover:bg-palette-100 dark:text-slate-300 dark:hover:bg-white/10"
              >
                <Icon className="size-3.5" name="arrowRight" />
              </button>
            </div>

            <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400">
              {WEEKDAY_HEADER_KEYS.map((key) => (
                <span key={key}>{t(key)}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {days.map((cell) => {
                const isSelected = cell.date === value
                const isToday = cell.date === todayIso
                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => {
                      onChange(cell.date)
                      setIsOpen(false)
                    }}
                    className={`grid h-7 w-full place-items-center rounded-lg text-xs tabular-nums transition ${
                      isSelected
                        ? 'bg-palette-900 font-bold text-white shadow-xs dark:bg-palette-200 dark:text-palette-950'
                        : cell.inCurrentMonth
                          ? 'font-semibold text-palette-950 hover:bg-palette-100 dark:text-slate-100 dark:hover:bg-white/10'
                          : 'text-slate-400 hover:bg-palette-50 dark:text-slate-600 dark:hover:bg-white/5'
                    } ${isToday && !isSelected ? 'ring-1 ring-palette-500' : ''}`}
                  >
                    {cell.dayNumber}
                  </button>
                )
              })}
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t border-palette-200/60 pt-2 dark:border-white/10">
              <button
                type="button"
                onClick={() => {
                  onChange('')
                  setIsOpen(false)
                }}
                className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 transition hover:bg-palette-100 hover:text-palette-900 dark:text-slate-300 dark:hover:bg-white/10"
              >
                {t('dashboard.datePicker.clear')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange(todayIso)
                  setIsOpen(false)
                }}
                className="rounded-lg px-2 py-1 text-xs font-bold text-palette-700 transition hover:bg-palette-100 dark:text-palette-200 dark:hover:bg-white/10"
              >
                {t('dashboard.datePicker.today')}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
