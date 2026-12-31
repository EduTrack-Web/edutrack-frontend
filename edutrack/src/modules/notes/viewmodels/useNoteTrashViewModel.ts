import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import type { TrashedNoteSummary } from '@/modules/notes/models/notes.types'
import { noteListPath } from '@/modules/notes/services/noteListLocation'
import { notesApi } from '@/modules/notes/services/notesApi'

export function useNoteTrashViewModel() {
  const navigate = useNavigate()
  const { t, tApi } = useTranslation()
  const { showToast } = useToast()
  const [notes, setNotes] = useState<TrashedNoteSummary[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [busyNoteId, setBusyNoteId] = useState<string | null>(null)
  const [noteToDelete, setNoteToDelete] = useState<TrashedNoteSummary | null>(null)

  const loadNotes = useCallback(async () => {
    setIsLoading(true)
    setLoadFailed(false)
    try {
      const result = await notesApi.getTrashedNotes()
      setNotes(result.data.notes)
    } catch (error) {
      setLoadFailed(true)
      showToast(error instanceof ApiError ? error.message : t('notes.vm.trashLoadError'), 'error')
    } finally {
      setIsLoading(false)
    }
  }, [showToast, t])

  useEffect(() => {
    let active = true
    void notesApi.getTrashedNotes()
      .then((result) => {
        if (active) {
          setNotes(result.data.notes)
          setLoadFailed(false)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadFailed(true)
          showToast(error instanceof ApiError ? error.message : t('notes.vm.trashLoadError'), 'error')
        }
      })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [showToast, t])

  const restoreNote = async (noteId: string) => {
    if (busyNoteId) return
    setBusyNoteId(noteId)
    try {
      const result = await notesApi.restoreNote(noteId)
      setNotes((current) => current.filter((note) => note.id !== noteId))
      showToast(tApi(result.message, 'notes.vm.restoredToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.restoreError'), 'error')
    } finally {
      setBusyNoteId(null)
    }
  }

  const deletePermanently = async () => {
    if (!noteToDelete || busyNoteId) return
    const noteId = noteToDelete.id
    setBusyNoteId(noteId)
    try {
      const result = await notesApi.deletePermanently(noteId)
      setNotes((current) => current.filter((note) => note.id !== noteId))
      setNoteToDelete(null)
      showToast(tApi(result.message, 'notes.vm.permanentDeletedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.permanentDeleteError'), 'error')
    } finally {
      setBusyNoteId(null)
    }
  }

  return {
    notes,
    isLoading,
    loadFailed,
    busyNoteId,
    noteToDelete,
    restoreNote,
    deletePermanently,
    requestPermanentDelete: (note: TrashedNoteSummary) => setNoteToDelete(note),
    cancelPermanentDelete: () => { if (!busyNoteId) setNoteToDelete(null) },
    retry: loadNotes,
    goToNotes: () => navigate(noteListPath()),
  }
}
