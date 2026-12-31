import type { NoteBackground } from '@/modules/notes/config/notes.config'

export interface NoteContentMark {
  type: 'bold' | 'italic' | 'underline' | 'strike' | 'highlight' | 'link' | 'textStyle'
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
export type NoteEventSharePermission = 'none' | NotePermission
export type NoteAccessRole = 'owner' | NotePermission

export interface NoteAccess {
  role: NoteAccessRole
  canEdit: boolean
  canComment: boolean
  canManageAccess: boolean
  isSharedWithMe: boolean
  sharedFolderId?: string
  canTrash?: boolean
}

export interface NoteShareUser {
  id: string
  fullName: string
  username: string
  avatarUrl?: string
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
  owner?: NoteShareUser
  pendingAccessRequestCount?: number | undefined
  isPinned?: boolean | undefined
  folderId?: string | null | undefined
}

export interface NoteListItem extends NoteSummary {
  tags: NoteTag[]
}

export interface NoteDetail extends NoteSummary {
  content: NoteContentNode
  hasPendingAccessRequest?: boolean
}

export interface LinkedCalendarEvent {
  id: string
  entryType?: 'event' | 'task'
  title: string
  startDate: string
  endDate: string
  occurrences?: NoteLinkDayRange[]
  occurrenceDate?: string
  eventPermission?: NoteEventSharePermission
  canManageEventPermission?: boolean
}

export type NoteLinkScope = 'this' | 'following' | 'all'

export interface NoteLinkTarget {
  scope: NoteLinkScope
  occurrence: string
}

export interface NoteLinkDayRange {
  from: string | null
  to: string | null
}

export interface LinkedNote {
  id: string
  title: string
  canEdit: boolean
  eventPermission?: NoteEventSharePermission
  canManageEventPermission?: boolean
  occurrences?: NoteLinkDayRange[]
}

export interface TrashedNoteSummary extends NoteSummary {
  deletedAt: string
  purgeAt: string
  deletedBy?: NoteShareUser
}

export interface NoteTag {
  id: string
  name: string
  color: string
  createdAt: string
}

export type NoteListView = 'all' | 'tags' | 'folders'

export interface BlankNote {
  id: string
  title: string
}

export interface NoteFolder {
  id: string
  name: string
  parentId: string | null
  isShared?: boolean
  permission?: NotePermission
  owner?: NoteShareUser
}

export interface NoteFolderSharing {
  collaborators: NoteCollaborator[]
  events: (LinkedCalendarEvent & { eventPermission: NoteEventSharePermission })[]
  inheritedFrom: { id: string; name: string }[]
}

export interface NoteLinkedFolder {
  id: string
  name: string
  role: NoteAccessRole
  eventPermission: NoteEventSharePermission
  occurrences?: NoteLinkDayRange[]
}

export interface NotePlacement {
  isPinned: boolean
  folderId: string | null
}

export interface NoteCollaborator extends NoteShareUser {
  permission: NotePermission
  isCurrentUser: boolean
}

export interface NotePresenceViewer extends NoteShareUser {
  role: NoteAccessRole
}

export interface NoteRemoteCursor {
  noteId: string
  userId: string
  fullName: string
  username: string
  role: NoteAccessRole
  from: number
  to: number
  color: string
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

export interface NoteCommentAnchor {
  before: string
  after: string
  start: number
}

export interface NoteCommentItem {
  id: string
  noteId: string
  content: string
  quote?: string
  anchor?: NoteCommentAnchor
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

export interface NoteFileInfo {
  id: string
  name: string
  size: number
  mimeType: string
}

export interface NoteImageUploadResult {
  src: string
  publicId: string
  width: number
  height: number
  format: 'jpg' | 'jpeg' | 'png' | 'webp'
}
