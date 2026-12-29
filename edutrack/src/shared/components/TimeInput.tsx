import { useEffect, useRef, useState } from 'react'
import { Clock } from 'lucide-react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { AnchoredPopover } from '@/shared/components/AnchoredPopover'
import { parseTimeInput } from '@/shared/utils/calendarGrid'

interface TimeInputProps {
  value: string
  onChange: (time: string) => void
  disabled?: boolean
  'aria-label'?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
  className?: string
}

const pad2 = (value: number): string => String(value).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, index) => pad2(index))
const MINUTES = Array.from({ length: 12 }, (_, index) => pad2(index * 5))

function TimeColumn({ label, options, selected, onSelect }: {
  label: string
  options: readonly string[]
  selected: string
  onSelect: (value: string) => void
}) {
  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const list = listRef.current
    const active = list?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (list && active) list.scrollTop = active.offsetTop - list.clientHeight / 2 + active.clientHeight / 2
  }, [])

  return (
    <div className="min-w-0 flex-1">
      <p className="mb-1 text-center text-[11px] font-bold text-slate-500 dark:text-slate-400">{label}</p>
      <div aria-label={label} className="auto-hide-scrollbar relative h-48 space-y-0.5 overflow-y-auto" ref={listRef} role="listbox">
        {options.map((option) => (
          <button
            aria-selected={option === selected}
            className={`grid h-8 w-full place-items-center rounded-lg text-xs tabular-nums transition ${
              option === selected
                ? 'bg-palette-900 font-bold text-white dark:bg-palette-200 dark:text-palette-950'
                : 'font-semibold text-palette-950 hover:bg-palette-100 dark:text-slate-100 dark:hover:bg-white/10'
            }`}
            key={option}
            onClick={() => onSelect(option)}
            role="option"
            type="button"
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}

export function TimeInput({
  value,
  onChange,
  disabled = false,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  className = '',
}: TimeInputProps) {
  const { t } = useTranslation()
  const rootRef = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [hour = '00', minute = '00'] = (value || '00:00').split(':')
  const minutes = MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort()

  const commitDraft = () => {
    const parsed = draft === null ? null : parseTimeInput(draft, true)
    if (parsed && parsed !== value) onChange(parsed)
    setDraft(null)
  }

  return (
    <div className={`relative flex items-center ${className}`} ref={rootRef}>
      <input
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-label={ariaLabel}
        autoComplete="off"
        className="w-full min-w-0 bg-transparent pr-6 text-inherit tabular-nums outline-hidden disabled:cursor-default"
        disabled={disabled}
        inputMode="numeric"
        maxLength={5}
        onBlur={commitDraft}
        onChange={(event) => {
          setDraft(event.target.value)
          const parsed = parseTimeInput(event.target.value)
          if (parsed) onChange(parsed)
        }}
        onFocus={() => setDraft(value)}
        placeholder="HH:MM"
        type="text"
        value={draft ?? value}
      />
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={t('common.picker.openClock')}
        className="absolute right-0.5 grid size-7 place-items-center rounded-md text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:pointer-events-none disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
        disabled={disabled}
        onClick={() => { setDraft(null); setIsOpen((current) => !current) }}
        type="button"
      >
        <Clock aria-hidden="true" className="size-3.5" />
      </button>
      {isOpen && !disabled && (
        <AnchoredPopover anchorRef={rootRef} ariaLabel={t('common.picker.clock')} onClose={() => setIsOpen(false)} width={176}>
          <div className="flex gap-2">
            <TimeColumn label={t('common.picker.hour')} onSelect={(next) => onChange(`${next}:${minute}`)} options={HOURS} selected={hour} />
            <TimeColumn
              label={t('common.picker.minute')}
              onSelect={(next) => {
                onChange(`${hour}:${next}`)
                setIsOpen(false)
              }}
              options={minutes}
              selected={minute}
            />
          </div>
        </AnchoredPopover>
      )}
    </div>
  )
}
