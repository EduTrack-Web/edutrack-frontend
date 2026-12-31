import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'

import { computeAnchoredMenuStyle, isTypingInside, type AnchoredMenuStyle } from '@/shared/utils/floatingPopover'

interface AnchoredPopoverProps {
  anchorRef: RefObject<HTMLElement | null>
  ariaLabel: string
  children: ReactNode
  width: number
  onClose: (byEscape: boolean) => void
}

export function AnchoredPopover({ anchorRef, ariaLabel, children, width, onClose }: AnchoredPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<AnchoredMenuStyle | null>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])

  const place = useCallback(() => {
    const rect = anchorRef.current?.getBoundingClientRect()
    if (!rect) return
    setStyle({
      ...computeAnchoredMenuStyle(rect, popoverRef.current, { minWidth: width, maxWidth: width, maxHeight: 380 }),
      width: Math.min(width, window.innerWidth - 24),
    })
  }, [anchorRef, width])

  useLayoutEffect(() => {
    const frame = window.requestAnimationFrame(place)
    return () => window.cancelAnimationFrame(frame)
  }, [place])

  useEffect(() => {
    const isInside = (target: EventTarget | null) => target instanceof Node && Boolean(popoverRef.current?.contains(target))
    const handleOutside = (event: PointerEvent) => {
      if (!isInside(event.target) && !anchorRef.current?.contains(event.target as Node)) onCloseRef.current(false)
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      const anchor = anchorRef.current
      const field = anchor instanceof HTMLButtonElement ? anchor : anchor?.querySelector('input')
      field?.focus()
      onCloseRef.current(true)
    }
    const handleScroll = (event: Event) => {
      if (isInside(event.target)) return
      if (isTypingInside(popoverRef.current)) place()
      else onCloseRef.current(false)
    }
    document.addEventListener('pointerdown', handleOutside, true)
    document.addEventListener('keydown', handleEscape, true)
    window.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('pointerdown', handleOutside, true)
      document.removeEventListener('keydown', handleEscape, true)
      window.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', place)
    }
  }, [anchorRef, place])

  return createPortal(
    <div
      aria-label={ariaLabel}
      className="auto-hide-scrollbar fixed z-[130] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-xl dark:border-[#213352] dark:bg-[#0d182b] dark:text-white"
      data-anchored-popover="true"
      ref={popoverRef}
      role="dialog"
      style={style
        ? { left: style.left, top: style.top, width: style.width, maxHeight: style.maxHeight }
        : { left: 0, top: 0, width, visibility: 'hidden' }}
    >
      {children}
    </div>,
    document.body,
  )
}
