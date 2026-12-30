import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type {
  ChatConversationClearedEvent,
  ChatConversationReadEvent,
  ChatConversationUpdatedEvent,
  ChatGroupMembershipRemovedEvent,
  ChatGroupSummary,
  ChatAttachmentPreview, ChatUserSummary,
  DirectConversationSummary,
} from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { playChatNotificationSound } from '@/modules/chat/services/chatNotificationSound'
import { createChatSocket } from '@/modules/chat/services/chatSocket'
import { useChatPrivacyState } from '@/modules/chat/viewmodels/useChatPresence'
import { ChatUnreadContext } from '@/modules/chat/viewmodels/chatUnreadContext'
import { requestNotificationsRefresh } from '@/modules/notifications/services/notificationEvents'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatAvatarUrl } from '@/shared/api/httpClient'
import { notifyUserProfileUpdated, useUserProfilePatch } from '@/shared/viewmodels/useUserProfilePatch'

interface IncomingMessageBannerItem {
  id: string
  conversationType: 'group' | 'direct'
  conversationId: string
  conversationName?: string
  sender: ChatUserSummary
  content: string
  invitedGroupName?: string
  attachment?: ChatAttachmentPreview
}

const BANNER_AUTO_DISMISS_MS = 6000

const activeKeyFromPathname = (pathname: string): string | null => {
  const groupMatch = pathname.match(/^\/chat\/groups\/([^/?#]+)/)
  if (groupMatch?.[1]) return `group:${groupMatch[1]}`
  const directMatch = pathname.match(/^\/chat\/conversations\/([^/?#]+)/)
  if (directMatch?.[1]) return `direct:${directMatch[1]}`
  return null
}

export function ChatUnreadProvider({ children }: PropsWithChildren) {
  const { user } = useAuth()
  const { t } = useTranslation()
  const currentUserId = user?.id ?? ''
  const location = useLocation()
  const navigate = useNavigate()
  const { soundEnabled, messageBannerEnabled } = useChatPrivacyState()
  const activeKeyRef = useRef<string | null>(null)
  const isInChat = location.pathname === '/chat' || location.pathname.startsWith('/chat/')
  const isInChatRef = useRef(isInChat)
  const soundEnabledRef = useRef(soundEnabled)
  const bannerEnabledRef = useRef(messageBannerEnabled)
  const [unreadCountsByKey, setUnreadCountsByKey] = useState<ReadonlyMap<string, number>>(
    () => new Map(),
  )
  const [unseenRequestCount, setUnseenRequestCount] = useState(0)
  const [banners, setBanners] = useState<IncomingMessageBannerItem[]>([])
  useUserProfilePatch((patch) => {
    setBanners(patch)
  })

  useEffect(() => {
    activeKeyRef.current = activeKeyFromPathname(location.pathname)
    isInChatRef.current = isInChat
  }, [isInChat, location.pathname])

  useEffect(() => {
    soundEnabledRef.current = soundEnabled
  }, [soundEnabled])

  useEffect(() => {
    bannerEnabledRef.current = messageBannerEnabled
  }, [messageBannerEnabled])

  const dismissBanner = useCallback((id: string) => {
    setBanners((current) => current.filter((item) => item.id !== id))
  }, [])

  const syncUnreadFromLists = useCallback(
    (
      groups: readonly ChatGroupSummary[],
      directConversations: readonly DirectConversationSummary[],
    ) => {
      setUnreadCountsByKey(() => {
        const next = new Map<string, number>()
        for (const group of groups) {
          if (group.unreadCount > 0) next.set(`group:${group.id}`, group.unreadCount)
        }
        for (const conversation of directConversations) {
          if (conversation.unreadCount > 0) {
            next.set(`direct:${conversation.id}`, conversation.unreadCount)
          }
        }
        return next
      })
    },
    [],
  )

  const markRequestsSeen = useCallback(async () => {
    try {
      await chatApi.markRequestsSeen()
      setUnseenRequestCount(0)
      requestNotificationsRefresh()
    } catch {
      // Non-fatal.
    }
  }, [])

  useEffect(() => {
    if (!currentUserId) return undefined
    let active = true

    const loadUnseenRequests = async () => {
      try {
        const result = await chatApi.getUnseenRequestCount()
        if (active) setUnseenRequestCount(result.data.unseenCount)
      } catch {
        // Non-fatal background request sync.
      }
    }

    const loadInitial = async () => {
      // The chat layout loads the same lists and passes them here.
      if (/^\/chat(?!\/join\/)/.test(window.location.pathname)) return
      try {
        const [groupsResult, directResult] = await Promise.all([
          chatApi.getGroups(),
          chatApi.getDirectConversations(),
        ])
        if (active) {
          syncUnreadFromLists(groupsResult.data.groups, directResult.data.conversations)
        }
      } catch {
        // Non-fatal background unread sync.
      }
    }

    void loadInitial()
    void loadUnseenRequests()

    const socket = createChatSocket()
    let hasConnectedBefore = false
    const handleConnect = () => {
      if (hasConnectedBefore) {
        void loadInitial()
        void loadUnseenRequests()
        requestNotificationsRefresh()
      }
      hasConnectedBefore = true
    }
    const handleRequestsChanged = () => {
      void loadUnseenRequests()
      requestNotificationsRefresh()
    }
    const handleConversationUpdated = (event: ChatConversationUpdatedEvent) => {
      if (event.lastMessage.sender.id === currentUserId) return
      const key = `${event.conversationType}:${event.conversationId}`
      if (activeKeyRef.current === key) return

      setUnreadCountsByKey((current) => {
        const next = new Map(current)
        next.set(key, (next.get(key) ?? 0) + 1)
        return next
      })

      if (soundEnabledRef.current) {
        playChatNotificationSound()
      }

      if (bannerEnabledRef.current && !isInChatRef.current) {
        const bannerId = `${event.lastMessage.id}-${Date.now()}`
        const item: IncomingMessageBannerItem = {
          id: bannerId,
          conversationType: event.conversationType,
          conversationId: event.conversationId,
          ...(event.conversationName ? { conversationName: event.conversationName } : {}),
          sender: event.lastMessage.sender,
          content: event.lastMessage.content,
          ...(event.lastMessage.invitedGroupName ? { invitedGroupName: event.lastMessage.invitedGroupName } : {}),
          attachment: event.lastMessage.attachment,
        }
        setBanners((current) => [
          ...current.filter((entry) => entry.conversationType !== item.conversationType || entry.conversationId !== item.conversationId),
          item,
        ].slice(-3))
        window.setTimeout(() => {
          setBanners((current) => current.filter((entry) => entry.id !== bannerId))
        }, BANNER_AUTO_DISMISS_MS)
      }
    }

    const handleConversationRead = (event: ChatConversationReadEvent) => {
      if (event.userId !== currentUserId) return
      const key = `${event.conversationType}:${event.conversationId}`
      setUnreadCountsByKey((current) => {
        if (!current.has(key)) return current
        const next = new Map(current)
        next.delete(key)
        return next
      })
    }

    const handleConversationCleared = (event: ChatConversationClearedEvent) => {
      const key = `${event.conversationType}:${event.conversationId}`
      setUnreadCountsByKey((current) => {
        if (!current.has(key)) return current
        const next = new Map(current)
        next.delete(key)
        return next
      })
      setBanners((current) => current.filter((item) => `${item.conversationType}:${item.conversationId}` !== key))
      void loadInitial()
    }

    const handleGroupRemoved = (event: ChatGroupMembershipRemovedEvent) => {
      if (event.userId !== currentUserId) return
      const key = `group:${event.groupId}`
      setUnreadCountsByKey((current) => {
        if (!current.has(key)) return current
        const next = new Map(current)
        next.delete(key)
        return next
      })
    }

    socket.on('connect', handleConnect)
    const refreshNotifications = () => requestNotificationsRefresh()
    socket.on('notification:created', refreshNotifications)
    socket.on('notification:changed', refreshNotifications)
    socket.on('user:profile-updated', notifyUserProfileUpdated)
    socket.on('chat:requests-changed', handleRequestsChanged)
    socket.on('chat:group-invitation-received', refreshNotifications)
    socket.on('chat:conversation-updated', handleConversationUpdated)
    socket.on('chat:conversation-read', handleConversationRead)
    socket.on('chat:conversation-cleared', handleConversationCleared)
    socket.on('chat:group-membership-removed', handleGroupRemoved)
    socket.connect()

    return () => {
      active = false
      setUnseenRequestCount(0)
      socket.off('connect', handleConnect)
      socket.off('notification:created', refreshNotifications)
      socket.off('notification:changed', refreshNotifications)
      socket.off('user:profile-updated', notifyUserProfileUpdated)
      socket.off('chat:requests-changed', handleRequestsChanged)
      socket.off('chat:group-invitation-received', refreshNotifications)
      socket.off('chat:conversation-updated', handleConversationUpdated)
      socket.off('chat:conversation-read', handleConversationRead)
      socket.off('chat:conversation-cleared', handleConversationCleared)
      socket.off('chat:group-membership-removed', handleGroupRemoved)
      socket.disconnect()
    }
  }, [currentUserId, syncUnreadFromLists])

  const unreadConversationCount = useMemo(() => {
    if (!currentUserId) return 0
    let count = 0
    for (const value of unreadCountsByKey.values()) {
      if (value > 0) count += 1
    }
    return count
  }, [currentUserId, unreadCountsByKey])

  const contextValue = useMemo(
    () => ({ unreadConversationCount, unseenRequestCount, markRequestsSeen, syncUnreadFromLists }),
    [markRequestsSeen, syncUnreadFromLists, unreadConversationCount, unseenRequestCount],
  )

  return (
    <ChatUnreadContext.Provider value={contextValue}>
      {children}
      {!isInChat && banners.length > 0 && createPortal(
        <div
          aria-live="polite"
          className="pointer-events-none fixed right-3 bottom-3 z-[120] flex w-[min(21rem,calc(100vw-1.5rem))] flex-col gap-2 sm:right-5 sm:bottom-5"
        >
          {banners.map((banner) => {
            const avatarUrl = formatAvatarUrl(banner.sender.avatarUrl)
            const groupName = banner.conversationType === 'group' ? banner.conversationName : undefined
            const title = groupName || banner.sender.fullName
            const content = formatChatPreview(banner.content, banner.attachment, t, banner.invitedGroupName) || t('chat.vm.sentAttachment')
            const previewText = groupName ? `${banner.sender.fullName}: ${content}` : content
            const targetPath = banner.conversationType === 'group'
              ? `/chat/groups/${banner.conversationId}`
              : `/chat/conversations/${banner.conversationId}`

            return (
              <div
                className="pointer-events-auto overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl transition hover:border-palette-500 dark:border-[#213352] dark:bg-[#0b1424] dark:hover:border-palette-500"
                key={banner.id}
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 py-1 pr-1.5 pl-3 dark:border-white/10">
                  <span className="truncate text-[11px] font-bold text-slate-500 dark:text-white/60">{t('chat.vm.newMessage')}</span>
                  <button
                    aria-label={t('chat.vm.closeNotificationAria')}
                    className="grid size-6 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:text-white/50 dark:hover:bg-white/10 dark:hover:text-white"
                    onClick={() => dismissBanner(banner.id)}
                    type="button"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </div>
                <button
                  className="flex w-full min-w-0 items-center gap-3 px-3 py-2.5 text-left"
                  onClick={() => {
                    dismissBanner(banner.id)
                    navigate(targetPath)
                  }}
                  type="button"
                >
                  {avatarUrl ? (
                    <img alt="" className="size-11 shrink-0 rounded-full object-cover" src={avatarUrl} />
                  ) : (
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-palette-100 text-sm font-black text-palette-900 dark:bg-palette-900/70 dark:text-palette-200">
                      {title.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-extrabold text-[#052659] dark:text-white">{title}</span>
                    <span className="mt-0.5 block truncate text-xs leading-5 text-slate-600 dark:text-white/75">{previewText}</span>
                  </span>
                </button>
              </div>
            )
          })}
        </div>,
        document.body,
      )}
    </ChatUnreadContext.Provider>
  )
}
