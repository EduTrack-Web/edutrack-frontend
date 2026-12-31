import type { Socket } from 'socket.io-client'

import type { UserProfileUpdate } from '@/shared/models/userProfilePatch'
import { createRealtimeSocket } from '@/shared/api/realtimeSocket'
import type {
  ChatConversationClearedEvent,
  ChatConversationReadEvent,
  ChatConversationUpdatedEvent,
  ChatGroupInvitationReceivedEvent,
  ChatGroupMembershipAddedEvent,
  ChatGroupMembershipRemovedEvent,
  ChatGroupUpdatedEvent,
  ChatMessage,
  ChatMessagePinUpdatedEvent,
  ChatMessagePollUpdatedEvent,
  ChatMessageReactionUpdatedEvent,
  ChatMessageUpdatedEvent,
  ChatPresence,
  ChatRequestsChangedEvent,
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
  'notification:created': () => void
  'notification:changed': () => void
  'chat:message-created': (message: ChatMessage) => void
  'chat:message-updated': (payload: ChatMessageUpdatedEvent) => void
  'chat:message-reaction-updated': (payload: ChatMessageReactionUpdatedEvent) => void
  'chat:message-pin-updated': (payload: ChatMessagePinUpdatedEvent) => void
  'chat:message-poll-updated': (payload: ChatMessagePollUpdatedEvent) => void
  'chat:direct-message-created': (message: DirectChatMessage) => void
  'chat:direct-message-reaction-updated': (payload: DirectMessageReactionUpdatedEvent) => void
  'chat:conversation-updated': (payload: ChatConversationUpdatedEvent) => void
  'chat:conversation-read': (payload: ChatConversationReadEvent) => void
  'chat:conversation-cleared': (payload: ChatConversationClearedEvent) => void
  'chat:group-updated': (payload: ChatGroupUpdatedEvent) => void
  'chat:group-membership-removed': (payload: ChatGroupMembershipRemovedEvent) => void
  'chat:group-membership-added': (payload: ChatGroupMembershipAddedEvent) => void
  'chat:group-invitation-received': (payload: ChatGroupInvitationReceivedEvent) => void
  'chat:requests-changed': (payload: ChatRequestsChangedEvent) => void
  'chat:typing': (payload: ChatTypingEvent) => void
  'chat:presence-changed': (presence: ChatPresence) => void
  'user:profile-updated': (payload: UserProfileUpdate) => void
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

export const createChatSocket = (): ChatSocket => createRealtimeSocket()
