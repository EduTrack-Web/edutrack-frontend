import { describe, expect, it } from 'vitest'

import {
  buildDisplayLinkedNotes,
  EMPTY_LINKED_NOTES_DRAFT,
  hasPendingLinkedNoteDraftChanges,
  stageAddCandidatesToDraft,
  stagePermissionInDraft,
  stageRemoveFromDraft,
  stageScopedAdds,
  toLinkedNote,
  undoRemovalInDraft,
} from '@/modules/calendar/models/linkedNotesDraft'
import type { LinkedNote, NoteListItem } from '@/modules/notes/models/notes.types'

const savedNote: LinkedNote = {
  id: 'note-1',
  title: 'Ghi chú buổi họp',
  canEdit: true,
  eventPermission: 'view',
  canManageEventPermission: true,
}

const candidateNote = (id: string, title: string) => toLinkedNote(listItem(id, title))
const listItem = (id: string, title: string): NoteListItem => ({
  id,
  title,
  preview: '',
  contentPreview: { type: 'doc', content: [{ type: 'paragraph' }] },
  background: 'default',
  version: 1,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  access: {
    role: 'owner',
    canEdit: true,
    canComment: true,
    canManageAccess: true,
    isSharedWithMe: false,
  },
  tags: [],
})

describe('linkedNotesDraft', () => {
  it('stages multiple existing notes without marking saved notes as dirty before commit', () => {
    const next = stageAddCandidatesToDraft(
      EMPTY_LINKED_NOTES_DRAFT,
      [savedNote],
      [candidateNote('note-2', 'Tài liệu 2'), candidateNote('note-3', 'Tài liệu 3')],
      'comment',
    )

    expect(hasPendingLinkedNoteDraftChanges(next)).toBe(true)
    const display = buildDisplayLinkedNotes([savedNote], next)
    expect(display).toHaveLength(3)
    expect(display[0]?.isPendingAdd).toBe(false)
    expect(display[1]?.isPendingAdd).toBe(true)
    expect(display[1]?.effectivePermission).toBe('comment')
    expect(display[2]?.isPendingAdd).toBe(true)
  })

  it('tracks staged removal, restores if re-added, and cancels permission overrides cleanly', () => {
    let draft = stageRemoveFromDraft(EMPTY_LINKED_NOTES_DRAFT, 'note-1')
    expect(hasPendingLinkedNoteDraftChanges(draft)).toBe(true)
    expect(buildDisplayLinkedNotes([savedNote], draft)[0]?.isPendingRemoval).toBe(true)

    draft = stageAddCandidatesToDraft(
      draft,
      [savedNote],
      [candidateNote('note-1', 'Ghi chú buổi họp')],
      'edit',
    )
    const afterRestore = buildDisplayLinkedNotes([savedNote], draft)[0]
    expect(afterRestore?.isPendingRemoval).toBe(false)
    expect(afterRestore?.effectivePermission).toBe('edit')

    draft = stagePermissionInDraft(draft, [savedNote], 'note-1', 'view')
    expect(hasPendingLinkedNoteDraftChanges(draft)).toBe(false)
  })

  it('removes a staged addition immediately without leaving dirty state', () => {
    let draft = stageAddCandidatesToDraft(
      EMPTY_LINKED_NOTES_DRAFT,
      [],
      [candidateNote('note-2', 'Nháp')],
      'view',
    )
    expect(hasPendingLinkedNoteDraftChanges(draft)).toBe(true)

    draft = stageRemoveFromDraft(draft, 'note-2')
    expect(hasPendingLinkedNoteDraftChanges(draft)).toBe(false)
    expect(buildDisplayLinkedNotes([], draft)).toEqual([])
  })

  it('extends a link to more occurrences in one row and falls back to the saved link when undone', () => {
    const saved = { ...savedNote, occurrences: [{ from: '2031-03-10', to: '2031-03-10' }] }
    let draft = stageScopedAdds(EMPTY_LINKED_NOTES_DRAFT, [saved], 'view', 'all')
    const rows = buildDisplayLinkedNotes([saved], draft)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ id: 'note-1', isPendingAdd: true, scope: 'all' })

    draft = stageRemoveFromDraft(draft, 'note-1')
    expect(buildDisplayLinkedNotes([saved], draft)[0]).toMatchObject({ isPendingAdd: false, isPendingRemoval: false })
    expect(hasPendingLinkedNoteDraftChanges(draft)).toBe(false)
  })

  it('keeps the removal when a note is taken off the series and put back on one occurrence', () => {
    let draft = stageRemoveFromDraft(EMPTY_LINKED_NOTES_DRAFT, 'note-1', 'all')
    draft = stageScopedAdds(draft, [savedNote], 'view', 'this')
    expect(draft.stagedRemovalIds).toEqual(['note-1'])
    expect(draft.removalScopes).toEqual({ 'note-1': 'all' })
    expect(buildDisplayLinkedNotes([savedNote], draft)).toHaveLength(1)
    draft = undoRemovalInDraft(draft, 'note-1')
    expect(draft.stagedRemovalIds).toEqual([])
    expect(draft.removalScopes).toEqual({})
  })
})
