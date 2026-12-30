export interface AnchoredMenuStyle {
  left: number
  top: number
  width?: number
  minWidth?: number
  maxHeight: number
}

interface ComputeAnchoredMenuOptions {
  align?: 'auto' | 'left' | 'right'
  preferPlacement?: 'bottom' | 'top'
  minWidth?: number
  maxWidth?: number
  maxHeight?: number
  margin?: number
  gap?: number
}

// Bàn phím ảo làm trang cuộn hoặc đổi cỡ, không được coi là người dùng rời khỏi menu
export const isTypingInside = (container: HTMLElement | null): boolean =>
  document.activeElement instanceof HTMLInputElement
  && document.activeElement.type !== 'range'
  && Boolean(container?.contains(document.activeElement))

export const computeAnchoredMenuStyle = (
  anchorRect: DOMRect,
  menuEl: HTMLElement | null,
  options: ComputeAnchoredMenuOptions = {},
): AnchoredMenuStyle => {
  const {
    align = 'auto',
    preferPlacement = 'bottom',
    minWidth = anchorRect.width,
    maxWidth = 320,
    maxHeight = 260,
    margin = 12,
    gap = 6,
  } = options

  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const availableWidth = Math.max(140, viewportWidth - margin * 2)
  const measuredWidth = menuEl?.scrollWidth ?? minWidth
  const width = Math.min(Math.max(anchorRect.width, minWidth, measuredWidth), maxWidth, availableWidth)

  const resolvedAlign = align === 'auto'
    ? (anchorRect.left > viewportWidth * 0.45 || anchorRect.left + width > viewportWidth - margin ? 'right' : 'left')
    : align

  let left = resolvedAlign === 'right' ? anchorRect.right - width : anchorRect.left
  left = Math.max(margin, Math.min(left, viewportWidth - width - margin))

  const spaceBelow = Math.max(0, viewportHeight - anchorRect.bottom - margin - gap)
  const spaceAbove = Math.max(0, anchorRect.top - margin - gap)
  const measuredHeight = menuEl?.scrollHeight ?? 160
  const cappedHeight = Math.min(measuredHeight, maxHeight)

  const openBelow = preferPlacement === 'bottom'
    ? (spaceBelow >= cappedHeight || spaceBelow >= spaceAbove)
    : (spaceAbove < cappedHeight && spaceBelow > spaceAbove)

  if (openBelow) {
    const allowedHeight = Math.min(maxHeight, Math.max(84, spaceBelow))
    const actualUsed = Math.min(measuredHeight, allowedHeight)
    const top = Math.min(anchorRect.bottom + gap, Math.max(margin, viewportHeight - margin - actualUsed))
    return { left, top, width, maxHeight: allowedHeight }
  }

  const allowedHeight = Math.min(maxHeight, Math.max(84, spaceAbove))
  const actualUsed = Math.min(measuredHeight, allowedHeight)
  const top = Math.max(margin, anchorRect.top - gap - actualUsed)
  return { left, top, width, maxHeight: allowedHeight }
}
