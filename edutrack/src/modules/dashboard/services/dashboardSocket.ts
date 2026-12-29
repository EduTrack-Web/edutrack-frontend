import type { Socket } from 'socket.io-client'

import { createRealtimeSocket } from '@/shared/api/realtimeSocket'

export interface DashboardEventChangedPayload {
  action: 'created' | 'updated' | 'deleted' | 'completed'
  eventId?: string
}

export interface DashboardNoteChangedPayload {
  action: 'created' | 'updated' | 'trashed' | 'restored' | 'deleted'
  noteId: string
  title?: string
  updatedAt?: string
}

export interface DashboardMessageChangedPayload {
  action: 'created' | 'read'
  conversationType: 'direct' | 'group'
  conversationId: string
}

interface ServerToClientEvents {
  'dashboard:event-changed': (payload: DashboardEventChangedPayload) => void
  'dashboard:note-changed': (payload: DashboardNoteChangedPayload) => void
  'dashboard:message-changed': (payload: DashboardMessageChangedPayload) => void
}

export type DashboardSocket = Socket<ServerToClientEvents>

export const createDashboardSocket = (): DashboardSocket => createRealtimeSocket('/dashboard')
