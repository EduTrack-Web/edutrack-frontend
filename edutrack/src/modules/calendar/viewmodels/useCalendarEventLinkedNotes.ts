import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  buildDisplayLinkedNotes,
  EMPTY_LINKED_NOTES_DRAFT,
  hasPendingLinkedNoteDraftChanges,
  stageAddCandidatesToDraft,
  stagePermissionInDraft,
  stageRemoveFromDraft,
  type DisplayLinkedNote,
  type LinkedNotesDraftState,
} from '@/modules/calendar/models/linkedNotesDraft'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type {
  LinkedNote,
  NoteEventSharePermission,
  NoteListItem,
} from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

export type { DisplayLinkedNote }

export interface UseCalendarEventLinkedNotesOptions {
  /** Sự kiện gốc khi đang sao chép: liên kết của nó được xếp sẵn vào bản nháp. */
  copyFromEventId?: string
  staged?: boolean
}

export function useCalendarEventLinkedNotes(
  eventId: string,
  options: UseCalendarEventLinkedNotesOptions = {},
) {
  const staged = Boolean(options.staged)
  const { copyFromEventId } = options
  const { t } = useTranslation()
  const { showToast } = useToast()

  const [result, setResult] = useState<{
    eventId: string
    notes: LinkedNote[]
    error: boolean
  } | null>(null)

  const [draftEventKey, setDraftEventKey] = useState(eventId)
  const [draft, setDraft] = useState<LinkedNotesDraftState>(EMPTY_LINKED_NOTES_DRAFT)

  const [isPickerOpen, setPickerOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [candidates, setCandidates] = useState<NoteListItem[]>([])
  const [isSearching, setSearching] = useState(false)
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([])
  const [pickerPermission, setPickerPermission] = useState<NoteEventSharePermission>('view')
  const [isLinking, setLinking] = useState(false)

  if (draftEventKey !== eventId) {
    setDraftEventKey(eventId)
    setDraft(EMPTY_LINKED_NOTES_DRAFT)
    setPickerOpen(false)
    setSelectedNoteIds([])
  }

  const load = useCallback(() => {
    if (!eventId) {
      return () => undefined
    }
    let active = true
    void notesApi
      .getLinkedNotes(eventId)
      .then((response) => {
        if (active) setResult({ eventId, notes: response.data.notes, error: false })
      })
      .catch(() => {
        if (active) setResult({ eventId, notes: [], error: true })
      })
    return () => {
      active = false
    }
  }, [eventId])

  useEffect(() => load(), [load])

  useEffect(() => {
    if (!staged || !copyFromEventId) return
    let active = true
    void Promise.resolve(notesApi.getLinkedNotes(copyFromEventId))
      .then((response) => {
        if (!active || !response) return
        // Chỉ ghi chú người dùng được sửa mới liên kết tiếp được.
        const notes = response.data.notes.filter((note) => note.canEdit)
        setDraft((prev) => ({ ...prev, stagedAdds: notes }))
      })
      .catch(() => {})
    return () => {
      active = false
      setDraft(EMPTY_LINKED_NOTES_DRAFT)
    }
  }, [copyFromEventId, staged])

  const savedNotes = useMemo(
    () => (eventId ? (result?.eventId === eventId ? result.notes : []) : []),
    [eventId, result],
  )

  const displayNotes = useMemo<DisplayLinkedNote[]>(
    () => buildDisplayLinkedNotes(savedNotes, draft),
    [draft, savedNotes],
  )

  const activeLinkedIds = useMemo(
    () =>
      new Set(
        displayNotes.filter((note) => !note.isPendingRemoval).map((note) => note.id),
      ),
    [displayNotes],
  )

  const hasPendingChanges = useMemo(
    () => hasPendingLinkedNoteDraftChanges(draft),
    [draft],
  )

  const openPicker = useCallback(() => {
    setQuery('')
    setCandidates([])
    setSelectedNoteIds([])
    setPickerPermission('view')
    setSearching(true)
    setPickerOpen(true)
  }, [])

  const closePicker = useCallback(() => {
    if (isLinking) return
    setPickerOpen(false)
    setSelectedNoteIds([])
  }, [isLinking])

  const toggleNoteSelection = useCallback((noteId: string) => {
    setSelectedNoteIds((prev) =>
      prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId],
    )
  }, [])

  useEffect(() => {
    if (!isPickerOpen) return
    let active = true
    const timer = window.setTimeout(() => {
      setSearching(true)
      void notesApi
        .getNotes(query)
        .then((response) => {
          if (!active) return
          setCandidates(
            response.data.notes.filter(
              (note) => note.access.canEdit && !activeLinkedIds.has(note.id),
            ),
          )
        })
        .catch((error: unknown) => {
          if (!active) return
          setCandidates([])
          showToast(
            error instanceof ApiError ? error.message : t('notes.events.loadError'),
            'error',
          )
        })
        .finally(() => {
          if (active) setSearching(false)
        })
    }, 250)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [activeLinkedIds, isPickerOpen, query, showToast, t])

  const stageRemoveNote = useCallback((noteId: string) => {
    setDraft((prev) => stageRemoveFromDraft(prev, noteId))
  }, [])

  const undoRemoveNote = useCallback((noteId: string) => {
    setDraft((prev) => ({
      ...prev,
      stagedRemovalIds: prev.stagedRemovalIds.filter((id) => id !== noteId),
    }))
  }, [])

  const changePermission = useCallback(
    async (noteId: string, permission: NoteEventSharePermission) => {
      if (staged) {
        setDraft((prev) => stagePermissionInDraft(prev, savedNotes, noteId, permission))
        return
      }

      if (!eventId) return
      try {
        await notesApi.updateLinkedEventPermission(noteId, eventId, permission)
        load()
        showToast(t('notes.events.permissionUpdated'), 'success')
      } catch (error) {
        showToast(
          error instanceof ApiError ? error.message : t('notes.events.loadError'),
          'error',
        )
      }
    },
    [eventId, load, savedNotes, showToast, staged, t],
  )

  const confirmPickerSelection = useCallback(async () => {
    if (selectedNoteIds.length === 0 || isLinking || isSearching) return false

    if (staged) {
      const selectedCandidates = candidates.filter((note) =>
        selectedNoteIds.includes(note.id),
      )
      setDraft((prev) =>
        stageAddCandidatesToDraft(prev, savedNotes, selectedCandidates, pickerPermission),
      )
      setPickerOpen(false)
      setSelectedNoteIds([])
      return true
    }

    if (!eventId) return false
    setLinking(true)
    try {
      const outcomes = await Promise.allSettled(
        selectedNoteIds.map((noteId) =>
          notesApi.linkEvent(noteId, eventId, pickerPermission),
        ),
      )
      const succeededCount = outcomes.filter((item) => item.status === 'fulfilled').length
      const firstRejected = outcomes.find(
        (item): item is PromiseRejectedResult => item.status === 'rejected',
      )

      load()

      if (succeededCount > 0) {
        setPickerOpen(false)
        setSelectedNoteIds([])
        showToast(t('notes.events.noteLinked'), 'success')
        return true
      }

      const reason = firstRejected?.reason
      showToast(
        reason instanceof ApiError ? reason.message : t('notes.events.loadError'),
        'error',
      )
      return false
    } finally {
      setLinking(false)
    }
  }, [
    candidates,
    eventId,
    isLinking,
    isSearching,
    load,
    pickerPermission,
    savedNotes,
    selectedNoteIds,
    showToast,
    staged,
    t,
  ])

  const commitChanges = useCallback(
    async (targetEventId: string): Promise<boolean> => {
      if (!staged || !hasPendingChanges) return true
      let hasFailure = false

      const removalSet = new Set(draft.stagedRemovalIds)
      const addIdSet = new Set(draft.stagedAdds.map((item) => item.id))

      const failedRemovals: string[] = []
      for (const noteId of draft.stagedRemovalIds) {
        try {
          await notesApi.unlinkEvent(noteId, targetEventId)
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 404)) {
            hasFailure = true
            failedRemovals.push(noteId)
          }
        }
      }

      const failedPermissions: Record<string, NoteEventSharePermission> = {}
      for (const [noteId, permission] of Object.entries(draft.stagedPermissions)) {
        if (removalSet.has(noteId) || addIdSet.has(noteId)) continue
        try {
          await notesApi.updateLinkedEventPermission(noteId, targetEventId, permission)
        } catch {
          hasFailure = true
          failedPermissions[noteId] = permission
        }
      }

      const failedAdds: LinkedNote[] = []
      for (const note of draft.stagedAdds) {
        const effectivePerm = draft.stagedPermissions[note.id] ?? note.eventPermission ?? 'view'
        try {
          await notesApi.linkEvent(note.id, targetEventId, effectivePerm)
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 409)) {
            hasFailure = true
            failedAdds.push(note)
          }
        }
      }

      setDraft({
        stagedRemovalIds: failedRemovals,
        stagedPermissions: failedPermissions,
        stagedAdds: failedAdds,
      })

      if (targetEventId === eventId) {
        load()
      }

      if (hasFailure) {
        showToast(t('notes.events.partialLinkError'), 'error')
      }

      return !hasFailure
    },
    [draft, eventId, hasPendingChanges, load, showToast, staged, t],
  )

  const resetDraft = useCallback(() => {
    setDraft(EMPTY_LINKED_NOTES_DRAFT)
    setPickerOpen(false)
    setSelectedNoteIds([])
  }, [])

  return {
    notes: displayNotes,
    activeCount: displayNotes.filter((note) => !note.isPendingRemoval).length,
    isLoading: Boolean(eventId) && result?.eventId !== eventId,
    hasError: Boolean(eventId) && result?.eventId === eventId && result.error,
    retry: load,
    staged,
    hasPendingChanges,
    commitChanges,
    resetDraft,
    stageRemoveNote,
    undoRemoveNote,
    changePermission,
    isPickerOpen,
    openPicker,
    closePicker,
    query,
    setQuery,
    candidates,
    isSearching,
    selectedNoteIds,
    toggleNoteSelection,
    pickerPermission,
    setPickerPermission,
    isLinking,
    confirmPickerSelection,
  }
}

export type CalendarEventLinkedNotesController = ReturnType<typeof useCalendarEventLinkedNotes>
