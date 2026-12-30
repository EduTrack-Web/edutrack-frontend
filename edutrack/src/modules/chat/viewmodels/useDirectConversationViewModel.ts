import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type {
  ChatConversationReadEvent,
  ChatGroupInvitationCard,
  ChatMessagePinUpdatedEvent,
  ChatMessageReactionEmoji,
  ChatMessageUpdatedEvent,
  ChatPinnedMessageItem,
  DirectChatMessage,
  DirectConversationSummary,
  DirectMessageReactionUpdatedEvent,
} from '@/modules/chat/models/chat.types'
import { applyMessageReactionsUpdate } from '@/modules/chat/models/chatGroupInteraction'
import { affectsArchive } from '@/modules/chat/models/chatAttachmentDisplay'
import {
  canSubmitChatMessage,
  countChatMessageCharacters,
  splitChatMessageIntoChunks,
} from '@/modules/chat/models/chatMessageValidation'
import { chatApi } from '@/modules/chat/services/chatApi'
import {
  clearChatDraft,
  loadChatDraft,
  saveChatDraft,
  type StoredReplyPreview,
} from '@/modules/chat/services/chatDraftStorage'
import { createChatSocket } from '@/modules/chat/services/chatSocket'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import { useChatArchive } from '@/modules/chat/viewmodels/useChatArchive'
import { useChatOutbox } from '@/modules/chat/viewmodels/useChatOutbox'
import { useChatAttachmentDraft } from '@/modules/chat/viewmodels/useChatAttachmentDraft'
import { useChatLayout } from '@/modules/chat/viewmodels/useChatLayout'
import { useChatTypingIndicator } from '@/modules/chat/viewmodels/useChatTypingIndicator'
import { requestNotificationsRefresh } from '@/modules/notifications/services/notificationEvents'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useUserProfilePatch } from '@/shared/viewmodels/useUserProfilePatch'

const mergeMessages = (
  currentMessages: readonly DirectChatMessage[],
  incomingMessages: readonly DirectChatMessage[],
): DirectChatMessage[] => {
  const byId = new Map(currentMessages.map((message) => [message.id, message]))
  for (const message of incomingMessages) byId.set(message.id, message)
  return [...byId.values()].sort((first, second) => {
    const timeDifference = new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime()
    return timeDifference || first.id.localeCompare(second.id)
  })
}

