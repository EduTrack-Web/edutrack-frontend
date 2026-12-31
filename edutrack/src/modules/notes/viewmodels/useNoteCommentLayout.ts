import type { Editor } from '@tiptap/react'
import { useEffect, useRef, useState, type RefObject } from 'react'

import { layoutCommentCards } from '@/modules/notes/models/noteCommentLayout'

export interface CommentRailItem {
  id: string
  from: number
}

interface RailLayout {
  tops: Record<string, number>
  height: number
}

const EMPTY_LAYOUT: RailLayout = { tops: {}, height: 0 }

export function useNoteCommentLayout(
  editor: Editor | null,
  railRef: RefObject<HTMLElement | null>,
  items: readonly CommentRailItem[],
  activeId: string | null,
): RailLayout {
  const [layout, setLayout] = useState<RailLayout>(EMPTY_LAYOUT)
  const itemsRef = useRef({ items, activeId })
  const refreshRef = useRef<() => void>(() => undefined)

  useEffect(() => {
    itemsRef.current = { items, activeId }
    refreshRef.current()
  }, [activeId, items])

  useEffect(() => {
    const rail = railRef.current
    if (!editor || !rail) return undefined
    let frame = 0
    const cardOf = (id: string) => rail.querySelector<HTMLElement>(`[data-comment-card="${id}"]`)
    const measure = () => {
      if (editor.isDestroyed) return
      const railTop = rail.getBoundingClientRect().top
      const size = editor.state.doc.content.size
      const boxes = itemsRef.current.items.map(({ id, from }) => ({
        id,
        wanted: editor.view.coordsAtPos(Math.min(from, size), 1).top - railTop - 6,
        height: cardOf(id)?.offsetHeight ?? 0,
      }))
      const tops = layoutCommentCards(boxes, itemsRef.current.activeId)
      const height = Math.max(0, ...boxes.map((box) => tops[box.id]! + box.height))
      setLayout((current) => (
        current.height === height && boxes.length === Object.keys(current.tops).length
          && boxes.every((box) => current.tops[box.id] === tops[box.id])
          ? current
          : { tops, height }
      ))
    }
    const observer = new ResizeObserver(() => refreshRef.current())
    const refresh = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        rail.querySelectorAll('[data-comment-card]').forEach((card) => observer.observe(card))
        measure()
      })
    }
    refreshRef.current = refresh
    const { dom } = editor.view
    observer.observe(dom)
    if (rail.parentElement?.parentElement) {
      for (const panel of rail.parentElement.parentElement.children) observer.observe(panel)
    }
    editor.on('transaction', refresh)
    refresh()
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      editor.off('transaction', refresh)
      refreshRef.current = () => undefined
    }
  }, [editor, railRef])

  return layout
}
