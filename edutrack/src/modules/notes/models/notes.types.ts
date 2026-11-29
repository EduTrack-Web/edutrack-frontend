import type { NoteBackground } from '@/modules/notes/config/notes.config'

export interface NoteContentMark {
  type: 'bold' | 'italic' | 'underline' | 'textStyle'
  attrs?: Record<string, unknown>
}

export interface NoteContentNode {
  type: string
  attrs?: Record<string, unknown>
  content?: NoteContentNode[]
  marks?: NoteContentMark[]
  text?: string
}

export type NotePermission = 'view' | 'comment' | 'edit'
export type NoteAccessRole = 'owner' | NotePermission

export interface NoteAccess {
  role: NoteAccessRole
  canEdit: boolean
  canComment: boolean
  canManageAccess: boolean
  isSharedWithMe: boolean
}

export interface NoteSummary {
  id: string
  title: string
  preview: string
  contentPreview: NoteContentNode
  background: NoteBackground
  version: number
  createdAt: string
  updatedAt: string
  access: NoteAccess
}

export interface NoteListItem extends NoteSummary {
  tags: NoteTag[]
}

export interface NoteDetail extends NoteSummary {
  content: NoteContentNode
}

export interface LinkedCalendarEvent {
  id: string
  title: string
  startDate: string
  endDate: string
}

export interface LinkedNote {
  id: string
  title: string
  canEdit: boolean
}

export interface TrashedNoteSummary extends NoteSummary {
  deletedAt: string
  purgeAt: string
}

export interface NoteTag {
  id: string
  name: string
  color: string
  createdAt: string
}

export interface NoteShareUser {
  id: string
  fullName: string
  username: string
  avatarUrl?: string
}

export interface NoteCollaborator extends NoteShareUser {
  permission: NotePermission
  isCurrentUser: boolean
}

export interface NotePresenceViewer extends NoteShareUser {
  role: NoteAccessRole
}

export interface NoteRealtimeUpdatePayload {
  noteId: string
  updatedBy: string
  note: {
    id: string
    title: string
    content: NoteContentNode
    background: NoteBackground
    version: number
    updatedAt: string
  }
}

export interface NoteCommentItem {
  id: string
  noteId: string
  content: string
  quote?: string
  createdAt: string
  author: NoteShareUser
  canDelete: boolean
}

export interface NoteAccessRequestItem {
  id: string
  noteId: string
  requestedPermission: NotePermission
  message: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
  requester: NoteShareUser
}

export interface UpdateNoteInput {
  title: string
  content: NoteContentNode
  background: NoteBackground
}

export interface NoteImageUploadResult {
  src: string
  publicId: string
  width: number
  height: number
  format: 'jpg' | 'jpeg' | 'png' | 'webp'
}
