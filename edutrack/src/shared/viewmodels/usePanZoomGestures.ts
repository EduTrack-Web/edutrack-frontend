import { useEffect, useEffectEvent, type RefObject } from 'react'

interface PanZoomHandlers {
  onPan: (dx: number, dy: number) => void
  onZoom: (factor: number) => void
}

export function usePanZoomGestures(targetRef: RefObject<HTMLElement | null>, handlers: PanZoomHandlers) {
  const pan = useEffectEvent(handlers.onPan)
  const zoom = useEffectEvent(handlers.onZoom)

  useEffect(() => {
    const target = targetRef.current
    if (!target) return undefined
    const pointers = new Map<string, { x: number; y: number }>()
    const spread = () => {
      const [first, second] = [...pointers.values()]
      return first && second ? Math.hypot(first.x - second.x, first.y - second.y) : 0
    }

    const handleDown = (event: PointerEvent) => {
      if (event.button !== 0 || (event.target as HTMLElement).closest('button, a')) return
      target.setPointerCapture(event.pointerId)
      pointers.set(String(event.pointerId), { x: event.clientX, y: event.clientY })
    }
    const handleMove = (event: PointerEvent) => {
      const key = String(event.pointerId)
      const last = pointers.get(key)
      if (!last) return
      const before = spread()
      pointers.set(key, { x: event.clientX, y: event.clientY })
      const after = spread()
      if (before > 0 && after > 0) zoom(after / before)
      pan((event.clientX - last.x) / pointers.size, (event.clientY - last.y) / pointers.size)
    }
    const handleUp = (event: PointerEvent) => { pointers.delete(String(event.pointerId)) }
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      zoom(Math.exp(-event.deltaY / 400))
    }

    target.addEventListener('pointerdown', handleDown)
    target.addEventListener('pointermove', handleMove)
    target.addEventListener('pointerup', handleUp)
    target.addEventListener('pointercancel', handleUp)
    target.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      target.removeEventListener('pointerdown', handleDown)
      target.removeEventListener('pointermove', handleMove)
      target.removeEventListener('pointerup', handleUp)
      target.removeEventListener('pointercancel', handleUp)
      target.removeEventListener('wheel', handleWheel)
    }
  }, [targetRef])
}
