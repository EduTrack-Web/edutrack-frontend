import { useRef, useState } from 'react'

import type { InterfaceLanguage } from '@/modules/i18n/models/i18n.types'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface LocalizedDateInputProps {
  value: string
  onChange: (isoDate: string) => void
  disabled?: boolean
  'aria-label'?: string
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
  'aria-label': ariaLabel,
  className = '',
  min,
  max,
}: LocalizedDateInputProps) {
  const { language } = useTranslation()
  const nativePickerRef = useRef<HTMLInputElement>(null)
  const [draftText, setDraftText] = useState('')
  const [isFocused, setIsFocused] = useState(false)

  const placeholder = language === 'VI' ? 'DD/MM/YYYY' : 'MM/DD/YYYY'

  const openNativePicker = () => {
    if (disabled) return
    const input = nativePickerRef.current
    if (!input) return
    const withPicker = input as HTMLInputElement & { showPicker?: () => void }
    if (typeof withPicker.showPicker === 'function') {
      try {
        withPicker.showPicker()
        return
      } catch {
        // Fallback below when showPicker is blocked by browser gesture rules
      }
    }
    input.focus()
    input.click()
  }

  const handleTextChange = (raw: string) => {
    setDraftText(raw)
    const parsed = parseLocalizedToIso(raw, language)
    if (parsed) {
      onChange(parsed)
    }
  }

  const handleBlur = () => {
    setIsFocused(false)
    const parsed = parseLocalizedToIso(draftText, language)
    if (parsed) {
      onChange(parsed)
      setDraftText(formatIsoToLocalized(parsed, language))
    } else {
      setDraftText(formatIsoToLocalized(value, language))
    }
  }

  return (
    <div className={`relative flex items-center ${className}`}>
      <input
        aria-label={ariaLabel}
        className="w-full min-w-0 bg-transparent pr-6 text-inherit outline-hidden disabled:cursor-default"
        disabled={disabled}
        inputMode="numeric"
        onBlur={handleBlur}
        onChange={(e) => handleTextChange(e.target.value)}
        onFocus={() => {
          setDraftText(formatIsoToLocalized(value, language))
          setIsFocused(true)
        }}
        placeholder={placeholder}
        type="text"
        value={isFocused ? draftText : formatIsoToLocalized(value, language)}
      />
      <button
        aria-label={ariaLabel}
        className="absolute right-1.5 flex size-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 disabled:pointer-events-none disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
        disabled={disabled}
        onClick={openNativePicker}
        tabIndex={-1}
        type="button"
      >
        <Icon className="size-3.5" name="calendar" />
      </button>
      <input
        ref={nativePickerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-0 opacity-0"
        disabled={disabled}
        max={max}
        min={min}
        onChange={(e) => {
          if (e.target.value) {
            onChange(e.target.value)
            setDraftText(formatIsoToLocalized(e.target.value, language))
          }
        }}
        tabIndex={-1}
        type="date"
        value={value}
      />
    </div>
  )
}
