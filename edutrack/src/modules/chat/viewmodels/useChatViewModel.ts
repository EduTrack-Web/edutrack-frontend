import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type {
  BlockedUserItem,
  ChatConversationClearedEvent,
  ChatConversationReadEvent,
  ChatConversationUpdatedEvent,
  ChatFriendsTab,
  ChatGroupInvitationReceivedEvent,
  ChatGroupMembershipAddedEvent,
  ChatGroupMembershipRemovedEvent,
  ChatGroupSummary,
  ChatGroupUpdatedEvent,
  ChatMessage,
  ChatUserSummary,
  DirectChatMessage,
  DirectConversationSummary,
  FriendRequestItem,
  IncomingChatGroupInvitationItem,
} from '@/modules/chat/models/chat.types'
import type { ClearHistoryTarget } from '@/modules/chat/models/clearHistoryTarget'
import { chatApi } from '@/modules/chat/services/chatApi'
import { clearChatDraft } from '@/modules/chat/services/chatDraftStorage'
import { chatOutboxStore } from '@/modules/chat/services/chatOutboxStore'
import { createChatSocket } from '@/modules/chat/services/chatSocket'
import { groupChatContacts, sortChatContacts } from '@/modules/chat/models/chatContacts'
import { chatOutboxKey } from '@/modules/chat/viewmodels/useChatOutbox'
import { useChatUnread } from '@/modules/chat/viewmodels/chatUnreadContext'
import { useUserProfilePatch } from '@/shared/viewmodels/useUserProfilePatch'

const sortUsers = sortChatContacts

interface ActiveConversationIds {
  groupId?: string
  directConversationId?: string
}

