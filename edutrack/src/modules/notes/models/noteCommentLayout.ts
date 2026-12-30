export interface CommentCardBox {
  id: string
  wanted: number
  height: number
}

export const COMMENT_CARD_GAP = 8

export const layoutCommentCards = (cards: readonly CommentCardBox[], activeId: string | null): Record<string, number> => {
  const tops: number[] = []
  const pushDown = (first: number) => {
    for (let index = first; index < cards.length; index += 1) {
      const previous = index > 0 ? tops[index - 1]! + cards[index - 1]!.height + COMMENT_CARD_GAP : 0
      tops[index] = Math.max(cards[index]!.wanted, previous, 0)
    }
  }
  pushDown(0)

  const active = cards.findIndex((card) => card.id === activeId)
  if (active > 0) {
    const needed = cards.slice(0, active).reduce((total, card) => total + card.height + COMMENT_CARD_GAP, 0)
    tops[active] = Math.max(cards[active]!.wanted, needed)
    for (let index = active - 1; index >= 0; index -= 1) {
      tops[index] = Math.min(tops[index]!, tops[index + 1]! - cards[index]!.height - COMMENT_CARD_GAP)
    }
    pushDown(active + 1)
  }
  return Object.fromEntries(cards.map((card, index) => [card.id, Math.round(tops[index]!)]))
}