export function useDirectConversationViewModel() {
  const { conversationId = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const highlightedMessageId = searchParams.get('message') ?? ''
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t } = useTranslation()
  const { recordDirectMessage, clearConversationUnread, silentReload } = useChatLayout().vm
  const { showToast } = useToast()
  const attachment = useChatAttachmentDraft()
  const [conversation, setConversation] = useState<DirectConversationSummary | null>(null)
  const [isSocketDown, setIsSocketDown] = useState(false)
  const [messages, setMessages] = useState<DirectChatMessage[]>([])
  const [pinnedMessages, setPinnedMessages] = useState<ChatPinnedMessageItem[]>([])
  const { archive, isLoadingArchive, loadArchive } = useChatArchive(conversationId, chatApi.getDirectConversationArchive)
  const [nextMessageCursor, setNextMessageCursor] = useState<string | null>(null)
  const [jumpedMessageId, setJumpedMessageId] = useState('')
  const [messageDraft, setMessageDraftState] = useState('')
  const [messageError, setMessageError] = useState<string | null>(null)
  const [replyTarget, setReplyTarget] = useState<StoredReplyPreview | null>(null)
  const [reactingMessageIds, setReactingMessageIds] = useState<ReadonlySet<string>>(() => new Set())
  const [pinningMessageIds, setPinningMessageIds] = useState<ReadonlySet<string>>(() => new Set())
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingOlderMessages, setIsLoadingOlderMessages] = useState(false)
  const [isFriendActionBusy, setIsFriendActionBusy] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  useUserProfilePatch((patch) => {
    setConversation(patch)
    setMessages(patch)
    setPinnedMessages(patch)
    setReplyTarget(patch)
  })
  const {
    typingUsers,
    bindSocket: bindTypingSocket,
    notifyTyping,
    stopTyping,
  } = useChatTypingIndicator('direct', conversationId, user?.id ?? '')

  const loadedMessagesRef = useRef(messages)
  useEffect(() => { loadedMessagesRef.current = messages }, [messages])

  const markRead = useCallback(async (hasInvitation = false) => {
    if (!conversationId) return
    clearConversationUnread('direct', conversationId)
    try {
      await chatApi.markDirectConversationAsRead(conversationId)
      if (hasInvitation) requestNotificationsRefresh()
    } catch {
      // Non-fatal.
    }
  }, [clearConversationUnread, conversationId])

  const load = useCallback(async () => {
    if (!conversationId) return
    setIsLoading(true)
    setLoadError(null)
    try {
      const [conversationResult, messageResult, pinResult] = await Promise.all([
        chatApi.getDirectConversation(conversationId),
        chatApi.getDirectConversationMessages(conversationId, undefined, highlightedMessageId || undefined),
        chatApi.getDirectConversationPinnedMessages(conversationId),
      ])
      const restoredDraft = loadChatDraft('direct', conversationId)
      setConversation(conversationResult.data.conversation)
      setMessages(messageResult.data.messages)
      setPinnedMessages(pinResult.data.pinnedMessages)
      setNextMessageCursor(messageResult.data.nextCursor)
      setMessageDraftState(restoredDraft?.content ?? '')
      setReplyTarget(restoredDraft?.replyTo ?? null)
      setMessageError(null)
      void markRead(conversationResult.data.conversation.isStranger)
      void loadArchive()
    } catch (error) {
      if (highlightedMessageId && error instanceof ApiError && error.code === 'CHAT_MESSAGE_NOT_FOUND') {
        showToast(error.message, 'info')
        setSearchParams({}, { replace: true })
        return
      }
      setLoadError(error instanceof ApiError ? error.message : t('chat.vm.loadDirectError'))
    }
    setIsLoading(false)
  }, [conversationId, highlightedMessageId, loadArchive, markRead, setSearchParams, showToast, t])

  const catchUpMessages = useCallback(async () => {
    if (!conversationId) return
    try {
      const [messageResult, pinResult] = await Promise.all([
        chatApi.getDirectConversationMessages(conversationId),
        chatApi.getDirectConversationPinnedMessages(conversationId),
      ])
      setMessages((current) => mergeMessages(current, messageResult.data.messages))
      setPinnedMessages(pinResult.data.pinnedMessages)
      void markRead()
    } catch {
      // Handled by REST actions.
    }
  }, [conversationId, markRead])

  const refreshConversation = useCallback(async () => {
    if (!conversationId) return
    try {
      const result = await chatApi.getDirectConversation(conversationId)
      setConversation(result.data.conversation)
    } catch {
      // Non-fatal.
    }
  }, [conversationId])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  useEffect(() => {
    if (!conversation?.id) return undefined
    const socket = createChatSocket()
    const unbindTyping = bindTypingSocket(socket)
    let hasConnectedBefore = false

    const markDisconnected = () => setIsSocketDown(true)
    const handleRequestsChanged = () => { void refreshConversation() }
    const joinConversation = () => {
      socket.emit('chat:join-direct-conversation', { conversationId: conversation.id }, (result) => {
        setIsSocketDown(!result.success)
        if (result.success) {
          if (hasConnectedBefore || !highlightedMessageId) void catchUpMessages()
          if (hasConnectedBefore) {
            void loadArchive()
            void refreshConversation()
          }
          hasConnectedBefore = true
        }
      })
    }
    const receiveMessage = (message: DirectChatMessage) => {
      if (message.conversationId === conversation.id) {
        setMessages((current) => mergeMessages(current, [message]))
        recordDirectMessage(message, user?.id ?? '')
        if (affectsArchive(message)) void loadArchive()
        if (message.sender.id !== user?.id) {
          const replyId = message.replyTo && !message.replyTo.isUnavailable ? message.replyTo.id : ''
          if (replyId && !loadedMessagesRef.current.some((item) => item.id === replyId)) void catchUpMessages()
          void markRead(Boolean(message.groupInvitation))
        }
      }
    }
    const receiveMessageUpdated = (payload: ChatMessageUpdatedEvent) => {
      if (payload.conversationType !== 'direct' || payload.conversationId !== conversation.id) return
      const updated = payload.message as DirectChatMessage
      setMessages((current) => current.map((message) => (message.id === updated.id ? updated : message)))
      if (updated.isRecalled || updated.isDeletedByAdmin) {
        setPinnedMessages((current) => current.filter((item) => item.id !== updated.id))
        void loadArchive()
      } else if (updated.isPinned) {
        setPinnedMessages((current) =>
          current.map((item) => (item.id === updated.id ? { ...item, content: updated.content } : item)),
        )
      }
    }
    const receiveReactionUpdate = (payload: DirectMessageReactionUpdatedEvent) => {
      if (payload.conversationId === conversation.id) {
        setMessages((current) => applyMessageReactionsUpdate(current, payload))
      }
    }
    const receivePinUpdated = (payload: ChatMessagePinUpdatedEvent) => {
      if (payload.conversationType !== 'direct' || payload.conversationId !== conversation.id) return
      setMessages((current) =>
        current.map((msg) => (
          msg.id === payload.messageId
            ? {
              ...msg,
              isPinned: payload.isPinned,
              pinnedBy: payload.isPinned ? payload.actor : undefined,
            }
            : msg
        )),
      )
      const isLoaded = loadedMessagesRef.current.some((message) => message.id === payload.messageId)
      if (payload.isPinned && !isLoaded) {
        void chatApi.getDirectConversationPinnedMessages(conversation.id).then((result) => setPinnedMessages(result.data.pinnedMessages)).catch(() => undefined)
      }
      setPinnedMessages((current) => {
        if (!payload.isPinned) {
          return current.filter((item) => item.id !== payload.messageId)
        }
        if (!payload.pinnedMessage || !isLoaded) return current
        return [payload.pinnedMessage, ...current.filter((item) => item.id !== payload.messageId)]
      })
      if (payload.actor && payload.actor.id !== user?.id) {
        showToast(
          payload.isPinned
            ? t('chat.pin.pinnedByNotice', { name: payload.actor.fullName })
            : t('chat.pin.unpinnedByNotice', { name: payload.actor.fullName }),
          'info',
        )
      }
    }
    const receiveRead = (event: ChatConversationReadEvent) => {
      if (
        event.conversationType === 'direct'
        && event.conversationId === conversation.id
        && event.userId !== user?.id
      ) {
        setConversation((current) =>
          current ? { ...current, participantLastReadAt: event.readAt } : current,
        )
      }
    }

    socket.on('connect', joinConversation)
    socket.on('chat:requests-changed', handleRequestsChanged)
    socket.on('disconnect', markDisconnected)
    socket.on('connect_error', markDisconnected)
    socket.on('chat:direct-message-created', receiveMessage)
    socket.on('chat:message-updated', receiveMessageUpdated)
    socket.on('chat:direct-message-reaction-updated', receiveReactionUpdate)
    socket.on('chat:message-pin-updated', receivePinUpdated)
    socket.on('chat:conversation-read', receiveRead)
    socket.connect()
    return () => {
      unbindTyping()
      socket.emit('chat:leave-direct-conversation', { conversationId: conversation.id })
      socket.off('connect', joinConversation)
      socket.off('chat:requests-changed', handleRequestsChanged)
      socket.off('disconnect', markDisconnected)
      socket.off('connect_error', markDisconnected)
      socket.off('chat:direct-message-created', receiveMessage)
      socket.off('chat:message-updated', receiveMessageUpdated)
      socket.off('chat:direct-message-reaction-updated', receiveReactionUpdate)
      socket.off('chat:message-pin-updated', receivePinUpdated)
      socket.off('chat:conversation-read', receiveRead)
      socket.disconnect()
    }
  }, [bindTypingSocket, catchUpMessages, conversation?.id, highlightedMessageId, loadArchive, markRead, recordDirectMessage, refreshConversation, showToast, t, user?.id])

  const loadOlderMessages = async () => {
    if (!conversationId || !nextMessageCursor || isLoadingOlderMessages) return
    setIsLoadingOlderMessages(true)
    try {
      const result = await chatApi.getDirectConversationMessages(conversationId, nextMessageCursor)
      setMessages((current) => mergeMessages(result.data.messages, current))
      setNextMessageCursor(result.data.nextCursor)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.loadMoreMessagesError'), 'error')
    } finally {
      setIsLoadingOlderMessages(false)
    }
  }

  const persistDraftState = (content: string, reply: StoredReplyPreview | null) => {
    if (!conversationId) return
    saveChatDraft('direct', conversationId, {
      content,
      ...(reply ? { replyTo: reply } : {}),
    })
  }

  const setMessageDraft = (value: string) => {
    setMessageDraftState(value)
    setMessageError(null)
    persistDraftState(value, replyTarget)
    if (value.trim()) {
      notifyTyping()
    } else {
      stopTyping()
    }
  }

  const startReply = (message: DirectChatMessage) => {
    if (message.isDeletedByAdmin || message.isRecalled) return
    const nextReply: StoredReplyPreview = {
      id: message.id,
      senderName: message.sender.fullName,
      contentPreview: formatChatPreview(message.content, message.attachment, t),
    }
    setReplyTarget(nextReply)
    persistDraftState(messageDraft, nextReply)
  }

  const cancelReply = () => {
    setReplyTarget(null)
    persistDraftState(messageDraft, null)
  }

  const canSend = canSubmitChatMessage(messageDraft) || attachment.selectedFiles.length > 0

  const outbox = useChatOutbox<DirectChatMessage>({
    kind: 'direct',
    conversationId,
    currentUser: user,
    messages,
    sendBatch: async (batch) => {
      const [first] = batch
      if (!first) return []
      const result = await chatApi.sendDirectConversationMessage(conversationId, first.content, first.clientMessageId, {
        ...(first.replyTo ? { replyToMessageId: first.replyTo.id } : {}),
        files: batch.flatMap((item) => (item.file ? [item.file] : [])),
      })
      return result.data.messages ?? [result.data.message]
    },
    onDelivered: (delivered, isStillOpen) => {
      for (const message of delivered) recordDirectMessage(message, user?.id ?? '')
      if (!isStillOpen) return
      setMessages((current) => mergeMessages(current, delivered))
      if (delivered.some(affectsArchive)) void loadArchive()
    },
  })

  const sendMessage = () => {
    if (!conversationId || !canSend) return
    stopTyping()
    outbox.send({
      chunks: splitChatMessageIntoChunks(messageDraft),
      files: attachment.selectedFiles,
      replyTo: replyTarget,
    })
    setMessageDraftState('')
    setMessageError(null)
    setReplyTarget(null)
    attachment.clearAttachments()
    clearChatDraft('direct', conversationId)
  }

  const sendQuickMessage = async (content: string) => {
    const trimmed = content.trim()
    if (trimmed) outbox.send({ chunks: [trimmed], files: [] })
  }

  const editMessage = async (messageId: string, content: string) => {
    if (!conversationId) return
    try {
      const result = await chatApi.editDirectConversationMessage(conversationId, messageId, content)
      setMessages((current) => mergeMessages(current, [result.data.message]))
      setPinnedMessages((current) =>
        current.map((item) => (item.id === messageId ? { ...item, content: result.data.message.content } : item)),
      )
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.editMessageError'), 'error')
      throw error
    }
  }

  const recallMessage = async (messageId: string) => {
    if (!conversationId) return
    try {
      const result = await chatApi.recallDirectConversationMessage(conversationId, messageId)
      setMessages((current) => mergeMessages(current, [result.data.message]))
      setPinnedMessages((current) => current.filter((item) => item.id !== messageId))
      void loadArchive()
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.recallMessageError'), 'error')
    }
  }

  const deleteMessageForMe = async (messageId: string) => {
    if (!conversationId) return
    try {
      await chatApi.deleteDirectConversationMessageForMe(conversationId, messageId)
      setMessages((current) => current.filter((item) => item.id !== messageId))
      setPinnedMessages((current) => current.filter((item) => item.id !== messageId))
      void loadArchive()
      void silentReload()
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.deleteMessageError'), 'error')
    }
  }

  const togglePinMessage = async (message: DirectChatMessage) => {
    if (!conversationId || pinningMessageIds.has(message.id)) return
    setPinningMessageIds((current) => new Set([...current, message.id]))
    try {
      if (message.isPinned) {
        await chatApi.unpinDirectConversationMessage(conversationId, message.id)
        setMessages((current) =>
          current.map((item) => (
            item.id === message.id ? { ...item, isPinned: false, pinnedBy: undefined } : item
          )),
        )
        setPinnedMessages((current) => current.filter((item) => item.id !== message.id))
        showToast(t('chat.pin.unpinnedSelfNotice'), 'success')
      } else {
        const result = await chatApi.pinDirectConversationMessage(conversationId, message.id)
        setMessages((current) =>
          current.map((item) => (
            item.id === message.id
              ? { ...item, isPinned: true, pinnedBy: result.data.pinnedMessage.pinnedBy }
              : item
          )),
        )
        setPinnedMessages((current) => [
          result.data.pinnedMessage,
          ...current.filter((item) => item.id !== message.id),
        ])
        showToast(t('chat.pin.pinnedSelfNotice'), 'success')
      }
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.pinMessageError'), 'error')
    } finally {
      setPinningMessageIds((current) => {
        const next = new Set(current)
        next.delete(message.id)
        return next
      })
    }
  }

  const unpinMessageById = async (messageId: string) => {
    if (!conversationId || pinningMessageIds.has(messageId)) return
    setPinningMessageIds((current) => new Set([...current, messageId]))
    try {
      await chatApi.unpinDirectConversationMessage(conversationId, messageId)
      setMessages((current) =>
        current.map((item) => (item.id === messageId ? { ...item, isPinned: false, pinnedBy: undefined } : item)),
      )
      setPinnedMessages((current) => current.filter((item) => item.id !== messageId))
      showToast(t('chat.pin.unpinnedSelfNotice'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.unpinMessageError'), 'error')
    } finally {
      setPinningMessageIds((current) => {
        const next = new Set(current)
        next.delete(messageId)
        return next
      })
    }
  }

  const jumpToMessage = async (messageId: string) => {
    if (!conversationId) return
    if (messages.some((item) => item.id === messageId)) {
      setJumpedMessageId(messageId)
      document.getElementById(`chat-message-${messageId}`)?.scrollIntoView({
        block: 'center',
        behavior: 'smooth',
      })
      return
    }
    try {
      const result = await chatApi.getDirectConversationMessages(conversationId, undefined, messageId)
      setMessages(result.data.messages)
      setNextMessageCursor(result.data.nextCursor)
      setJumpedMessageId(messageId)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.jumpMessageError'), 'error')
    }
  }

  const goToLatestMessages = async () => {
    setJumpedMessageId('')
    if (searchParams.has('message')) {
      setSearchParams({}, { replace: true })
      return
    }
    if (!conversationId) return
    try {
      const result = await chatApi.getDirectConversationMessages(conversationId)
      setMessages(result.data.messages)
      setNextMessageCursor(result.data.nextCursor)
    } catch {
      // Non-fatal.
    }
  }

  const toggleReaction = async (messageId: string, emoji: ChatMessageReactionEmoji) => {
    if (!conversationId || reactingMessageIds.has(messageId)) return
    setReactingMessageIds((current) => new Set([...current, messageId]))
    try {
      const result = await chatApi.toggleDirectConversationMessageReaction(conversationId, messageId, emoji)
      setMessages((current) => applyMessageReactionsUpdate(current, result.data))
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.reactionError'), 'error')
    } finally {
      setReactingMessageIds((current) => {
        const next = new Set(current)
        next.delete(messageId)
        return next
      })
    }
  }

  const runFriendAction = async (action: () => Promise<unknown>, successMessage: string, errorMessage: string) => {
    if (isFriendActionBusy) return
    setIsFriendActionBusy(true)
    try {
      await action()
      showToast(successMessage, 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : errorMessage, 'error')
    } finally {
      await refreshConversation()
      void silentReload()
      setIsFriendActionBusy(false)
    }
  }

  const sendFriendRequest = async () => {
    if (!conversation) return
    const { username, fullName } = conversation.participant
    await runFriendAction(
      () => chatApi.sendFriendRequest(username),
      t('chat.profile.friendRequestSent', { name: fullName }),
      t('chat.profile.friendRequestError'),
    )
  }

  const acceptFriendRequest = async () => {
    const request = conversation?.friendRequest
    if (request?.direction !== 'incoming') return
    await runFriendAction(
      () => chatApi.acceptFriendRequest(request.id),
      t('chat.vm.acceptFriendSuccess'),
      t('chat.vm.acceptFriendError'),
    )
  }

  const respondToInvitation = async (invitation: ChatGroupInvitationCard, accept: boolean) => {
    try {
      if (accept) {
        await chatApi.acceptGroupInvitation(invitation.id)
        showToast(t('chat.vm.acceptGroupInviteSuccess'), 'success')
        await silentReload()
        navigate(`/chat/groups/${invitation.groupId}`)
        return
      }
      await chatApi.declineGroupInvitation(invitation.id)
      showToast(t('chat.vm.declineGroupInviteSuccess'), 'success')
      void silentReload()
    } catch (error) {
      showToast(
        error instanceof ApiError
          ? error.message
          : t(accept ? 'chat.vm.inviteJoinError' : 'chat.vm.declineFriendError'),
        'error',
      )
    }
    await catchUpMessages()
  }

  const messageCharacterCount = useMemo(
    () => countChatMessageCharacters(messageDraft.trim()),
    [messageDraft],
  )

  return {
    isSocketDown,
    conversation,
    messages: outbox.displayMessages,
    pinnedMessages,
    archive,
    isLoadingArchive,
    highlightedMessageId: jumpedMessageId || highlightedMessageId,
    currentUserId: user?.id ?? '',
    messageDraft,
    messageError,
    messageCharacterCount,
    attachment,
    canSend,
    replyTarget,
    reactingMessageIds,
    pinningMessageIds,
    typingUsers,
    hasOlderMessages: Boolean(nextMessageCursor),
    isLoading,
    isLoadingOlderMessages,
    isFriendActionBusy,
    loadError,
    setMessageDraft,
    startReply,
    cancelReply,
    sendMessage,
    sendQuickMessage,
    retryMessage: outbox.retry,
    discardMessage: outbox.discard,
    editMessage,
    recallMessage,
    deleteMessageForMe,
    togglePinMessage,
    unpinMessageById,
    jumpToMessage,
    toggleReaction,
    sendFriendRequest,
    acceptFriendRequest,
    respondToInvitation,
    refreshConversation,
    loadOlderMessages,
    goToLatestMessages,
    retry: load,
    goBack: () => navigate('/chat'),
  }
}
