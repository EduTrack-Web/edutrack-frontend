import { isBlankDraft, type NewNoteTarget } from '@/modules/notes/models/newNote'
import type { NoteDraft } from '@/modules/notes/models/noteAutosave'
import type { NoteDetail } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'

export interface CreatedNote {
  note: NoteDetail
  lostTarget?: 'folder' | 'event'
}

const isMissingOrForbidden = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 403 || error.status === 404)

export const createNoteFromDraft = async (draft: NoteDraft, target: NewNoteTarget = {}): Promise<CreatedNote> => {
  let lostTarget: CreatedNote['lostTarget']
  let note: NoteDetail
  try {
    note = target.eventId
      ? (await notesApi.createLinkedNote(target.eventId, target.eventPermission, draft)).data.note
      : (await notesApi.createNote(draft, target.folderId)).data.note
  } catch (error) {
    if ((!target.eventId && !target.folderId) || !isMissingOrForbidden(error)) throw error
    lostTarget = target.eventId ? 'event' : 'folder'
    note = (await notesApi.createNote(draft)).data.note
  }
  // Máy chủ bản cũ bỏ qua nội dung gửi kèm khi tạo
  if (isBlankDraft(note)) note = (await notesApi.updateNote(note.id, draft)).data.note
  return { note, ...(lostTarget ? { lostTarget } : {}) }
}
