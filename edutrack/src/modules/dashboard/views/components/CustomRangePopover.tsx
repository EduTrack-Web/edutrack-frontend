import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import {
  computeFloatingPosition,
  formatIsoDateDisplay,
} from '@/modules/dashboard/models/dashboardHelpers'
import { GlassDatePicker } from '@/modules/dashboard/views/components/GlassDatePicker'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface CustomRangePopoverProps {
  active: boolean
  startDate: string
  endDate: string
  appliedLabel?: string
  triggerClassName: string
  onStartDateChange: (value: string) => void
  onEndDateChange: (value: string) => void
  onApply: () => boolean
}

export function CustomRangePopover({
  active,
  startDate,
  endDate,
  appliedLabel,
  triggerClassName,
  onStartDateChange,
  onEndDateChange,
  onApply,
}: CustomRangePopoverProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [position, setPosition] = useState({ left: 12, top: 12, width: 300, maxHeight: 320 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return undefined

    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      setPosition(
        computeFloatingPosition(
          rect,
          { width: window.innerWidth, height: window.innerHeight },
          304,
          230,
          260,
        ),
      )
    }

    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return
      if (target instanceof Element && target.closest('[data-glass-datepicker-menu="true"]')) {
        return
      }
      setIsOpen(false)
    }

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    const closeOnViewportScroll = (event?: Event) => {
      const target = event?.target
      if (target instanceof Node && popoverRef.current?.contains(target)) return
      if (target instanceof Element && target.closest('[data-glass-datepicker-menu="true"]')) {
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
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      setPosition(
        computeFloatingPosition(
          rect,
          { width: window.innerWidth, height: window.innerHeight },
          304,
          230,
          260,
        ),
      )
    }
    setIsOpen(true)
  }

  const handleApply = () => {
    if (onApply()) {
      setIsOpen(false)
    }
  }

  const shortStart = formatIsoDateDisplay(startDate).slice(0, 5)
  const shortEnd = formatIsoDateDisplay(endDate).slice(0, 5)
  const buttonLabel =
    active && appliedLabel
      ? appliedLabel
      : active && shortStart && shortEnd
        ? `${shortStart} – ${shortEnd}`
        : t('dashboard.filter.custom')

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={toggle}
        className={`inline-flex items-center gap-1 ${triggerClassName}`}
      >
        <span className="truncate">{buttonLabel}</span>
        <svg
          aria-hidden="true"
          className={`size-3.5 shrink-0 transition ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path d="m7 10 5 5 5-5" />
        </svg>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={t('dashboard.filter.custom')}
            style={{
              left: position.left,
              top: position.top,
              width: position.width,
              maxHeight: position.maxHeight,
            }}
            className="glass-select-menu hover-scrollbar !z-[70] overflow-y-auto !p-3.5"
          >
            <p className="mb-2.5 text-xs font-extrabold text-palette-900 dark:text-white">
              {t('dashboard.filter.custom')}
            </p>
            <div className="space-y-2.5">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                  {t('dashboard.filter.startDateLabel')}
                </span>
                <GlassDatePicker
                  ariaLabel={t('dashboard.filter.startDateLabel')}
                  className="w-full"
                  value={startDate}
                  onChange={onStartDateChange}
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                  {t('dashboard.filter.endDateLabel')}
                </span>
                <GlassDatePicker
                  ariaLabel={t('dashboard.filter.endDateLabel')}
                  className="w-full"
                  value={endDate}
                  onChange={onEndDateChange}
                />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-2 border-t border-palette-200/60 pt-2.5 dark:border-white/10">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-palette-100 dark:text-slate-300 dark:hover:bg-white/10"
              >
                {t('dashboard.export.cancel')}
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="primary-button !min-h-8 !px-3 !py-1.5 !text-xs"
              >
                {t('dashboard.filter.apply')}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
