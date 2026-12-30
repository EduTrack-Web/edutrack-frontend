import { useCallback, useEffect, useMemo, useState } from 'react'

import { rangeBetween } from '@/modules/notes/models/noteOrganizer'
import type { NoteListItem } from '@/modules/notes/models/notes.types'

export interface SelectionKeys {
  shiftKey: boolean
  ctrlKey: boolean
  metaKey: boolean
}

interface SelectionState {
  scope: string
  ids: ReadonlySet<string>
  anchorId: string | null
}

export function useNoteSelection(visibleNotes: readonly NoteListItem[], scope: string, isEnabled: boolean) {
  const [state, setState] = useState<SelectionState | null>(null)
  if (state && state.scope !== scope) setState(null)
  const isSelecting = isEnabled && state?.scope === scope
  const selectedNotes = useMemo(
    () => (isSelecting && state ? visibleNotes.filter((note) => state.ids.has(note.id)) : []),
    [isSelecting, state, visibleNotes],
  )
  const stop = useCallback(() => setState(null), [])

  useEffect(() => {
    if (!isSelecting) return undefined
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[aria-modal="true"]')) stop()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSelecting, stop])

  const select = (noteId: string, keys: SelectionKeys): boolean => {
    if (!isEnabled || (!isSelecting && !keys.shiftKey && !keys.ctrlKey && !keys.metaKey)) return false
    setState((current) => {
      const active = current?.scope === scope ? current : { scope, ids: new Set<string>(), anchorId: null }
      const ids = new Set(active.ids)
      if (keys.shiftKey) {
        for (const id of rangeBetween(visibleNotes.map((note) => note.id), active.anchorId, noteId)) ids.add(id)
        return { scope, ids, anchorId: active.anchorId ?? noteId }
      }
      if (!ids.delete(noteId)) ids.add(noteId)
      return { scope, ids, anchorId: noteId }
    })
    return true
  }

  return {
    isEnabled,
    isSelecting,
    selectedNotes,
    isSelected: (noteId: string) => isSelecting && Boolean(state?.ids.has(noteId)),
    isAllSelected: visibleNotes.length > 0 && selectedNotes.length === visibleNotes.length,
    start: () => setState({ scope, ids: new Set(), anchorId: null }),
    stop,
    select,
    toggleAll: () => setState({
      scope,
      ids: new Set(selectedNotes.length === visibleNotes.length ? [] : visibleNotes.map((note) => note.id)),
      anchorId: null,
    }),
  }
}

export type NoteSelection = ReturnType<typeof useNoteSelection>
