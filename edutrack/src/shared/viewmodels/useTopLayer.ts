import { useEffect, useEffectEvent, type RefObject } from 'react'

// Keeps Escape and focus inside the dialog on top, so the panel below stays open.
export function useTopLayer(
  dialogRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  onKey?: (event: KeyboardEvent) => void,
) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopImmediatePropagation()
      onClose()
      return
    }
    onKey?.(event)
  })

  useEffect(() => {
    const previous = document.activeElement
    dialogRef.current?.focus()
    const listener = (event: KeyboardEvent) => handleKey(event)
    window.addEventListener('keydown', listener, true)
    return () => {
      window.removeEventListener('keydown', listener, true)
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [dialogRef])
}
