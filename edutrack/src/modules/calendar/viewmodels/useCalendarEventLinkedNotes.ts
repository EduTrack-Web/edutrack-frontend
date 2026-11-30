import { useCallback, useEffect, useState } from 'react'

import type { LinkedNote } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'

export function useCalendarEventLinkedNotes(eventId: string) {
  const [result, setResult] = useState<{ eventId: string; notes: LinkedNote[]; error: boolean } | null>(null)
  const load = useCallback(() => {
    let active = true
    void notesApi.getLinkedNotes(eventId).then((result) => {
      if (active) setResult({ eventId, notes: result.data.notes, error: false })
    }).catch(() => { if (active) setResult({ eventId, notes: [], error: true }) })
    return () => { active = false }
  }, [eventId])
  useEffect(() => load(), [load])
  return {
    notes: result?.eventId === eventId ? result.notes : [],
    isLoading: result?.eventId !== eventId,
    hasError: result?.eventId === eventId && result.error,
    retry: load,
  }
}
