import { toEditableNoteTitle } from '@/modules/notes/config/notes.config'
import type { NoteDraft } from '@/modules/notes/models/noteAutosave'
import type { NoteContentNode, NoteEventSharePermission } from '@/modules/notes/models/notes.types'

export const NEW_NOTE_ROUTE_ID = 'new'

export interface NewNoteTarget {
  folderId?: string | null
  eventId?: string | null
  eventPermission?: NoteEventSharePermission
}

const EVENT_PERMISSIONS: readonly string[] = ['none', 'view', 'comment', 'edit']

export const createEmptyDraft = (): NoteDraft => ({
  title: '',
  content: { type: 'doc', content: [{ type: 'paragraph' }] },
  background: 'default',
})

const hasTextOrImage = (node: NoteContentNode): boolean =>
  node.type === 'image' || Boolean(node.text?.trim()) || (node.content ?? []).some(hasTextOrImage)

export const isBlankDraft = (draft: NoteDraft): boolean =>
  !toEditableNoteTitle(draft.title.trim()) && !hasTextOrImage(draft.content)

export const newNotePath = ({ folderId, eventId, eventPermission }: NewNoteTarget = {}): string => {
  const params = new URLSearchParams()
  if (folderId) params.set('folder', folderId)
  if (eventId) params.set('returnEventId', eventId)
  if (eventId && eventPermission) params.set('permission', eventPermission)
  return `/notes/${NEW_NOTE_ROUTE_ID}${params.size > 0 ? `?${params.toString()}` : ''}`
}

export const newNoteTargetFrom = (params: URLSearchParams, eventId: string | null): NewNoteTarget => {
  const permission = params.get('permission') ?? ''
  return {
    folderId: params.get('folder'),
    eventId,
    ...(EVENT_PERMISSIONS.includes(permission) ? { eventPermission: permission as NoteEventSharePermission } : {}),
  }
}
