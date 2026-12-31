import type { Socket } from 'socket.io-client'

import type {
  NoteCommentItem,
  NotePresenceViewer,
  NoteRealtimeUpdatePayload,
  NoteRemoteCursor,
} from '@/modules/notes/models/notes.types'
import { createRealtimeSocket } from '@/shared/api/realtimeSocket'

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
  'notes:access-changed': (payload: { noteId: string }) => void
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

export const createNotesSocket = (): NotesSocket => createRealtimeSocket('/notes')
