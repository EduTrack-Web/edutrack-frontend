import { shrinkImage } from '@/shared/media/shrinkImage'
import { request, requestBlob } from '@/shared/api/httpClient'
import type { ApiSuccess } from '@/modules/auth/models/AuthUser'
import type { NoteSuggestion } from '@/modules/notes/models/noteFromMessage'
import { NOTE_CONTENT_FORMAT } from '@/modules/notes/models/noteContentFormat'
import type {
  BlankNote,
  NoteAccessRequestItem,
  NoteCommentAnchor,
  NoteCommentItem,
  NoteDetail,
  LinkedCalendarEvent,
  LinkedNote,
  NoteEventSharePermission,
  NoteFolder,
  NoteFolderSharing,
  NoteFileInfo,
  NoteLinkedFolder,
  NoteLinkTarget,
  NoteImageUploadResult,
  NoteListItem,
  NoteListView,
  NoteCollaborator,
  NotePermission,
  NotePlacement,
  NoteShareUser,
  NoteTag,
  TrashedNoteSummary,
  UpdateNoteInput,
} from '@/modules/notes/models/notes.types'

const occurrenceQuery = (occurrence?: string) => occurrence ? `?${new URLSearchParams({ occurrence })}` : ''
const targetQuery = (target?: NoteLinkTarget) => target ? `?${new URLSearchParams({ ...target })}` : ''

