import { useRef, useState } from 'react'

import { formatIsoDateDisplay } from '@/modules/dashboard/models/dashboardHelpers'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { AnchoredPopover } from '@/shared/components/AnchoredPopover'
import { CalendarMenu } from '@/shared/components/CalendarMenu'
import { Icon } from '@/shared/components/Icon'

interface GlassDatePickerProps {
  ariaLabel: string
  value: string
  onChange: (value: string) => void
  className?: string
}

export function GlassDatePicker({ ariaLabel, value, onChange, className = '' }: GlassDatePickerProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const displayValue = formatIsoDateDisplay(value)

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => setIsOpen((current) => !current)}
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
      {isOpen && (
        <AnchoredPopover anchorRef={triggerRef} ariaLabel={ariaLabel} onClose={() => setIsOpen(false)} width={280}>
          <CalendarMenu
            allowEmpty
            onSelect={(date) => {
              onChange(date)
              setIsOpen(false)
            }}
            value={value}
          />
        </AnchoredPopover>
      )}
    </>
  )
}
