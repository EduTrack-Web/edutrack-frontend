import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type { ChatPresence } from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { createChatSocket } from '@/modules/chat/services/chatSocket'
import { ChatPresenceContext } from '@/modules/chat/viewmodels/chatPresenceContext'

export function ChatPresenceProvider({ children }: PropsWithChildren) {
  const { user } = useAuth()
  const [presenceByUserId, setPresenceByUserId] = useState<ReadonlyMap<string, ChatPresence>>(() => new Map())
  const [now, setNow] = useState(Date.now)
  const [showActivityStatus, setShowActivityStatus] = useState(true)
  const [showReadReceipts, setShowReadReceipts] = useState(true)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [messageBannerEnabled, setMessageBannerEnabled] = useState(true)
  const [composerGuideSeen, setComposerGuideSeen] = useState(true)

  useEffect(() => {
    if (!user?.id) return undefined
    let active = true
    void chatApi.getPreferences()
      .then((res) => {
        if (!active) return
        setShowActivityStatus(res.data.preferences.showActivityStatus)
        setShowReadReceipts(res.data.preferences.showReadReceipts)
        setSoundEnabled(res.data.preferences.soundEnabled)
        setMessageBannerEnabled(res.data.preferences.messageBannerEnabled)
        setComposerGuideSeen(res.data.composerGuideSeen ?? true)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [user?.id])

  useEffect(() => {
    const socket = createChatSocket()
    const handlePresence = (presence: ChatPresence) => {
      setPresenceByUserId((current) => {
        const next = new Map(current)
        next.set(presence.userId, presence)
        return next
      })
    }
    socket.on('chat:presence-changed', handlePresence)
    socket.connect()
    return () => {
      socket.off('chat:presence-changed', handlePresence)
      socket.disconnect()
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const markComposerGuideSeen = useCallback(() => {
    setComposerGuideSeen(true)
    void chatApi.markComposerGuideSeen().catch(() => undefined)
  }, [])

  const updatePrivacyState = useCallback((next: {
    showActivityStatus?: boolean
    showReadReceipts?: boolean
    soundEnabled?: boolean
    messageBannerEnabled?: boolean
  }) => {
    if (next.showActivityStatus !== undefined) setShowActivityStatus(next.showActivityStatus)
    if (next.showReadReceipts !== undefined) setShowReadReceipts(next.showReadReceipts)
    if (next.soundEnabled !== undefined) setSoundEnabled(next.soundEnabled)
    if (next.messageBannerEnabled !== undefined) setMessageBannerEnabled(next.messageBannerEnabled)
  }, [])

  const value = useMemo(
    () => ({
      presenceByUserId,
      now,
      showActivityStatus,
      showReadReceipts,
      soundEnabled,
      messageBannerEnabled,
      composerGuideSeen,
      markComposerGuideSeen,
      updatePrivacyState,
    }),
    [
      now,
      presenceByUserId,
      showActivityStatus,
      showReadReceipts,
      soundEnabled,
      messageBannerEnabled,
      composerGuideSeen,
      markComposerGuideSeen,
      updatePrivacyState,
    ],
  )
  return <ChatPresenceContext.Provider value={value}>{children}</ChatPresenceContext.Provider>
}
