import { useContext } from 'react'

import type { ChatPresence } from '@/modules/chat/models/chat.types'
import { ChatPresenceContext } from '@/modules/chat/viewmodels/chatPresenceContext'

export const useChatPresence = (fallback: ChatPresence): { presence: ChatPresence; now: number } => {
  const context = useContext(ChatPresenceContext)
  if (!context) throw new Error('useChatPresence must be used inside ChatPresenceProvider')
  if (!context.showActivityStatus) {
    return {
      presence: { userId: fallback.userId, isOnline: false },
      now: context.now,
    }
  }
  return {
    presence: context.presenceByUserId.get(fallback.userId) ?? fallback,
    now: context.now,
  }
}

export const useChatPrivacyState = () => {
  const context = useContext(ChatPresenceContext)
  if (!context) throw new Error('useChatPrivacyState must be used inside ChatPresenceProvider')
  return {
    showActivityStatus: context.showActivityStatus,
    showReadReceipts: context.showReadReceipts,
    soundEnabled: context.soundEnabled,
    messageBannerEnabled: context.messageBannerEnabled,
    composerGuideSeen: context.composerGuideSeen,
    markComposerGuideSeen: context.markComposerGuideSeen,
    updatePrivacyState: context.updatePrivacyState,
  }
}
