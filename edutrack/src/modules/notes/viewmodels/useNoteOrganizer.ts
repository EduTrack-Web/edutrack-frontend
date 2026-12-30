import { useCallback, useRef, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NOTE_BULK_MAX_COUNT } from '@/modules/notes/config/notes.config'
import { isFolderShared, repairFolderParents } from '@/modules/notes/models/noteOrganizer'
import type { NoteFolder, NoteListItem, NotePlacement, NoteSummary } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { useNoteFolderShare } from '@/modules/notes/viewmodels/useNoteFolderShare'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import { useUserProfilePatch } from '@/shared/viewmodels/useUserProfilePatch'

export type FolderNameDialog = { mode: 'create'; parentId: string | null } | { mode: 'rename'; folder: NoteFolder }
export type FolderPicker = { kind: 'note'; note: NoteSummary } | { kind: 'notes'; notes: NoteSummary[] } | { kind: 'folder'; folder: NoteFolder }

interface NoteOrganizerOptions {
  onPlacementChange: (noteId: string, placement: NotePlacement) => void
  onFolderDeleted?: (folder: NoteFolder) => void
  onFolderMissing?: () => void
  onNotesMoved?: (skippedCount: number) => void
  onNoteRemovedFromFolder?: () => void
}

const placementOf = (note: NoteSummary): NotePlacement => ({
  isPinned: Boolean(note.isPinned),
  folderId: note.folderId ?? null,
})

const currentFolderOf = (picker: FolderPicker): string | null | undefined => {
  if (picker.kind === 'folder') return picker.folder.parentId
  if (picker.kind === 'note') return picker.note.folderId ?? null
  const folderIds = new Set(picker.notes.map((note) => note.folderId ?? null))
  return folderIds.size === 1 ? [...folderIds][0] : undefined
}

