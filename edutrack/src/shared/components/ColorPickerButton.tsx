import { useRef, useState, type ReactNode } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { AnchoredPopover } from '@/shared/components/AnchoredPopover'
import { hexToHsl, hslToHex, isHexColor, type HslColor } from '@/shared/utils/hslColor'

interface ColorPickerButtonProps {
  ariaLabel: string
  value: string
  onChange: (hex: string) => void
  onEscape?: () => void
  children?: ReactNode
  className?: string
  disabled?: boolean
}

export function ColorPanel({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const { t } = useTranslation()
  const [color, setColor] = useState<HslColor>(() => hexToHsl(value))
  const [hexDraft, setHexDraft] = useState(() => (isHexColor(value) ? value : hslToHex(hexToHsl(value))))
  const { hue, saturation, lightness } = color

  const update = (part: Partial<HslColor>) => {
    const next = { ...color, ...part }
    const hex = hslToHex(next)
    setColor(next)
    setHexDraft(hex)
    onChange(hex)
  }
  const sliders = [
    { key: 'hue', label: t('common.color.hue'), max: 359, track: 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)' },
    { key: 'saturation', label: t('common.color.saturation'), max: 100, track: `linear-gradient(90deg,hsl(${hue} 0% ${lightness}%),hsl(${hue} 100% ${lightness}%))` },
    { key: 'lightness', label: t('common.color.lightness'), max: 100, track: `linear-gradient(90deg,#000,hsl(${hue} ${saturation}% 50%),#fff)` },
  ] as const

  return (
    <div className="space-y-3">
      {sliders.map((slider) => (
        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300" key={slider.key}>
          {slider.label}
          <input
            className="color-slider mt-1"
            max={slider.max}
            min={0}
            onChange={(event) => update({ [slider.key]: Number(event.target.value) })}
            style={{ background: slider.track }}
            type="range"
            value={color[slider.key]}
          />
        </label>
      ))}
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="size-9 shrink-0 rounded-lg border border-slate-200 dark:border-white/15" style={{ backgroundColor: hslToHex(color) }} />
        <input
          aria-label={t('common.color.hex')}
          className="min-h-9 w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm font-semibold uppercase outline-none focus:border-palette-700 dark:border-white/15 dark:bg-white/5"
          maxLength={7}
          onBlur={() => setHexDraft(hslToHex(color))}
          onChange={(event) => {
            const hex = event.target.value.trim().toLowerCase()
            setHexDraft(hex)
            if (!isHexColor(hex)) return
            setColor(hexToHsl(hex))
            onChange(hex)
          }}
          value={hexDraft}
        />
      </div>
    </div>
  )
}

export function ColorPickerButton({ ariaLabel, value, onChange, onEscape, children, className = '', disabled = false }: ColorPickerButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={ariaLabel}
        className={className}
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
        ref={buttonRef}
        title={ariaLabel}
        type="button"
      >
        {children}
      </button>
      {isOpen && !disabled && (
        <AnchoredPopover anchorRef={buttonRef} ariaLabel={ariaLabel} onClose={(byEscape) => { setIsOpen(false); if (byEscape) onEscape?.() }} width={232}>
          <ColorPanel onChange={onChange} value={value} />
        </AnchoredPopover>
      )}
    </>
  )
}