export function useChatViewModel(activeConversation: ActiveConversationIds = {}) {
  const { user } = useAuth()
  const { syncUnreadFromLists } = useChatUnread()
  const currentUserId = user?.id ?? ''
  const activeConversationRef = useRef(activeConversation)
  useEffect(() => {
    activeConversationRef.current = activeConversation
  }, [activeConversation])
  const { showToast } = useToast()
  const { t, tApi } = useTranslation()
  const [activeTab, setActiveTab] = useState<ChatFriendsTab>('friends')
  const [groups, setGroups] = useState<ChatGroupSummary[]>([])
  const [directConversations, setDirectConversations] = useState<DirectConversationSummary[]>([])
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false)
  const [friends, setFriends] = useState<ChatUserSummary[]>([])
  const [requests, setRequests] = useState<FriendRequestItem[]>([])
  const [groupInvitations, setGroupInvitations] = useState<IncomingChatGroupInvitationItem[]>([])
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [profileTarget, setProfileTarget] = useState<ChatUserSummary | null>(null)
  const [blockTarget, setBlockTarget] = useState<ChatUserSummary | null>(null)
  const [clearTarget, setClearTarget] = useState<ClearHistoryTarget | null>(null)
  const [clearedCount, setClearedCount] = useState(0)
  useUserProfilePatch((patch) => {
    setGroups(patch)
    setDirectConversations(patch)
    setFriends(patch)
    setRequests(patch)
    setGroupInvitations(patch)
    setBlockedUsers(patch)
    setProfileTarget(patch)
    setBlockTarget(patch)
  })

  const load = useCallback(async (silent = false) => {
    if (!silent) {
      setIsLoading(true)
    }
    try {
      const [groupsResult, conversationsResult, friendsResult, requestsResult, groupInvitationsResult, blockedResult] = await Promise.all([
        chatApi.getGroups(),
        chatApi.getDirectConversations(),
        chatApi.getFriends(),
        chatApi.getFriendRequests(),
        chatApi.getGroupInvitations(),
        chatApi.getBlockedUsers(),
      ])
      setGroups(groupsResult.data.groups)
      setDirectConversations(conversationsResult.data.conversations)
      setFriends(sortUsers(friendsResult.data.friends))
      setRequests(requestsResult.data.requests)
      setGroupInvitations(groupInvitationsResult.data.invitations)
      setBlockedUsers(sortUsers(blockedResult.data.users))
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.loadContactsError'), 'error')
      } finally {
      if (!silent) {
        setIsLoading(false)
      }
    }
  }, [showToast, t])

  const silentReload = useCallback(() => load(true), [load])

  const applyConversationCleared = useCallback(({ conversationType, conversationId }: ChatConversationClearedEvent) => {
    clearChatDraft(conversationType, conversationId)
    chatOutboxStore.clearFailed(chatOutboxKey(currentUserId, conversationType, conversationId))
    if (conversationType === 'group') {
      setGroups((current) => current.map((group) => group.id === conversationId
        ? { ...group, lastMessage: undefined, unreadCount: 0, unreadMentionCount: 0 }
        : group))
    } else {
      setDirectConversations((current) => current.map((conversation) => conversation.id === conversationId
        ? { ...conversation, isHidden: true, lastMessage: undefined, unreadCount: 0 }
        : conversation))
    }
    const active = activeConversationRef.current
    if ((conversationType === 'group' ? active.groupId : active.directConversationId) === conversationId) {
      setClearedCount((current) => current + 1)
    }
    void load(true)
  }, [currentUserId, load])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  useEffect(() => {
    if (!isLoading) {
      syncUnreadFromLists(groups, directConversations)
    }
  }, [directConversations, groups, isLoading, syncUnreadFromLists])

  useEffect(() => {
    if (!currentUserId) return undefined
    const socket = createChatSocket()
    let hasConnectedBefore = false
    const handleConnect = () => {
      if (hasConnectedBefore) void load(true)
      hasConnectedBefore = true
    }

    const handleConversationUpdated = (event: ChatConversationUpdatedEvent) => {
      const isOwn = event.lastMessage.sender.id === currentUserId
      const lastMessage = { ...event.lastMessage, isOwn }

      if (event.conversationType === 'group') {
        const isActive = activeConversationRef.current.groupId === event.conversationId
        const isMentioned = Boolean(event.mentionedUserIds?.includes(currentUserId))
        setGroups((current) => {
          if (!current.some((group) => group.id === event.conversationId)) {
            void load(true)
            return current
          }
          return current
            .map((group) =>
              group.id === event.conversationId
                ? {
                  ...group,
                  lastMessage,
                  updatedAt: event.updatedAt,
                  unreadCount: isOwn || isActive ? 0 : group.unreadCount + 1,
                  unreadMentionCount: isOwn || isActive
                    ? 0
                    : group.unreadMentionCount + (isMentioned ? 1 : 0),
                }
                : group,
            )
            .sort((first, second) => Date.parse(second.updatedAt) - Date.parse(first.updatedAt))
        })
        return
      }

      const isActive = activeConversationRef.current.directConversationId === event.conversationId
      setDirectConversations((current) => {
        if (!current.some((conversation) => conversation.id === event.conversationId)) {
          void load(true)
          return current
        }
        return current
          .map((conversation) =>
            conversation.id === event.conversationId
              ? {
                ...conversation,
                isHidden: undefined,
                lastMessage,
                updatedAt: event.updatedAt,
                unreadCount: isOwn || isActive ? 0 : conversation.unreadCount + 1,
              }
              : conversation,
          )
          .sort((first, second) => Date.parse(second.updatedAt) - Date.parse(first.updatedAt))
      })
    }

    const handleConversationRead = (event: ChatConversationReadEvent) => {
      if (event.conversationType === 'group' && event.userId === currentUserId) {
        setGroups((current) =>
          current.map((group) =>
            group.id === event.conversationId
              ? { ...group, unreadCount: 0, unreadMentionCount: 0 }
              : group,
          ),
        )
        return
      }
      if (event.conversationType === 'direct') {
        setDirectConversations((current) =>
          current.map((conversation) => {
            if (conversation.id !== event.conversationId) return conversation
            if (event.userId === currentUserId) {
              return { ...conversation, unreadCount: 0 }
            }
            return { ...conversation, participantLastReadAt: event.readAt }
          }),
        )
      }
    }

    const handleGroupRemoved = (event: ChatGroupMembershipRemovedEvent) => {
      if (event.userId !== currentUserId) return
      setGroups((current) => current.filter((group) => group.id !== event.groupId))
    }

    const handleGroupUpdated = ({ groupId, ...changes }: ChatGroupUpdatedEvent) => {
      setGroups((current) => current.map((group) => group.id === groupId ? { ...group, ...changes } : group))
    }

    const handleGroupAdded = (event: ChatGroupMembershipAddedEvent) => {
      if (event.userId !== currentUserId) return
      setGroups((current) => {
        const filtered = current.filter((group) => group.id !== event.group.id)
        return [event.group, ...filtered].sort(
          (first, second) => Date.parse(second.updatedAt) - Date.parse(first.updatedAt),
        )
      })
      setGroupInvitations((current) => current.filter((item) => item.group.id !== event.group.id))
    }

    const handleGroupInvitationReceived = (event: ChatGroupInvitationReceivedEvent) => {
      if (event.inviteeId !== currentUserId) return
      setGroupInvitations((current) => {
        if (current.some((item) => item.id === event.invitation.id)) return current
        return [event.invitation, ...current]
      })
    }

    const handleRequestsChanged = () => { void load(true) }

    socket.on('connect', handleConnect)
    socket.on('chat:requests-changed', handleRequestsChanged)
    socket.on('chat:conversation-updated', handleConversationUpdated)
    socket.on('chat:conversation-read', handleConversationRead)
    socket.on('chat:conversation-cleared', applyConversationCleared)
    socket.on('chat:group-membership-removed', handleGroupRemoved)
    socket.on('chat:group-membership-added', handleGroupAdded)
    socket.on('chat:group-updated', handleGroupUpdated)
    socket.on('chat:group-invitation-received', handleGroupInvitationReceived)
    socket.connect()
    return () => {
      socket.off('connect', handleConnect)
      socket.off('chat:requests-changed', handleRequestsChanged)
      socket.off('chat:conversation-updated', handleConversationUpdated)
      socket.off('chat:conversation-read', handleConversationRead)
      socket.off('chat:conversation-cleared', applyConversationCleared)
      socket.off('chat:group-membership-removed', handleGroupRemoved)
      socket.off('chat:group-membership-added', handleGroupAdded)
      socket.off('chat:group-updated', handleGroupUpdated)
      socket.off('chat:group-invitation-received', handleGroupInvitationReceived)
      socket.disconnect()
    }
  }, [applyConversationCleared, currentUserId, load])

  const acceptRequest = async (request: FriendRequestItem) => {
    if (busyId) return
    setBusyId(request.id)
    try {
      const result = await chatApi.acceptFriendRequest(request.id)
      setRequests((current) => current.filter((item) => item.id !== request.id))
      setFriends((current) => sortUsers([...current.filter((item) => item.id !== result.data.friend.id), result.data.friend]))
      try {
        const conversationsResult = await chatApi.getDirectConversations()
        setDirectConversations(conversationsResult.data.conversations)
      } catch {
        setDirectConversations((current) => [{
          id: request.id,
          participant: { ...result.data.friend, isOnline: false },
          unreadCount: 0,
          createdAt: request.createdAt,
          updatedAt: new Date().toISOString(),
        }, ...current.filter((item) => item.participant.id !== result.data.friend.id)])
      }
      showToast(tApi(result.message, 'chat.vm.acceptFriendSuccess'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.acceptFriendError'), 'error')
    } finally {
      setBusyId(null)
    }
  }

  const declineRequest = async (request: FriendRequestItem) => {
    if (busyId) return
    setBusyId(request.id)
    try {
      const result = await chatApi.declineFriendRequest(request.id)
      setRequests((current) => current.filter((item) => item.id !== request.id))
      showToast(tApi(result.message, 'chat.vm.declineFriendSuccess'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.declineFriendError'), 'error')
    } finally {
      setBusyId(null)
    }
  }

  const revokeRequest = async (request: FriendRequestItem) => {
    if (busyId) return
    setBusyId(request.id)
    try {
      const result = await chatApi.revokeFriendRequest(request.id)
      setRequests((current) => current.filter((item) => item.id !== request.id))
      showToast(tApi(result.message, 'chat.vm.revokeFriendSuccess'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.revokeFriendError'), 'error')
    } finally {
      setBusyId(null)
    }
  }

  const acceptGroupInvitation = async (invitation: IncomingChatGroupInvitationItem): Promise<ChatGroupSummary | null> => {
    if (busyId) return null
    setBusyId(invitation.id)
    try {
      const result = await chatApi.acceptGroupInvitation(invitation.id)
      const joinedGroup = result.data.group
      setGroupInvitations((current) => current.filter((item) => item.id !== invitation.id))
      setGroups((current) => [joinedGroup, ...current.filter((item) => item.id !== joinedGroup.id)].sort(
        (first, second) => Date.parse(second.updatedAt) - Date.parse(first.updatedAt),
      ))
      showToast(tApi(result.message, 'chat.vm.acceptGroupInviteSuccess'), 'success')
      return joinedGroup
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.inviteJoinError'), 'error')
      return null
    } finally {
      setBusyId(null)
    }
  }

  const declineGroupInvitation = async (invitation: IncomingChatGroupInvitationItem) => {
    if (busyId) return
    setBusyId(invitation.id)
    try {
      const result = await chatApi.declineGroupInvitation(invitation.id)
      setGroupInvitations((current) => current.filter((item) => item.id !== invitation.id))
      showToast(tApi(result.message, 'chat.vm.declineGroupInviteSuccess'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.declineFriendError'), 'error')
    } finally {
      setBusyId(null)
    }
  }

  const handleGroupCreated = useCallback((createdGroup: ChatGroupSummary) => {
    const summary: ChatGroupSummary = {
      id: createdGroup.id,
      name: createdGroup.name,
      description: createdGroup.description,
      ...(createdGroup.avatarUrl ? { avatarUrl: createdGroup.avatarUrl } : {}),
      role: createdGroup.role,
      memberCount: createdGroup.memberCount,
      pendingInvitationCount: createdGroup.pendingInvitationCount,
      unreadCount: createdGroup.unreadCount,
      unreadMentionCount: createdGroup.unreadMentionCount,
      historyVisibility: createdGroup.historyVisibility,
      inviteLinksEnabled: createdGroup.inviteLinksEnabled,
      ...(createdGroup.lastMessage ? { lastMessage: createdGroup.lastMessage } : {}),
      createdAt: createdGroup.createdAt,
      updatedAt: createdGroup.updatedAt,
    }
    setGroups((current) => [summary, ...current.filter((item) => item.id !== summary.id)].sort(
      (first, second) => Date.parse(second.updatedAt) - Date.parse(first.updatedAt),
    ))
  }, [])

  const syncGroupSummary = useCallback((updatedGroup: ChatGroupSummary) => {
    setGroups((current) =>
      current.map((existing) =>
        existing.id === updatedGroup.id
          ? {
            ...existing,
            name: updatedGroup.name,
            description: updatedGroup.description,
            avatarUrl: updatedGroup.avatarUrl,
            role: updatedGroup.role,
            memberCount: updatedGroup.memberCount,
            pendingInvitationCount: updatedGroup.pendingInvitationCount,
            historyVisibility: updatedGroup.historyVisibility,
            inviteLinksEnabled: updatedGroup.inviteLinksEnabled,
            updatedAt: updatedGroup.updatedAt,
          }
          : existing,
      ),
    )
  }, [])

  const recordDirectConversation = useCallback((conversation: DirectConversationSummary) => {
    setDirectConversations((current) =>
      [conversation, ...current.filter((item) => item.id !== conversation.id)].sort(
        (first, second) => Date.parse(second.updatedAt) - Date.parse(first.updatedAt),
      ),
    )
  }, [])

  const requestBlock = (user: ChatUserSummary) => {
    setProfileTarget(null)
    setBlockTarget(user)
  }

  const confirmBlock = async () => {
    if (!blockTarget || busyId) return false
    const target = blockTarget
    setBusyId(target.id)
    try {
      const result = await chatApi.blockUser(target.id)
      setFriends((current) => current.filter((item) => item.id !== target.id))
      setRequests((current) => current.filter((item) => item.user.id !== target.id))
      setBlockedUsers((current) => sortUsers([...current.filter((item) => item.id !== target.id), result.data.user]))
      setDirectConversations((current) => current.filter((item) => item.participant.id !== target.id))
      setBlockTarget(null)
      showToast(tApi(result.message, 'chat.vm.blockUserSuccess'), 'success')
      return true
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.blockUserError'), 'error')
      return false
    } finally {
      setBusyId(null)
    }
  }

  const confirmClear = async (): Promise<ClearHistoryTarget | null> => {
    if (!clearTarget || busyId) return null
    const target = clearTarget
    setBusyId(target.conversationId)
    try {
      const result = await chatApi.clearConversationHistory(target.conversationType, target.conversationId)
      applyConversationCleared(result.data)
      setClearTarget(null)
      showToast(t(target.conversationType === 'group' ? 'chat.clearHistory.groupSuccess' : 'chat.clearHistory.directSuccess'), 'success')
      return target
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.clearHistory.error'), 'error')
      return null
    } finally {
      setBusyId(null)
    }
  }

  const unblock = async (user: BlockedUserItem) => {
    if (busyId) return
    setBusyId(user.id)
    try {
      const result = await chatApi.unblockUser(user.id)
      setBlockedUsers((current) => current.filter((item) => item.id !== user.id))
      showToast(tApi(result.message, 'chat.vm.unblockUserSuccess'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.unblockUserError'), 'error')
    } finally {
      setBusyId(null)
    }
  }

  const blockActions = (target: ChatUserSummary): { onBlock?: () => void; onUnblock?: () => void } => {
    const blocked = blockedUsers.find((item) => item.id === target.id)
    return blocked ? { onUnblock: () => void unblock(blocked) } : { onBlock: () => requestBlock(target) }
  }

  const incomingRequests = useMemo(
    () => requests.filter((item) => item.direction === 'incoming'),
    [requests],
  )
  const outgoingRequests = useMemo(
    () => requests.filter((item) => item.direction === 'outgoing'),
    [requests],
  )
  const contactSections = useMemo(() => groupChatContacts(friends), [friends])

  const recordDirectMessage = useCallback((message: DirectChatMessage, currentUserId: string) => {
    setDirectConversations((current) => current
      .map((conversation) => conversation.id === message.conversationId
        ? {
          ...conversation,
          isHidden: undefined,
          lastMessage: {
            id: message.id,
            content: message.content,
            ...(message.groupInvitation ? { invitedGroupName: message.groupInvitation.groupName } : {}),
            attachment: message.attachment,
            sender: message.sender,
            isOwn: message.sender.id === currentUserId,
            createdAt: message.createdAt,
          },
          updatedAt: message.createdAt,
        }
        : conversation)
      .sort((first, second) => Date.parse(second.updatedAt) - Date.parse(first.updatedAt)))
  }, [])

  const recordGroupMessage = useCallback((message: ChatMessage, actorUserId: string) => {
    setGroups((current) => current
      .map((group) => group.id === message.groupId
        ? {
          ...group,
          unreadCount: 0,
          unreadMentionCount: 0,
          lastMessage: {
            id: message.id,
            content: message.content,

            attachment: message.attachment,
            sender: message.sender,
            isOwn: message.sender.id === actorUserId,
            createdAt: message.createdAt,
          },
          updatedAt: message.createdAt,
        }
        : group)
      .sort((first, second) => Date.parse(second.updatedAt) - Date.parse(first.updatedAt)))
  }, [])

  const clearConversationUnread = useCallback((conversationType: 'group' | 'direct', conversationId: string) => {
    if (conversationType === 'group') {
      setGroups((current) =>
        current.map((group) =>
          group.id === conversationId
            ? { ...group, unreadCount: 0, unreadMentionCount: 0 }
            : group,
        ),
      )
      return
    }
    setDirectConversations((current) =>
      current.map((conversation) =>
        conversation.id === conversationId
          ? { ...conversation, unreadCount: 0 }
          : conversation,
      ),
    )
  }, [])

  const removeGroup = useCallback((groupId: string) => {
    setGroups((current) => current.filter((group) => group.id !== groupId))
  }, [])

  return {
    currentUserId,
    activeTab,
    groups,
    directConversations,
    isCreateGroupOpen,
    friends,
    contactSections,
    incomingRequests,
    outgoingRequests,
    groupInvitations,
    blockedUsers,
    isLoading,
    busyId,
    profileTarget,
    blockTarget,
    incomingRequestCount: incomingRequests.length,
    outgoingRequestCount: outgoingRequests.length,
    groupInvitationCount: groupInvitations.length,
    setActiveTab,
    openCreateGroup: () => setIsCreateGroupOpen(true),
    closeCreateGroup: () => setIsCreateGroupOpen(false),
    acceptRequest,
    declineRequest,
    revokeRequest,
    acceptGroupInvitation,
    declineGroupInvitation,
    handleGroupCreated,
    openProfile: setProfileTarget,
    closeProfile: () => setProfileTarget(null),
    blockActions,
    requestBlock,
    cancelBlock: () => { if (!busyId) setBlockTarget(null) },
    confirmBlock,
    clearTarget,
    clearedCount,
    requestClear: setClearTarget,
    cancelClear: () => { if (!busyId) setClearTarget(null) },
    confirmClear,
    unblock,
    recordDirectConversation,
    recordDirectMessage,
    recordGroupMessage,
    clearConversationUnread,
    removeGroup,
    syncGroupSummary,
    silentReload,
    reload: load,
  }
}
