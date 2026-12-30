import type {
  LinkedNote,
  NoteEventSharePermission,
  NoteLinkScope,
  NoteListItem,
} from '@/modules/notes/models/notes.types'

export interface DisplayLinkedNote extends LinkedNote {
  effectivePermission: NoteEventSharePermission
  isPendingAdd: boolean
  isPendingRemoval: boolean
  scope?: NoteLinkScope | undefined
}

export interface StagedLink extends LinkedNote {
  scope?: NoteLinkScope | undefined
}

export interface LinkedNotesDraftState {
  stagedAdds: StagedLink[]
  stagedRemovalIds: string[]
  removalScopes?: Record<string, NoteLinkScope>
  stagedPermissions: Record<string, NoteEventSharePermission>
}

export const EMPTY_LINKED_NOTES_DRAFT: LinkedNotesDraftState = {
  stagedAdds: [],
  stagedRemovalIds: [],
  stagedPermissions: {},
}

export const buildDisplayLinkedNotes = (
  savedNotes: readonly LinkedNote[],
  draft: LinkedNotesDraftState,
): DisplayLinkedNote[] => {
  const removalSet = new Set(draft.stagedRemovalIds)
  const addedIds = new Set(draft.stagedAdds.map((note) => note.id))
  const savedRows: DisplayLinkedNote[] = savedNotes.filter((note) => !addedIds.has(note.id)).map((note) => {
    const basePerm = note.eventPermission ?? 'none'
    const overridePerm = draft.stagedPermissions[note.id]
    return {
      ...note,
      effectivePermission: overridePerm ?? basePerm,
      isPendingAdd: false,
      isPendingRemoval: removalSet.has(note.id),
    }
  })
  const addedRows: DisplayLinkedNote[] = draft.stagedAdds.map((note) => ({
    ...note,
    effectivePermission: draft.stagedPermissions[note.id] ?? note.eventPermission ?? 'view',
    isPendingAdd: true,
    isPendingRemoval: false,
  }))
  return [...savedRows, ...addedRows]
}

export const hasPendingLinkedNoteDraftChanges = (draft: LinkedNotesDraftState): boolean =>
  draft.stagedAdds.length > 0 ||
  draft.stagedRemovalIds.length > 0 ||
  Object.keys(draft.stagedPermissions).length > 0

export const stageScopedAdds = (
  draft: LinkedNotesDraftState,
  links: readonly LinkedNote[],
  permission: NoteEventSharePermission,
  scope: NoteLinkScope,
): LinkedNotesDraftState => {
  const ids = new Set(links.map((link) => link.id))
  return {
    ...draft,
    stagedAdds: [
      ...draft.stagedAdds.filter((item) => !ids.has(item.id)),
      ...links.map((link) => ({ ...link, eventPermission: permission, scope })),
    ],
    stagedPermissions: Object.fromEntries(Object.entries(draft.stagedPermissions).filter(([id]) => !ids.has(id))),
  }
}

export const toLinkedNote = (note: NoteListItem): LinkedNote => ({
  id: note.id,
  title: note.title,
  canEdit: note.access.canEdit,
  canManageEventPermission: note.access.canManageAccess,
})

export const stageAddCandidatesToDraft = (
  draft: LinkedNotesDraftState,
  savedNotes: readonly LinkedNote[],
  selectedCandidates: readonly LinkedNote[],
  permission: NoteEventSharePermission,
): LinkedNotesDraftState => {
  const existingSavedIds = new Set(savedNotes.map((item) => item.id))
  const restoredIds: string[] = []
  const newAdds: LinkedNote[] = []

  for (const note of selectedCandidates) {
    if (existingSavedIds.has(note.id)) {
      restoredIds.push(note.id)
    } else if (!draft.stagedAdds.some((item) => item.id === note.id)) {
      newAdds.push({
        ...note,
        eventPermission: permission,
      })
    }
  }

  const nextPermissions = { ...draft.stagedPermissions }
  for (const id of restoredIds) {
    const orig = savedNotes.find((item) => item.id === id)
    if (orig && (orig.eventPermission ?? 'none') === permission) {
      delete nextPermissions[id]
    } else {
      nextPermissions[id] = permission
    }
  }

  return {
    ...draft,
    stagedAdds: [...draft.stagedAdds, ...newAdds],
    stagedRemovalIds: draft.stagedRemovalIds.filter((id) => !restoredIds.includes(id)),
    stagedPermissions: nextPermissions,
  }
}

export const stageRemoveFromDraft = (
  draft: LinkedNotesDraftState,
  noteId: string,
  scope?: NoteLinkScope,
): LinkedNotesDraftState => {
  if (draft.stagedAdds.some((item) => item.id === noteId)) {
    const nextPermissions = { ...draft.stagedPermissions }
    delete nextPermissions[noteId]
    return {
      ...draft,
      stagedAdds: draft.stagedAdds.filter((item) => item.id !== noteId),
      stagedPermissions: nextPermissions,
    }
  }
  if (draft.stagedRemovalIds.includes(noteId)) return draft
  return {
    ...draft,
    stagedRemovalIds: [...draft.stagedRemovalIds, noteId],
    ...(scope ? { removalScopes: { ...draft.removalScopes, [noteId]: scope } } : {}),
  }
}

export const undoRemovalInDraft = (draft: LinkedNotesDraftState, noteId: string): LinkedNotesDraftState => {
  const removalScopes = { ...draft.removalScopes }
  delete removalScopes[noteId]
  return { ...draft, stagedRemovalIds: draft.stagedRemovalIds.filter((id) => id !== noteId), removalScopes }
}

export const stagePermissionInDraft = (
  draft: LinkedNotesDraftState,
  savedNotes: readonly LinkedNote[],
  noteId: string,
  permission: NoteEventSharePermission,
): LinkedNotesDraftState => {
  if (draft.stagedAdds.some((item) => item.id === noteId)) {
    return {
      ...draft,
      stagedAdds: draft.stagedAdds.map((item) =>
        item.id === noteId ? { ...item, eventPermission: permission } : item,
      ),
    }
  }
  const original = savedNotes.find((item) => item.id === noteId)
  const basePerm = original?.eventPermission ?? 'none'
  const nextPermissions = { ...draft.stagedPermissions }
  if (permission === basePerm) {
    delete nextPermissions[noteId]
  } else {
    nextPermissions[noteId] = permission
  }
  return {
    ...draft,
    stagedPermissions: nextPermissions,
  }
}