export function useNoteOrganizer({ onPlacementChange, onFolderDeleted, onFolderMissing, onNotesMoved, onNoteRemovedFromFolder }: NoteOrganizerOptions) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [folders, setFolderState] = useState<NoteFolder[]>([])
  const [nameDialog, setNameDialog] = useState<FolderNameDialog | null>(null)
  const [folderName, setFolderName] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [picker, setPicker] = useState<FolderPicker | null>(null)
  const [destinationId, setDestinationId] = useState<string | null>(null)
  const [isLoadingFolders, setIsLoadingFolders] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [folderToDelete, setFolderToDelete] = useState<NoteFolder | null>(null)
  const [canShareFolders, setCanShareFolders] = useState(false)
  const [noteToRemove, setNoteToRemove] = useState<{ note: NoteListItem; folder: NoteFolder } | null>(null)
  useUserProfilePatch((patch) => {
    setFolderState(patch)
  })
  const pinningIdsRef = useRef(new Set<string>())

  const setFolders = useCallback((own: NoteFolder[], shared?: NoteFolder[]) => {
    setCanShareFolders(Boolean(shared))
    setFolderState(repairFolderParents([...own, ...shared ?? []]))
  }, [])
  const folderShare = useNoteFolderShare(useCallback((folderId: string, isShared: boolean) => {
    setFolderState((current) => current.map((folder) => (folder.id === folderId ? { ...folder, isShared } : folder)))
  }, []))

  const reportError = (error: unknown, fallback: string) => {
    showToast(error instanceof ApiError ? error.message : fallback, 'error')
    if (error instanceof ApiError && error.code === 'NOTE_FOLDER_NOT_FOUND') {
      setPicker(null)
      setNameDialog(null)
      setFolderToDelete(null)
      onFolderMissing?.()
    }
  }

  const togglePin = async (note: NoteSummary) => {
    if (pinningIdsRef.current.has(note.id)) return
    pinningIdsRef.current.add(note.id)
    const previous = placementOf(note)
    const isPinned = !previous.isPinned
    onPlacementChange(note.id, { ...previous, isPinned })
    try {
      const result = await notesApi.updatePlacement(note.id, { isPinned })
      onPlacementChange(note.id, result.data.placement)
      showToast(t(isPinned ? 'notes.pin.pinnedToast' : 'notes.pin.unpinnedToast'), 'success')
    } catch (error) {
      onPlacementChange(note.id, previous)
      reportError(error, t('notes.pin.error'))
    } finally {
      pinningIdsRef.current.delete(note.id)
    }
  }

  const openPicker = async (next: FolderPicker) => {
    setPicker(next)
    setDestinationId(currentFolderOf(next) ?? null)
    setIsLoadingFolders(true)
    try {
      const { data } = await notesApi.getFolders()
      setFolders(data.folders, data.sharedFolders)
    } catch (error) {
      setPicker(null)
      reportError(error, t('notes.folders.loadError'))
    } finally {
      setIsLoadingFolders(false)
    }
  }

  const openNameDialog = (dialog: FolderNameDialog) => {
    setNameDialog(dialog)
    setFolderName(dialog.mode === 'rename' ? dialog.folder.name : '')
    setNameError(null)
  }

  const submitName = async () => {
    if (!nameDialog || isSaving) return
    const name = folderName.trim().replace(/\s+/gu, ' ')
    if (!name) {
      setNameError(t('notes.folders.nameRequired'))
      return
    }
    setIsSaving(true)
    setNameError(null)
    try {
      const result = nameDialog.mode === 'create'
        ? await notesApi.createFolder(name, nameDialog.parentId)
        : await notesApi.updateFolder(nameDialog.folder.id, { name })
      const saved = result.data.folder
      setFolderState((current) => repairFolderParents([
        ...current.filter((folder) => folder.id !== saved.id),
        { ...current.find((folder) => folder.id === saved.id), ...saved },
      ]))
      if (nameDialog.mode === 'create' && picker) setDestinationId(saved.id)
      setNameDialog(null)
      showToast(t(nameDialog.mode === 'create' ? 'notes.folders.createdToast' : 'notes.folders.renamedToast'), 'success')
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors?.name) setNameError(error.fieldErrors.name)
      else reportError(error, t('notes.folders.saveError'))
    } finally {
      setIsSaving(false)
    }
  }

  const submitMove = async () => {
    if (!picker || isSaving) return
    setIsSaving(true)
    try {
      if (picker.kind === 'note') {
        const result = await notesApi.updatePlacement(picker.note.id, { folderId: destinationId })
        onPlacementChange(picker.note.id, result.data.placement)
        const destination = folders.find((folder) => folder.id === destinationId)
        showToast(destination
          ? t('notes.folders.noteMovedToast', { name: destination.name })
          : t('notes.folders.noteRemovedToast'), 'success')
      } else if (picker.kind === 'notes') {
        const noteIds = picker.notes.map((note) => note.id)
        const movedIds = new Set<string>()
        for (let start = 0; start < noteIds.length; start += NOTE_BULK_MAX_COUNT) {
          const { data } = await notesApi.moveNotes(noteIds.slice(start, start + NOTE_BULK_MAX_COUNT), destinationId)
          for (const id of data.noteIds) movedIds.add(id)
        }
        for (const note of picker.notes) {
          if (movedIds.has(note.id)) onPlacementChange(note.id, { isPinned: Boolean(note.isPinned), folderId: destinationId })
        }
        const destination = folders.find((folder) => folder.id === destinationId)
        const skippedCount = noteIds.length - movedIds.size
        const movedText = destination
          ? t('notes.folders.notesMovedToast', { count: movedIds.size, name: destination.name })
          : t('notes.folders.notesRemovedToast', { count: movedIds.size })
        if (movedIds.size > 0) showToast(movedText, 'success')
        if (skippedCount > 0) showToast(t('notes.folders.notesSkippedToast', { count: skippedCount }), 'warning')
        onNotesMoved?.(skippedCount)
      } else {
        const { folder: saved } = (await notesApi.updateFolder(picker.folder.id, { parentId: destinationId })).data
        setFolderState((current) => repairFolderParents(current.map((folder) => (folder.id === saved.id ? { ...folder, ...saved } : folder))))
        showToast(t('notes.folders.movedToast'), 'success')
      }
      setPicker(null)
    } catch (error) {
      reportError(error, t('notes.folders.saveError'))
    } finally {
      setIsSaving(false)
    }
  }

  const deleteFolder = async () => {
    if (!folderToDelete || isSaving) return
    const target = folderToDelete
    setIsSaving(true)
    try {
      await notesApi.deleteFolder(target.id)
      setFolderState((current) => current
        .filter((folder) => folder.id !== target.id)
        .map((folder) => (folder.parentId === target.id ? { ...folder, parentId: target.parentId } : folder)))
      onFolderDeleted?.(target)
      setFolderToDelete(null)
      showToast(t('notes.folders.deletedToast'), 'success')
    } catch (error) {
      reportError(error, t('notes.folders.deleteError'))
    } finally {
      setIsSaving(false)
    }
  }

  const removeNoteFromFolder = async () => {
    if (!noteToRemove || isSaving) return
    setIsSaving(true)
    try {
      await notesApi.removeNoteFromFolder(noteToRemove.folder.id, noteToRemove.note.id)
      setNoteToRemove(null)
      onNoteRemovedFromFolder?.()
      showToast(t('notes.folders.noteRemovedToast'), 'success')
    } catch (error) {
      reportError(error, t('notes.folders.saveError'))
    } finally {
      setIsSaving(false)
    }
  }

  const removableFolderOf = (note: NoteSummary): NoteFolder | undefined => {
    if (note.access.role === 'owner' || !note.access.sharedFolderId) return undefined
    const folder = folders.find((item) => item.id === note.access.sharedFolderId)
    return folder && (!folder.permission || folder.permission === 'edit') ? folder : undefined
  }

  return {
    folders,
    canShareFolders,
    folderShare,
    noteToRemove,
    canRemoveFromFolder: (note: NoteSummary) => Boolean(removableFolderOf(note)),
    requestRemoveFromFolder: (note: NoteListItem) => {
      const folder = removableFolderOf(note)
      if (folder) setNoteToRemove({ note, folder })
    },
    cancelRemoveFromFolder: () => { if (!isSaving) setNoteToRemove(null) },
    removeNoteFromFolder,
    isDestinationShared: picker !== null && destinationId !== null && destinationId !== currentFolderOf(picker)
      && isFolderShared(folders, destinationId),
    setFolders,
    togglePin,
    nameDialog,
    folderName,
    nameError,
    openCreateFolder: (parentId: string | null) => openNameDialog({ mode: 'create', parentId }),
    openRenameFolder: (folder: NoteFolder) => openNameDialog({ mode: 'rename', folder }),
    updateFolderName: (value: string) => { setFolderName(value); setNameError(null) },
    closeNameDialog: () => { if (!isSaving) setNameDialog(null) },
    submitName,
    picker,
    pickerCurrentId: picker ? currentFolderOf(picker) : null,
    destinationId,
    setDestinationId,
    isLoadingFolders,
    openMoveNotes: (notes: NoteSummary[]) => openPicker({ kind: 'notes', notes }),
    openMoveNote: (note: NoteSummary) => openPicker({ kind: 'note', note }),
    openMoveFolder: (folder: NoteFolder) => openPicker({ kind: 'folder', folder }),
    closePicker: () => { if (!isSaving) setPicker(null) },
    submitMove,
    folderToDelete,
    requestDeleteFolder: (folder: NoteFolder) => setFolderToDelete(folder),
    cancelDeleteFolder: () => { if (!isSaving) setFolderToDelete(null) },
    deleteFolder,
    isSaving,
  }
}

export type NoteOrganizer = ReturnType<typeof useNoteOrganizer>
