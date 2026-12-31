import { NOTE_BACKGROUND_VALUES, type NoteBackground } from '@/modules/notes/config/notes.config'
import type { NoteDraft } from '@/modules/notes/models/noteAutosave'
import { isSafeLink, NOTE_CONTENT_FORMAT, usesExtendedContent } from '@/modules/notes/models/noteContentFormat'
import type { NoteContentMark, NoteContentNode } from '@/modules/notes/models/notes.types'

interface StoredOfflineNoteDraft {
  title: string
  content: NoteContentNode
  background: NoteBackground
  savedAt: string
  format?: number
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

const HEX_COLOR = /^#[0-9a-f]{6}$/i

const isSupportedMark = (mark: NoteContentMark): boolean => {
  if (mark.type === 'textStyle' || mark.type === 'highlight') return HEX_COLOR.test(String(mark.attrs?.color))
  if (mark.type === 'link') return isSafeLink(String(mark.attrs?.href))
  return ['bold', 'italic', 'underline', 'strike'].includes(mark.type)
}

const dropUnsupportedMarks = (node: NoteContentNode): NoteContentNode => ({
  ...node,
  ...(node.marks ? { marks: node.marks.filter(isSupportedMark) } : {}),
  ...(node.content ? { content: node.content.map(dropUnsupportedMarks) } : {}),
})

export const noteOfflineDraftStorage = {
  read(noteId: string, serverContent?: NoteContentNode, isRich = false): NoteDraft | null {
    if (!noteId || typeof window === 'undefined') return null
    try {
      const raw = window.localStorage.getItem(storageKey(noteId))
      if (!raw) return null
      const parsed: unknown = JSON.parse(raw)
      if (!isValidStoredDraft(parsed)) {
        window.localStorage.removeItem(storageKey(noteId))
        return null
      }
      const isCompatible = isRich
        ? parsed.format === NOTE_CONTENT_FORMAT || !serverContent || !usesExtendedContent(serverContent)
        : !usesExtendedContent(parsed.content)
      if (!isCompatible) return null
      return {
        title: parsed.title,
        content: dropUnsupportedMarks(parsed.content),
        background: parsed.background,
      }
    } catch {
      return null
    }
  },

  write(noteId: string, draft: NoteDraft, isRich = false): void {
    if (!noteId || typeof window === 'undefined') return
    try {
      const payload: StoredOfflineNoteDraft = {
        ...draft,
        savedAt: new Date().toISOString(),
        ...(isRich ? { format: NOTE_CONTENT_FORMAT } : {}),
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
