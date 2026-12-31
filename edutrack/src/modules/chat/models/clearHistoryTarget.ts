import type { DirectConversationSummary } from '@/modules/chat/models/chat.types'

export interface ClearHistoryTarget {
  conversationType: 'group' | 'direct'
  conversationId: string
  name: string
  isSelf?: boolean
}

export const directClearTarget = (
  conversation: DirectConversationSummary,
  currentUserId: string,
  selfName: string,
): ClearHistoryTarget => {
  const isSelf = conversation.participant.id === currentUserId
  return {
    conversationType: 'direct',
    conversationId: conversation.id,
    name: isSelf ? selfName : conversation.participant.fullName,
    ...(isSelf ? { isSelf } : {}),
  }
}
