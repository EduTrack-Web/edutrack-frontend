import { useMemo, type ReactNode } from 'react'

import { distributeNotesIntoColumns } from '@/modules/notes/models/noteLayout'
import type { NoteListItem } from '@/modules/notes/models/notes.types'

interface NoteMasonryProps {
  notes: NoteListItem[]
  columnCount: number
  cardHeights: Readonly<Record<string, number>>
  renderCard: (note: NoteListItem) => ReactNode
}

export function NoteMasonry({ notes, columnCount, cardHeights, renderCard }: NoteMasonryProps) {
  const columns = useMemo(
    () => distributeNotesIntoColumns(notes, columnCount, cardHeights),
    [cardHeights, columnCount, notes],
  )
  return (
    <div className="grid items-start gap-2.5" style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}>
      {columns.map((column, columnIndex) => (
        <div className="flex min-w-0 flex-col gap-2.5" key={`note-column-${columnIndex}`}>
          {column.map(renderCard)}
        </div>
      ))}
    </div>
  )
}
