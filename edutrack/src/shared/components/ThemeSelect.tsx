import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

import { computeAnchoredMenuStyle, type AnchoredMenuStyle } from '@/shared/utils/floatingPopover'

export interface ThemeSelectOption<T extends string = string> {
  value: T
  label: string
}

interface ThemeSelectProps<T extends string = string> {
  id?: string
  ariaLabel?: string
  ariaDescribedBy?: string
  ariaInvalid?: boolean
  value: T
  options: ReadonlyArray<ThemeSelectOption<T>>
  disabled?: boolean
  size?: 'compact' | 'default'
  align?: 'auto' | 'left' | 'right'
  className?: string
  menuClassName?: string
  onChange: (value: T) => void
}

export function ThemeSelect<T extends string = string>({
  id,
  ariaLabel,
  ariaDescribedBy,
  ariaInvalid,
  value,
  options,
  disabled = false,
  size = 'compact',
  align,
  className = '',
  menuClassName = '',
  onChange,
}: ThemeSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  const [menuStyle, setMenuStyle] = useState<AnchoredMenuStyle>({
    left: 12,
    top: 12,
    width: 148,
    maxHeight: 240,
  })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const selectedOption = options.find((opt) => opt.value === value) ?? options[0]

  const updatePosition = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    const style = computeAnchoredMenuStyle(rect, menuRef.current, {
      align: align ?? (size === 'compact' ? 'right' : 'left'),
      minWidth: size === 'compact' ? Math.max(rect.width, 136) : rect.width,
      maxWidth: size === 'default' ? rect.width : 260,
      maxHeight: 240,
      margin: 12,
      gap: 4,
    })
    setMenuStyle(style)
  }, [align, size])

  useLayoutEffect(() => {
    if (!isOpen) return
    const raf = window.requestAnimationFrame(updatePosition)
    return () => window.cancelAnimationFrame(raf)
  }, [isOpen, options.length, updatePosition])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!buttonRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setIsOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    const handleViewport = (event?: Event) => {
      if (event && event.target instanceof Node && menuRef.current?.contains(event.target)) return
      setIsOpen(false)
    }
    document.addEventListener('pointerdown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    window.addEventListener('resize', handleViewport)
    window.addEventListener('scroll', handleViewport, true)
    return () => {
      document.removeEventListener('pointerdown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
      window.removeEventListener('resize', handleViewport)
      window.removeEventListener('scroll', handleViewport, true)
    }
  }, [isOpen])

  const toggleMenu = () => {
    if (disabled) return
    if (isOpen) {
      setIsOpen(false)
      return
    }
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect) {
      setMenuStyle(computeAnchoredMenuStyle(rect, null, {
        align: align ?? (size === 'compact' ? 'right' : 'left'),
        minWidth: size === 'compact' ? Math.max(rect.width, 136) : rect.width,
        maxWidth: size === 'default' ? rect.width : 260,
        maxHeight: 240,
        margin: 12,
        gap: 4,
      }))
    }
    setIsOpen(true)
  }

  const triggerClasses = size === 'compact'
    ? 'inline-flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#052659] transition hover:border-blue-400 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-default disabled:opacity-65 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:border-palette-500'
    : 'mt-2 flex w-full items-center justify-between gap-2 rounded-2xl border border-palette-200/80 bg-white/70 px-4 py-3 text-left text-sm font-medium text-slate-800 transition outline-none hover:border-palette-500 focus-visible:border-palette-700 focus-visible:ring-4 focus-visible:ring-palette-200/40 disabled:cursor-default disabled:opacity-65 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:border-[#3382f4]'

  return (
    <>
      <button
        aria-describedby={ariaDescribedBy}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-invalid={ariaInvalid}
        aria-label={ariaLabel}
        className={`${triggerClasses} ${className}`}
        disabled={disabled}
        id={id}
        onClick={toggleMenu}
        ref={buttonRef}
        type="button"
      >
        <span className="truncate">{selectedOption?.label ?? ''}</span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-slate-500 transition-transform dark:text-white/60 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && createPortal(
        <div
          aria-label={ariaLabel}
          className={`auto-hide-scrollbar fixed z-[120] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-[#213352] dark:bg-[#0d182b] ${menuClassName}`}
          ref={menuRef}
          role="listbox"
          style={{
            left: menuStyle.left,
            top: menuStyle.top,
            width: menuStyle.width,
            maxHeight: menuStyle.maxHeight,
          }}
        >
          {options.map((opt) => {
            const active = opt.value === value
            return (
              <button
                aria-selected={active}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                  size === 'compact' ? 'text-xs' : 'text-sm'
                } ${
                  active
                    ? 'bg-blue-50 font-bold text-[#052659] dark:bg-[#3382f4]/20 dark:text-[#93C5FD]'
                    : 'font-medium text-slate-700 hover:bg-slate-100 dark:text-white/85 dark:hover:bg-white/10'
                }`}
                key={opt.value}
                onClick={() => {
                  setIsOpen(false)
                  if (opt.value !== value) onChange(opt.value)
                }}
                role="option"
                type="button"
              >
                <span className="truncate">{opt.label}</span>
                {active && (
                  <Check aria-hidden="true" className="size-3.5 shrink-0 text-blue-600 dark:text-[#60A5FA]" />
                )}
              </button>
            )
          })}
        </div>,
        document.body,
      )}
    </>
  )
}
