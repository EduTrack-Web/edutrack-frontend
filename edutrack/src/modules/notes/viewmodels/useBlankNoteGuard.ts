import { useState } from 'react'

import type { BlankNote } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'

interface BlankNoteChoice {
  create: () => Promise<void>
  reuse: (noteId: string) => Promise<void>
}

export function useBlankNoteGuard() {
  const [warning, setWarning] = useState<(BlankNoteChoice & { notes: BlankNote[] }) | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  const run = async (action: () => Promise<void>) => {
    setIsBusy(true)
    try {
      await action()
    } finally {
      setIsBusy(false)
      setWarning(null)
    }
  }

  return {
    warning,
    isBusy,
    request: async (choice: BlankNoteChoice) => {
      if (isBusy) return
      setIsBusy(true)
      try {
        const notes = await notesApi.getBlankNotes().then((result) => result.data.notes).catch(() => [])
        if (notes.length > 0) setWarning({ ...choice, notes })
        else await choice.create()
      } finally {
        setIsBusy(false)
      }
    },
    createAnyway: () => (warning && !isBusy ? run(warning.create) : Promise.resolve()),
    reuse: () => {
      const note = warning?.notes[0]
      return warning && note && !isBusy ? run(() => warning.reuse(note.id)) : Promise.resolve()
    },
    cancel: () => { if (!isBusy) setWarning(null) },
  }
}

export type BlankNoteGuard = ReturnType<typeof useBlankNoteGuard>
