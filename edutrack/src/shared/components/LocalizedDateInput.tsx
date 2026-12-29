import { useRef, useState } from 'react'

import type { InterfaceLanguage } from '@/modules/i18n/models/i18n.types'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { AnchoredPopover } from '@/shared/components/AnchoredPopover'
import { CalendarMenu } from '@/shared/components/CalendarMenu'
import { Icon } from '@/shared/components/Icon'

interface LocalizedDateInputProps {
  value: string
  onChange: (isoDate: string) => void
  disabled?: boolean
  id?: string
  allowEmpty?: boolean
  'aria-label'?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  className?: string
  min?: string
  max?: string
}

const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/
const DISPLAY_DATE_REGEX = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/

const formatIsoToLocalized = (isoDate: string, language: InterfaceLanguage): string => {
  const match = ISO_DATE_REGEX.exec(isoDate.trim())
  if (!match) return ''
  const [, yyyy, mm, dd] = match
  return language === 'VI' ? `${dd}/${mm}/${yyyy}` : `${mm}/${dd}/${yyyy}`
}

const parseLocalizedToIso = (displayValue: string, language: InterfaceLanguage): string | null => {
  const match = DISPLAY_DATE_REGEX.exec(displayValue.trim())
  if (!match) return null
  const first = Number(match[1])
  const second = Number(match[2])
  const year = Number(match[3])
  const month = language === 'VI' ? second : first
  const day = language === 'VI' ? first : second

  if (month < 1 || month > 12 || day < 1 || day > 31 || year < 1900 || year > 2100) {
    return null
  }
  const probe = new Date(Date.UTC(year, month - 1, day))
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function LocalizedDateInput({
  value,
  onChange,
  disabled = false,
  id,
  allowEmpty = false,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  className = '',
  min,
  max,
}: LocalizedDateInputProps) {
  const { language, t } = useTranslation()
  const rootRef = useRef<HTMLDivElement>(null)
  const [draftText, setDraftText] = useState('')
  const [isFocused, setIsFocused] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  const handleTextChange = (raw: string) => {
    setDraftText(raw)
    const parsed = parseLocalizedToIso(raw, language)
    if (parsed) onChange(parsed)
    else if (allowEmpty && !raw.trim()) onChange('')
  }

  return (
    <div className={`relative flex items-center ${className}`} ref={rootRef}>
      <input
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-label={ariaLabel}
        autoComplete="off"
        className="w-full min-w-0 bg-transparent pr-7 text-inherit tabular-nums outline-hidden disabled:cursor-default"
        disabled={disabled}
        id={id}
        inputMode="numeric"
        onBlur={() => setIsFocused(false)}
        onChange={(event) => handleTextChange(event.target.value)}
        onFocus={() => {
          setDraftText(formatIsoToLocalized(value, language))
          setIsFocused(true)
        }}
        placeholder={language === 'VI' ? 'DD/MM/YYYY' : 'MM/DD/YYYY'}
        type="text"
        value={isFocused ? draftText : formatIsoToLocalized(value, language)}
      />
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t('common.picker.openCalendar')}
        className="absolute right-1 grid size-7 place-items-center rounded-md text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:pointer-events-none disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
        type="button"
      >
        <Icon className="size-3.5" name="calendar" />
      </button>
      {isOpen && !disabled && (
        <AnchoredPopover anchorRef={rootRef} ariaLabel={t('common.picker.calendar')} onClose={() => setIsOpen(false)} width={280}>
          <CalendarMenu
            allowEmpty={allowEmpty}
            max={max}
            min={min}
            onSelect={(date) => {
              onChange(date)
              setDraftText(formatIsoToLocalized(date, language))
              setIsOpen(false)
            }}
            value={value}
          />
        </AnchoredPopover>
      )}
    </div>
  )
}
