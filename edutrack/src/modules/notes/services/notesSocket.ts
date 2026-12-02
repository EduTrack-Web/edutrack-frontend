import { io, type Socket } from 'socket.io-client'

import type {
  NoteCommentItem,
  NotePresenceViewer,
  NoteRealtimeUpdatePayload,
  NoteRemoteCursor,
} from '@/modules/notes/models/notes.types'
import { API_ORIGIN } from '@/shared/api/httpClient'

interface NoteSocketAcknowledgement {
  success: boolean
  code?: string
  message?: string
  viewers?: NotePresenceViewer[]
}

export type NoteRemoteCursorEventPayload = Omit<NoteRemoteCursor, 'color'>

interface ServerToClientEvents {
  'notes:presence-updated': (payload: { noteId: string; viewers: NotePresenceViewer[] }) => void
  'notes:updated': (payload: NoteRealtimeUpdatePayload) => void
  'notes:comment-created': (payload: { noteId: string; comment: NoteCommentItem }) => void
  'notes:comment-deleted': (payload: { noteId: string; commentId: string }) => void
  'notes:cursor-updated': (payload: NoteRemoteCursorEventPayload) => void
  'notes:cursor-removed': (payload: { noteId: string; userId: string }) => void
}

interface ClientToServerEvents {
  'notes:join': (
    payload: { noteId: string },
    acknowledge?: (result: NoteSocketAcknowledgement) => void,
  ) => void
  'notes:leave': (payload: { noteId: string }) => void
  'notes:cursor': (payload: { noteId: string; from: number; to: number }) => void
}

export type NotesSocket = Socket<ServerToClientEvents, ClientToServerEvents>

export const createNotesSocket = (): NotesSocket => io(
  `${API_ORIGIN || window.location.origin}/notes`,
  {
    path: '/api/v1/socket.io',
    withCredentials: true,
    autoConnect: false,
  },
)