export const notesApi = {
  getNotes: (query = '', tagIds: string[] = []) => {
    const search = new URLSearchParams()
    if (query.trim()) search.set('q', query.trim())
    if (tagIds.length > 0) search.set('tagIds', tagIds.join(','))
    const suffix = search.size > 0 ? `?${search.toString()}` : ''
    return request<ApiSuccess<{
      notes: NoteListItem[]
      invalidTagIds: string[]
      folders?: NoteFolder[]
      sharedFolders?: NoteFolder[]
      defaultView?: NoteListView
    }>>(`/notes${suffix}`)
  },
  createNote: (folderId: string | null = null) =>
    request<ApiSuccess<{ note: NoteDetail }>>('/notes', {
      method: 'POST',
      ...(folderId ? { body: JSON.stringify({ folderId }) } : {}),
    }),
  suggestFromMessage: (text: string) =>
    request<ApiSuccess<{ suggestion: NoteSuggestion }>>('/notes/ai-suggestions', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  getBlankNotes: () => request<ApiSuccess<{ notes: BlankNote[] }>>('/notes/blank'),
  updatePlacement: (noteId: string, placement: Partial<NotePlacement>) =>
    request<ApiSuccess<{ placement: NotePlacement }>>(`/notes/${noteId}/placement`, {
      method: 'PATCH',
      body: JSON.stringify(placement),
    }),
  moveNotes: (noteIds: string[], folderId: string | null) =>
    request<ApiSuccess<{ noteIds: string[]; folderId: string | null }>>('/notes/placements', {
      method: 'PATCH',
      body: JSON.stringify({ noteIds, folderId }),
    }),
  moveNotesToTrash: (noteIds: string[]) =>
    request<ApiSuccess<{ noteIds: string[] }>>('/notes/trash', {
      method: 'POST',
      body: JSON.stringify({ noteIds }),
    }),
  setDefaultView: (defaultView: NoteListView) =>
    request<ApiSuccess<{ defaultView: NoteListView }>>('/notes/preferences', {
      method: 'PUT',
      body: JSON.stringify({ defaultView }),
    }),
  getFolders: () =>
    request<ApiSuccess<{ folders: NoteFolder[]; sharedFolders?: NoteFolder[] }>>('/note-folders'),
  getFolderSharing: (folderId: string) =>
    request<ApiSuccess<NoteFolderSharing>>(`/note-folders/${folderId}/sharing`),
  searchFolderUsers: (folderId: string, query: string) =>
    request<ApiSuccess<{ users: NoteShareUser[] }>>(
      `/note-folders/${folderId}/collaborator-candidates?q=${encodeURIComponent(query)}`,
    ),
  setFolderCollaborator: (folderId: string, userId: string, permission: NotePermission) =>
    request<ApiSuccess<{ collaborator: NoteCollaborator }>>(`/note-folders/${folderId}/collaborators`, {
      method: 'PUT',
      body: JSON.stringify({ userId, permission }),
    }),
  removeFolderCollaborator: (folderId: string, userId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/note-folders/${folderId}/collaborators/${userId}`, { method: 'DELETE' }),
  linkFolderEvent: (
    folderId: string,
    eventId: string,
    eventPermission: NoteEventSharePermission,
    target?: NoteLinkTarget,
  ) =>
    request<ApiSuccess<{ event: LinkedCalendarEvent }>>(`/note-folders/${folderId}/events`, {
      method: 'POST',
      body: JSON.stringify({ eventId, eventPermission, ...target }),
    }),
  updateFolderEvent: (folderId: string, eventId: string, eventPermission: NoteEventSharePermission) =>
    request<ApiSuccess<Record<string, never>>>(`/note-folders/${folderId}/events/${eventId}`, {
      method: 'PATCH',
      body: JSON.stringify({ eventPermission }),
    }),
  unlinkFolderEvent: (folderId: string, eventId: string, target?: NoteLinkTarget) =>
    request<ApiSuccess<Record<string, never>>>(`/note-folders/${folderId}/events/${eventId}${targetQuery(target)}`, { method: 'DELETE' }),
  getEventFolders: (eventId: string, occurrence?: string) =>
    request<ApiSuccess<{ folders: NoteLinkedFolder[]; canScope?: boolean }>>(
      `/note-folders/events/${eventId}${occurrenceQuery(occurrence)}`,
    ),
  createFolder: (name: string, parentId: string | null) =>
    request<ApiSuccess<{ folder: NoteFolder }>>('/note-folders', {
      method: 'POST',
      body: JSON.stringify({ name, parentId }),
    }),
  updateFolder: (folderId: string, update: { name?: string; parentId?: string | null }) =>
    request<ApiSuccess<{ folder: NoteFolder }>>(`/note-folders/${folderId}`, {
      method: 'PATCH',
      body: JSON.stringify(update),
    }),
  deleteFolder: (folderId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/note-folders/${folderId}`, { method: 'DELETE' }),
  duplicateNote: (noteId: string, language: 'vi' | 'en') =>
    request<ApiSuccess<{ note: NoteDetail }>>(`/notes/${noteId}/copies`, {
      method: 'POST',
      body: JSON.stringify({ language }),
    }),
  getNote: (noteId: string) =>
    request<ApiSuccess<{ note: NoteDetail; contentFormat?: number }>>(`/notes/${noteId}`),
  searchLinkableEvents: (query: string, from: string, to: string) => {
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    return request<ApiSuccess<{ events: LinkedCalendarEvent[] }>>(`/notes/linkable-events?${params}`)
  },
  getLinkedEvents: (noteId: string) =>
    request<ApiSuccess<{ events: LinkedCalendarEvent[] }>>(`/notes/${noteId}/events`),
  getLinkedNotes: (eventId: string, occurrence?: string) =>
    request<ApiSuccess<{ notes: LinkedNote[]; canScope?: boolean }>>(
      `/notes/events/${eventId}/linked-notes${occurrenceQuery(occurrence)}`,
    ),
  createLinkedNote: (
    eventId: string,
    eventPermission: NoteEventSharePermission = 'view',
    target?: NoteLinkTarget,
  ) =>
    request<ApiSuccess<{ note: NoteDetail & { eventPermission: NoteEventSharePermission } }>>(
      `/notes/events/${eventId}/linked-notes`,
      {
        method: 'POST',
        body: JSON.stringify({ eventPermission, ...target }),
      },
    ),
  linkEvent: (
    noteId: string,
    eventId: string,
    eventPermission?: NoteEventSharePermission,
    target?: NoteLinkTarget,
  ) =>
    request<ApiSuccess<{ event: LinkedCalendarEvent }>>(`/notes/${noteId}/events`, {
      method: 'POST',
      body: JSON.stringify({
        eventId,
        ...(eventPermission ? { eventPermission } : {}),
        ...target,
      }),
    }),
  updateLinkedEventPermission: (
    noteId: string,
    eventId: string,
    eventPermission: NoteEventSharePermission,
  ) =>
    request<ApiSuccess<{ link: { noteId: string; eventId: string; eventPermission: NoteEventSharePermission } }>>(
      `/notes/${noteId}/events/${eventId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ eventPermission }),
      },
    ),
  unlinkEvent: (noteId: string, eventId: string, target?: NoteLinkTarget) =>
    request<ApiSuccess<Record<string, never>>>(`/notes/${noteId}/events/${eventId}${targetQuery(target)}`, { method: 'DELETE' }),
  updateNote: (noteId: string, payload: UpdateNoteInput, isRich = false) =>
    request<ApiSuccess<{ note: NoteDetail }>>(`/notes/${noteId}`, {
      method: 'PATCH',
      body: JSON.stringify({ ...payload, ...(isRich ? { contentFormat: NOTE_CONTENT_FORMAT } : {}) }),
    }),
  moveToTrash: (noteId: string) =>
    request<ApiSuccess<{ note: TrashedNoteSummary }>>(`/notes/${noteId}`, { method: 'DELETE' }),
  getTrashedNotes: () => request<ApiSuccess<{ notes: TrashedNoteSummary[] }>>('/trash/notes'),
  restoreNote: (noteId: string) =>
    request<ApiSuccess<{ note: NoteDetail }>>(`/trash/notes/${noteId}`, { method: 'PUT' }),
  deletePermanently: (noteId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/trash/notes/${noteId}`, { method: 'DELETE' }),
  getTags: () => request<ApiSuccess<{ tags: NoteTag[] }>>('/note-tags'),
  createTag: (name: string, color: string) =>
    request<ApiSuccess<{ tag: NoteTag }>>('/note-tags', {
      method: 'POST',
      body: JSON.stringify({ name, color }),
    }),
  updateTag: (tagId: string, name: string, color: string) =>
    request<ApiSuccess<{ tag: NoteTag }>>(`/note-tags/${tagId}`, {
      method: 'PATCH',
      body: JSON.stringify({ name, color }),
    }),
  deleteTag: (tagId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/note-tags/${tagId}`, { method: 'DELETE' }),
  getNoteTags: (noteId: string) => request<ApiSuccess<{ tags: NoteTag[] }>>(`/notes/${noteId}/tags`),
  setNoteTags: (noteId: string, tagIds: string[]) =>
    request<ApiSuccess<{ tags: NoteTag[] }>>(`/notes/${noteId}/tags`, {
      method: 'PUT',
      body: JSON.stringify({ tagIds }),
    }),
  removeNoteTag: (noteId: string, tagId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/notes/${noteId}/tags/${tagId}`, { method: 'DELETE' }),
  getCollaborators: (noteId: string) =>
    request<ApiSuccess<{
      owner: NoteShareUser
      collaborators: NoteCollaborator[]
      sharedFolder?: { id: string; name: string } | null
    }>>(`/notes/${noteId}/collaborators`),
  searchShareUsers: (noteId: string, query: string) =>
    request<ApiSuccess<{ users: NoteShareUser[] }>>(`/notes/${noteId}/collaborator-candidates?q=${encodeURIComponent(query)}`),
  setCollaborator: (noteId: string, userId: string, permission: NotePermission) =>
    request<ApiSuccess<{ collaborator: NoteCollaborator }>>(`/notes/${noteId}/collaborators`, {
      method: 'PUT',
      body: JSON.stringify({ userId, permission }),
    }),
  removeCollaborator: (noteId: string, userId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/notes/${noteId}/collaborators/${userId}`, { method: 'DELETE' }),
  getComments: (noteId: string) =>
    request<ApiSuccess<{ comments: NoteCommentItem[] }>>(`/notes/${noteId}/comments`),
  createComment: (noteId: string, content: string, quote?: string, anchor?: NoteCommentAnchor | null) =>
    request<ApiSuccess<{ comment: NoteCommentItem }>>(`/notes/${noteId}/comments`, {
      method: 'POST',
      body: JSON.stringify({
        content,
        ...(quote?.trim() ? { quote: quote.trim(), ...(anchor ? { anchor } : {}) } : {}),
      }),
    }),
  deleteComment: (noteId: string, commentId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/notes/${noteId}/comments/${commentId}`, { method: 'DELETE' }),
  createAccessRequest: (noteId: string, requestedPermission?: NotePermission, message = '') =>
    request<ApiSuccess<{ request: NoteAccessRequestItem }>>(`/notes/${noteId}/access-requests`, {
      method: 'POST',
      body: JSON.stringify({
        ...(requestedPermission ? { requestedPermission } : {}),
        ...(message.trim() ? { message: message.trim() } : {}),
      }),
    }),
  getAccessRequests: (noteId: string) =>
    request<ApiSuccess<{ requests: NoteAccessRequestItem[] }>>(`/notes/${noteId}/access-requests`),
  getUnseenAccessRequestCount: () =>
    request<ApiSuccess<{ unseenCount: number }>>('/notes/access-requests/unseen-count'),
  markAccessRequestsSeen: (noteId?: string) =>
    request<ApiSuccess<{ unseenCount: number }>>('/notes/access-requests/seen', {
      method: 'POST',
      body: JSON.stringify(noteId ? { noteId } : {}),
    }),
  respondAccessRequest: (
    noteId: string,
    requestId: string,
    decision: 'approved' | 'rejected',
    permission?: NotePermission,
  ) =>
    request<ApiSuccess<{ request: NoteAccessRequestItem }>>(`/notes/${noteId}/access-requests/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        decision,
        ...(permission ? { permission } : {}),
      }),
    }),
  uploadImage: async (file: File) => {
    const body = new FormData()
    body.append('image', await shrinkImage(file, 2000))
    return request<ApiSuccess<{ image: NoteImageUploadResult }>>('/note-images', { method: 'POST', body })
  },
  uploadFile: (noteId: string, file: File) => {
    const body = new FormData()
    body.append('file', file)
    return request<ApiSuccess<{ file: NoteFileInfo }>>(`/notes/${noteId}/files`, { method: 'POST', body })
  },
  getFile: (noteId: string, fileId: string) => requestBlob(`/notes/${noteId}/files/${fileId}`),
}

