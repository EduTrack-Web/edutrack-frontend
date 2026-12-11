import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { computeFloatingPosition } from '@/modules/dashboard/models/dashboardHelpers'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { GlassSelect } from '@/shared/components/GlassSelect'

interface QuarterRangePopoverProps {
  active: boolean
  selectedQuarter: number
  selectedYear: number
  yearOptions: ReadonlyArray<{ value: string; label: string }>
  triggerClassName: string
  onApply: (quarter: number, year: number) => void
}

const QUARTERS = [1, 2, 3, 4] as const

export function QuarterRangePopover({
  active,
  selectedQuarter,
  selectedYear,
  yearOptions,
  triggerClassName,
  onApply,
}: QuarterRangePopoverProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [draftQuarter, setDraftQuarter] = useState(selectedQuarter)
  const [draftYear, setDraftYear] = useState(selectedYear)
  const [position, setPosition] = useState({ left: 12, top: 12, width: 280, maxHeight: 300 })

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
          284,
          215,
          240,
        ),
      )
    }

    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) return
      if (target instanceof Element && target.closest('.glass-select-menu')) return
      setIsOpen(false)
    }

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    const closeOnViewportScroll = (event?: Event) => {
      const target = event?.target
      if (target instanceof Node && popoverRef.current?.contains(target)) return
      if (target instanceof Element && target.closest('.glass-select-menu')) return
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
    setDraftQuarter(selectedQuarter)
    setDraftYear(selectedYear)
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      setPosition(
        computeFloatingPosition(
          rect,
          { width: window.innerWidth, height: window.innerHeight },
          284,
          215,
          240,
        ),
      )
    }
    setIsOpen(true)
  }

  const buttonLabel = active
    ? t('dashboard.filter.quarterYearOption', {
        quarter: selectedQuarter,
        year: selectedYear,
      })
    : t('dashboard.filter.thisQuarter')

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t('dashboard.filter.selectQuarterLabel')}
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
            aria-label={t('dashboard.filter.selectQuarterLabel')}
            style={{
              left: position.left,
              top: position.top,
              width: position.width,
              maxHeight: position.maxHeight,
            }}
            className="glass-select-menu hover-scrollbar !z-[70] overflow-y-auto !p-3.5"
          >
            <p className="mb-2.5 text-xs font-extrabold text-palette-900 dark:text-white">
              {t('dashboard.filter.selectQuarterLabel')}
            </p>

            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                {QUARTERS.map((q) => {
                  const isPicked = draftQuarter === q
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setDraftQuarter(q)}
                      className={`h-8 rounded-lg px-2 text-xs font-bold transition ${
                        isPicked
                          ? 'bg-palette-900 text-white shadow-xs dark:bg-palette-200 dark:text-palette-950'
                          : 'border border-palette-200/70 bg-white/70 text-palette-900 hover:bg-palette-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                      }`}
                    >
                      {t('dashboard.filter.quarterOption', { quarter: q })}
                    </button>
                  )
                })}
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                  {t('dashboard.filter.selectYearLabel')}
                </span>
                <GlassSelect<string>
                  ariaLabel={t('dashboard.filter.selectYearLabel')}
                  className="glass-select-trigger--compact w-full"
                  menuClassName="hover-scrollbar glass-select-menu--compact !z-[80]"
                  value={String(draftYear)}
                  onChange={(val) => setDraftYear(Number(val))}
                  options={yearOptions}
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
                onClick={() => {
                  onApply(draftQuarter, draftYear)
                  setIsOpen(false)
                }}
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
