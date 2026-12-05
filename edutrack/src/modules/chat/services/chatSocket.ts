import { io, type Socket } from 'socket.io-client'

import { API_ORIGIN } from '@/shared/api/httpClient'
import type {
  ChatConversationReadEvent,
  ChatConversationUpdatedEvent,
  ChatGroupInvitationReceivedEvent,
  ChatGroupMembershipAddedEvent,
  ChatGroupMembershipRemovedEvent,
  ChatMessage,
  ChatMessagePinUpdatedEvent,
  ChatMessagePollUpdatedEvent,
  ChatMessageReactionUpdatedEvent,
  ChatMessageUpdatedEvent,
  ChatPresence,
  ChatTypingEvent,
  DirectChatMessage,
  DirectMessageReactionUpdatedEvent,
} from '@/modules/chat/models/chat.types'

interface SocketAcknowledgement {
  success: boolean
  code?: string
  message?: string
}

interface ServerToClientEvents {
  'chat:message-created': (message: ChatMessage) => void
  'chat:message-updated': (payload: ChatMessageUpdatedEvent) => void
  'chat:message-reaction-updated': (payload: ChatMessageReactionUpdatedEvent) => void
  'chat:message-pin-updated': (payload: ChatMessagePinUpdatedEvent) => void
  'chat:message-poll-updated': (payload: ChatMessagePollUpdatedEvent) => void
  'chat:direct-message-created': (message: DirectChatMessage) => void
  'chat:direct-message-reaction-updated': (payload: DirectMessageReactionUpdatedEvent) => void
  'chat:conversation-updated': (payload: ChatConversationUpdatedEvent) => void
  'chat:conversation-read': (payload: ChatConversationReadEvent) => void
  'chat:group-membership-removed': (payload: ChatGroupMembershipRemovedEvent) => void
  'chat:group-membership-added': (payload: ChatGroupMembershipAddedEvent) => void
  'chat:group-invitation-received': (payload: ChatGroupInvitationReceivedEvent) => void
  'chat:typing': (payload: ChatTypingEvent) => void
  'chat:presence-changed': (presence: ChatPresence) => void
}

interface ClientToServerEvents {
  'chat:join-group': (
    payload: { groupId: string },
    acknowledge?: (result: SocketAcknowledgement) => void,
  ) => void
  'chat:leave-group': (payload: { groupId: string }) => void
  'chat:join-direct-conversation': (
    payload: { conversationId: string },
    acknowledge?: (result: SocketAcknowledgement) => void,
  ) => void
  'chat:leave-direct-conversation': (payload: { conversationId: string }) => void
  'chat:typing-start': (payload: { conversationType: 'group' | 'direct'; conversationId: string }) => void
  'chat:typing-stop': (payload: { conversationType: 'group' | 'direct'; conversationId: string }) => void
}

export type ChatSocket = Socket<ServerToClientEvents, ClientToServerEvents>

export const createChatSocket = (): ChatSocket => io(
  API_ORIGIN || window.location.origin,
  {
    path: '/api/v1/socket.io',
    withCredentials: true,
    autoConnect: false,
  },
)
