import { useEffect, useRef } from 'react'

interface ScrollPositionSnapshot {
  top: number
  left: number
}

const HIDE_DELAY_MS = 850
const MIN_THUMB_SIZE_PX = 28
const TRACK_INSET_PX = 6

/**
 * Floating zero-gutter scrollbar overlay.
 * Renders thin translucent scroll indicators above scrolled areas only while scrolling,
 * without reserving native scrollbar gutters so left/right padding stay identical.
 */
export function OverlayScrollbarIndicator() {
  const verticalThumbRef = useRef<HTMLDivElement | null>(null)
  const horizontalThumbRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const previousPositions = new WeakMap<object, ScrollPositionSnapshot>()
    let verticalHideTimer: number | undefined
    let horizontalHideTimer: number | undefined

    const showVerticalThumb = (
      trackTop: number,
      trackHeight: number,
      trackRight: number,
      scrollTop: number,
      scrollHeight: number,
      clientHeight: number,
    ) => {
      const thumb = verticalThumbRef.current
      if (!thumb || trackHeight < MIN_THUMB_SIZE_PX || scrollHeight <= clientHeight + 2) return

      const ratio = clientHeight / scrollHeight
      const thumbHeight = Math.min(trackHeight, Math.max(MIN_THUMB_SIZE_PX, trackHeight * ratio))
      const maxScroll = Math.max(1, scrollHeight - clientHeight)
      const progress = Math.min(1, Math.max(0, scrollTop / maxScroll))
      const thumbTop = trackTop + progress * (trackHeight - thumbHeight)
      const thumbLeft = Math.min(window.innerWidth - 6, Math.max(2, trackRight - 4))

      thumb.style.left = `${thumbLeft}px`
      thumb.style.top = `${thumbTop}px`
      thumb.style.height = `${thumbHeight}px`
      thumb.style.opacity = '1'

      if (verticalHideTimer !== undefined) {
        window.clearTimeout(verticalHideTimer)
      }
      verticalHideTimer = window.setTimeout(() => {
        if (verticalThumbRef.current) {
          verticalThumbRef.current.style.opacity = '0'
        }
      }, HIDE_DELAY_MS)
    }

    const showHorizontalThumb = (
      trackLeft: number,
      trackWidth: number,
      trackBottom: number,
      scrollLeft: number,
      scrollWidth: number,
      clientWidth: number,
    ) => {
      const thumb = horizontalThumbRef.current
      if (!thumb || trackWidth < MIN_THUMB_SIZE_PX || scrollWidth <= clientWidth + 2) return

      const ratio = clientWidth / scrollWidth
      const thumbWidth = Math.min(trackWidth, Math.max(MIN_THUMB_SIZE_PX, trackWidth * ratio))
      const maxScroll = Math.max(1, scrollWidth - clientWidth)
      const progress = Math.min(1, Math.max(0, scrollLeft / maxScroll))
      const thumbLeft = trackLeft + progress * (trackWidth - thumbWidth)
      const thumbTop = Math.min(window.innerHeight - 6, Math.max(2, trackBottom - 4))

      thumb.style.left = `${thumbLeft}px`
      thumb.style.top = `${thumbTop}px`
      thumb.style.width = `${thumbWidth}px`
      thumb.style.opacity = '1'

      if (horizontalHideTimer !== undefined) {
        window.clearTimeout(horizontalHideTimer)
      }
      horizontalHideTimer = window.setTimeout(() => {
        if (horizontalThumbRef.current) {
          horizontalThumbRef.current.style.opacity = '0'
        }
      }, HIDE_DELAY_MS)
    }

    const handleScrollCapture = (event: Event) => {
      const rawTarget = event.target
      const isDocumentScroll =
        rawTarget === document || rawTarget === document.documentElement || rawTarget === document.body

      if (isDocumentScroll) {
        const scrollTop = window.scrollY || document.documentElement.scrollTop || 0
        const scrollLeft = window.scrollX || document.documentElement.scrollLeft || 0
        const scrollHeight = Math.max(
          document.documentElement.scrollHeight,
          document.body?.scrollHeight ?? 0,
        )
        const scrollWidth = Math.max(
          document.documentElement.scrollWidth,
          document.body?.scrollWidth ?? 0,
        )
        const clientHeight = window.innerHeight
        const clientWidth = window.innerWidth
        const prev = previousPositions.get(document)
        const verticalChanged = !prev || prev.top !== scrollTop
        const horizontalChanged = prev ? prev.left !== scrollLeft : scrollLeft > 0
        previousPositions.set(document, { top: scrollTop, left: scrollLeft })

        if (verticalChanged) {
          showVerticalThumb(
            TRACK_INSET_PX,
            clientHeight - TRACK_INSET_PX * 2,
            clientWidth - 2,
            scrollTop,
            scrollHeight,
            clientHeight,
          )
        }
        if (horizontalChanged) {
          showHorizontalThumb(
            TRACK_INSET_PX,
            clientWidth - TRACK_INSET_PX * 2,
            clientHeight - 2,
            scrollLeft,
            scrollWidth,
            clientWidth,
          )
        }
        return
      }

      if (!(rawTarget instanceof HTMLElement) || !rawTarget.isConnected) return

      const rect = rawTarget.getBoundingClientRect()
      if (rect.width < 24 || rect.height < 24) return

      const prev = previousPositions.get(rawTarget)
      const scrollTop = rawTarget.scrollTop
      const scrollLeft = rawTarget.scrollLeft
      const verticalChanged = !prev || prev.top !== scrollTop
      const horizontalChanged = prev ? prev.left !== scrollLeft : scrollLeft > 0
      previousPositions.set(rawTarget, { top: scrollTop, left: scrollLeft })

      if (verticalChanged) {
        const trackTop = Math.max(4, rect.top + TRACK_INSET_PX)
        const trackBottom = Math.min(window.innerHeight - 4, rect.bottom - TRACK_INSET_PX)
        showVerticalThumb(
          trackTop,
          trackBottom - trackTop,
          rect.right - 2,
          scrollTop,
          rawTarget.scrollHeight,
          rawTarget.clientHeight,
        )
      }

      if (horizontalChanged) {
        const trackLeft = Math.max(4, rect.left + TRACK_INSET_PX)
        const trackRight = Math.min(window.innerWidth - 4, rect.right - TRACK_INSET_PX)
        showHorizontalThumb(
          trackLeft,
          trackRight - trackLeft,
          rect.bottom - 2,
          scrollLeft,
          rawTarget.scrollWidth,
          rawTarget.clientWidth,
        )
      }
    }

    document.addEventListener('scroll', handleScrollCapture, { capture: true, passive: true })
    return () => {
      document.removeEventListener('scroll', handleScrollCapture, { capture: true })
      if (verticalHideTimer !== undefined) window.clearTimeout(verticalHideTimer)
      if (horizontalHideTimer !== undefined) window.clearTimeout(horizontalHideTimer)
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[120]">
      <div
        className="fixed w-1 rounded-full bg-slate-500/50 opacity-0 transition-opacity duration-200 dark:bg-white/35"
        ref={verticalThumbRef}
      />
      <div
        className="fixed h-1 rounded-full bg-slate-500/50 opacity-0 transition-opacity duration-200 dark:bg-white/35"
        ref={horizontalThumbRef}
      />
    </div>
  )
}
