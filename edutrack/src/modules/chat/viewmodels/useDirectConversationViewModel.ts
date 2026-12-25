import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import type {
  ChatArchiveResponse,
  ChatConversationReadEvent,
  ChatMessagePinUpdatedEvent,
  ChatMessageReactionEmoji,
  ChatMessageUpdatedEvent,
  ChatPinnedMessageItem,
  DirectChatMessage,
  DirectConversationSummary,
  DirectMessageReactionUpdatedEvent,
} from '@/modules/chat/models/chat.types'
import { applyMessageReactionsUpdate } from '@/modules/chat/models/chatGroupInteraction'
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
import { useChatAttachmentDraft } from '@/modules/chat/viewmodels/useChatAttachmentDraft'
import { useChatLayout } from '@/modules/chat/viewmodels/useChatLayout'
import { useChatTypingIndicator } from '@/modules/chat/viewmodels/useChatTypingIndicator'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

const EMPTY_ARCHIVE: ChatArchiveResponse = { links: [] }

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

const createClientMessageId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 14)}`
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
  const [archive, setArchive] = useState<ChatArchiveResponse>(EMPTY_ARCHIVE)
  const [isLoadingArchive, setIsLoadingArchive] = useState(false)
  const [nextMessageCursor, setNextMessageCursor] = useState<string | null>(null)
  const [jumpedMessageId, setJumpedMessageId] = useState('')
  const [messageDraft, setMessageDraftState] = useState('')
  const [messageError, setMessageError] = useState<string | null>(null)
  const [replyTarget, setReplyTarget] = useState<StoredReplyPreview | null>(null)
  const [reactingMessageIds, setReactingMessageIds] = useState<ReadonlySet<string>>(() => new Set())
  const [pinningMessageIds, setPinningMessageIds] = useState<ReadonlySet<string>>(() => new Set())
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingOlderMessages, setIsLoadingOlderMessages] = useState(false)
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const {
    typingUsers,
    bindSocket: bindTypingSocket,
    notifyTyping,
    stopTyping,
  } = useChatTypingIndicator('direct', conversationId, user?.id ?? '')

  const markRead = useCallback(async () => {
    if (!conversationId) return
    clearConversationUnread('direct', conversationId)
    try {
      await chatApi.markDirectConversationAsRead(conversationId)
    } catch {
      // Non-fatal.
    }
  }, [clearConversationUnread, conversationId])

  const loadArchive = useCallback(async () => {
    if (!conversationId) return
    setIsLoadingArchive(true)
    try {
      const result = await chatApi.getDirectConversationArchive(conversationId)
      setArchive(result.data)
    } catch {
      // Non-fatal.
    } finally {
      setIsLoadingArchive(false)
    }
  }, [conversationId])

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
      void markRead()
      void loadArchive()
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : t('chat.vm.loadDirectError'))
    } finally {
      setIsLoading(false)
    }
  }, [conversationId, highlightedMessageId, loadArchive, markRead, t])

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
    const joinConversation = () => {
      socket.emit('chat:join-direct-conversation', { conversationId: conversation.id }, (result) => {
        setIsSocketDown(!result.success)
        if (result.success) {
          // Tin đến giữa lúc tải trang và lúc vào phòng không được đẩy tới, phải tải bù.
          if (hasConnectedBefore || !highlightedMessageId) void catchUpMessages()
          hasConnectedBefore = true
        }
      })
    }
    const receiveMessage = (message: DirectChatMessage) => {
      if (message.conversationId === conversation.id) {
        setMessages((current) => mergeMessages(current, [message]))
        recordDirectMessage(message, user?.id ?? '')
        if (
          message.content.includes('http')
          || message.content.includes('/calendar/shared/')
          || message.content.includes('/notes/')
        ) {
          void loadArchive()
        }
        if (message.sender.id !== user?.id) {
          void markRead()
        }
      }
    }
    const receiveMessageUpdated = (payload: ChatMessageUpdatedEvent) => {
      if (payload.conversationType !== 'direct' || payload.conversationId !== conversation.id) return
      const updated = payload.message as DirectChatMessage
      setMessages((current) => mergeMessages(current, [updated]))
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
      setPinnedMessages((current) => {
        if (!payload.isPinned) {
          return current.filter((item) => item.id !== payload.messageId)
        }
        if (!payload.pinnedMessage) return current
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
      socket.off('disconnect', markDisconnected)
      socket.off('connect_error', markDisconnected)
      socket.off('chat:direct-message-created', receiveMessage)
      socket.off('chat:message-updated', receiveMessageUpdated)
      socket.off('chat:direct-message-reaction-updated', receiveReactionUpdate)
      socket.off('chat:message-pin-updated', receivePinUpdated)
      socket.off('chat:conversation-read', receiveRead)
      socket.disconnect()
    }
  }, [bindTypingSocket, catchUpMessages, conversation?.id, highlightedMessageId, loadArchive, markRead, recordDirectMessage, showToast, t, user?.id])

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

  const sendMessage = async () => {
    if (!conversationId || isSendingMessage || !canSend) return
    const chunks = splitChatMessageIntoChunks(messageDraft)
    const files = attachment.selectedFiles
    if (chunks.length === 0 && files.length === 0) return

    setMessageError(null)
    setIsSendingMessage(true)
    stopTyping()
    let sentChunksCount = 0
    let sentFilesCount = 0
    try {
      if (chunks.length === 0 && files.length > 0) {
        for (let fileIndex = 0; fileIndex < files.length; fileIndex += 1) {
          const result = await chatApi.sendDirectConversationMessage(
            conversationId,
            '',
            createClientMessageId(),
            {
              ...(fileIndex === 0 && replyTarget ? { replyToMessageId: replyTarget.id } : {}),
              file: files[fileIndex],
            },
          )
          sentFilesCount += 1
          setMessages((current) => mergeMessages(current, [result.data.message]))
          recordDirectMessage(result.data.message, user?.id ?? '')
        }
      } else {
        for (let index = 0; index < chunks.length; index += 1) {
          const chunk = chunks[index]!
          const attachedFirstFile = index === 0 ? files[0] : undefined
          const result = await chatApi.sendDirectConversationMessage(
            conversationId,
            chunk,
            createClientMessageId(),
            {
              ...(index === 0 && replyTarget ? { replyToMessageId: replyTarget.id } : {}),
              ...(attachedFirstFile ? { file: attachedFirstFile } : {}),
            },
          )
          sentChunksCount += 1
          if (attachedFirstFile) sentFilesCount += 1
          setMessages((current) => mergeMessages(current, [result.data.message]))
          recordDirectMessage(result.data.message, user?.id ?? '')
          if (
            chunk.includes('http')
            || chunk.includes('/calendar/shared/')
            || chunk.includes('/notes/')
          ) {
            void loadArchive()
          }
        }
        for (let fileIndex = 1; fileIndex < files.length; fileIndex += 1) {
          const result = await chatApi.sendDirectConversationMessage(
            conversationId,
            '',
            createClientMessageId(),
            {
              file: files[fileIndex],
            },
          )
          sentFilesCount += 1
          setMessages((current) => mergeMessages(current, [result.data.message]))
          recordDirectMessage(result.data.message, user?.id ?? '')
        }
      }
      setMessageDraftState('')
      setMessageError(null)
      setReplyTarget(null)
      attachment.clearAttachments()
      clearChatDraft('direct', conversationId)
    } catch (error) {
      if (sentFilesCount > 0) {
        attachment.removeSentAttachments(sentFilesCount)
      }
      if (sentChunksCount > 0) {
        const remaining = chunks.slice(sentChunksCount).join('\n')
        setMessageDraftState(remaining)
        setReplyTarget(null)
        persistDraftState(remaining, null)
      } else if (sentFilesCount > 0 && replyTarget) {
        setReplyTarget(null)
        persistDraftState(messageDraft, null)
      }
      if (error instanceof ApiError && error.fieldErrors?.file) {
        attachment.setAttachmentError(error.fieldErrors.file)
      } else if (error instanceof ApiError && error.fieldErrors?.content) {
        setMessageError(error.fieldErrors.content)
      } else {
        if (error instanceof ApiError && error.code === 'CHAT_REPLY_TARGET_REMOVED') {
          setReplyTarget(null)
          persistDraftState(messageDraft, null)
        }
        showToast(error instanceof ApiError ? error.message : t('chat.vm.sendMessageError'), 'error')
      }
    } finally {
      setIsSendingMessage(false)
    }
  }

  const sendQuickMessage = async (content: string) => {
    const trimmed = content.trim()
    if (!conversationId || !trimmed || isSendingMessage) return
    setIsSendingMessage(true)
    try {
      const result = await chatApi.sendDirectConversationMessage(conversationId, trimmed, createClientMessageId())
      setMessages((current) => mergeMessages(current, [result.data.message]))
      recordDirectMessage(result.data.message, user?.id ?? '')
      if (trimmed.includes('http') || trimmed.includes('/calendar/shared/') || trimmed.includes('/notes/')) {
        void loadArchive()
      }
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.sendMessageError'), 'error')
      throw error
    } finally {
      setIsSendingMessage(false)
    }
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

  const messageCharacterCount = useMemo(
    () => countChatMessageCharacters(messageDraft.trim()),
    [messageDraft],
  )

  return {
    isSocketDown,
    conversation,
    messages,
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
    isSendingMessage,
    loadError,
    setMessageDraft,
    startReply,
    cancelReply,
    sendMessage,
    sendQuickMessage,
    editMessage,
    recallMessage,
    deleteMessageForMe,
    togglePinMessage,
    unpinMessageById,
    jumpToMessage,
    toggleReaction,
    loadOlderMessages,
    goToLatestMessages,
    retry: load,
    goBack: () => navigate('/chat'),
  }
}
