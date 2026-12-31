import { createContext } from 'react'

import type { ChatPresence } from '@/modules/chat/models/chat.types'

export interface ChatPresenceContextValue {
  presenceByUserId: ReadonlyMap<string, ChatPresence>
  now: number
  showActivityStatus: boolean
  showReadReceipts: boolean
  soundEnabled: boolean
  messageBannerEnabled: boolean
  composerGuideSeen: boolean
  markComposerGuideSeen: () => void
  updatePrivacyState: (next: {
    showActivityStatus?: boolean
    showReadReceipts?: boolean
    soundEnabled?: boolean
    messageBannerEnabled?: boolean
  }) => void
}

export const ChatPresenceContext = createContext<ChatPresenceContextValue | null>(null)
