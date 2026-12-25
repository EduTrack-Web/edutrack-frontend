import { NOTE_BACKGROUND_VALUES, type NoteBackground } from '@/modules/notes/config/notes.config'
import type { NoteDraft } from '@/modules/notes/models/noteAutosave'
import type { NoteContentNode } from '@/modules/notes/models/notes.types'

interface StoredOfflineNoteDraft {
  title: string
  content: NoteContentNode
  background: NoteBackground
  savedAt: string
}

const STORAGE_PREFIX = 'edutrack:note-offline-draft:'

const storageKey = (noteId: string): string => `${STORAGE_PREFIX}${noteId}`

const isValidStoredDraft = (value: unknown): value is StoredOfflineNoteDraft => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.title === 'string' &&
    typeof record.savedAt === 'string' &&
    typeof record.background === 'string' &&
    NOTE_BACKGROUND_VALUES.includes(record.background as NoteBackground) &&
    typeof record.content === 'object' &&
    record.content !== null &&
    (record.content as Record<string, unknown>).type === 'doc'
  )
}

// Bản nháp cũ có thể chứa mark không còn trong schema, editor sẽ bỏ trắng cả nội dung nếu gặp.
const dropUnsupportedMarks = (node: NoteContentNode): NoteContentNode => ({
  ...node,
  ...(node.marks ? { marks: node.marks.filter((mark) => (
    ['bold', 'italic', 'underline'].includes(mark.type) ||
    (mark.type === 'textStyle' && /^#[0-9a-f]{6}$/i.test(String(mark.attrs?.color)))
  )) } : {}),
  ...(node.content ? { content: node.content.map(dropUnsupportedMarks) } : {}),
})

export const noteOfflineDraftStorage = {
  read(noteId: string): NoteDraft | null {
    if (!noteId || typeof window === 'undefined') return null
    try {
      const raw = window.localStorage.getItem(storageKey(noteId))
      if (!raw) return null
      const parsed: unknown = JSON.parse(raw)
      if (!isValidStoredDraft(parsed)) {
        window.localStorage.removeItem(storageKey(noteId))
        return null
      }
      return {
        title: parsed.title,
        content: dropUnsupportedMarks(parsed.content),
        background: parsed.background,
      }
    } catch {
      return null
    }
  },

  write(noteId: string, draft: NoteDraft): void {
    if (!noteId || typeof window === 'undefined') return
    try {
      const payload: StoredOfflineNoteDraft = {
        ...draft,
        savedAt: new Date().toISOString(),
      }
      window.localStorage.setItem(storageKey(noteId), JSON.stringify(payload))
    } catch {
      return
    }
  },

  clear(noteId: string): void {
    if (!noteId || typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(storageKey(noteId))
    } catch {
      return
    }
  },
}
