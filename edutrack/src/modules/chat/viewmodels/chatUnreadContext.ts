import { createContext, useContext } from 'react'

import type {
  ChatGroupSummary,
  DirectConversationSummary,
} from '@/modules/chat/models/chat.types'

export interface ChatUnreadContextValue {
  unreadConversationCount: number
  unseenRequestCount: number
  markRequestsSeen: () => Promise<void>
  syncUnreadFromLists: (
    groups: readonly ChatGroupSummary[],
    directConversations: readonly DirectConversationSummary[],
  ) => void
}

export const ChatUnreadContext = createContext<ChatUnreadContextValue>({
  unreadConversationCount: 0,
  unseenRequestCount: 0,
  markRequestsSeen: async () => undefined,
  syncUnreadFromLists: () => undefined,
})

export function useChatUnread() {
  return useContext(ChatUnreadContext)
}
