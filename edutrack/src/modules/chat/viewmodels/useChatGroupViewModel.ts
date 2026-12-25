import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import type {
  ChatArchiveResponse,
  ChatGroupDetail,
  ChatGroupHistoryVisibility,
  ChatGroupInviteResult,
  ChatGroupMembershipRemovedEvent,
  ChatGroupRole,
  ChatMessage,
  ChatMessagePinUpdatedEvent,
  ChatMessagePollUpdatedEvent,
  ChatMessageReactionEmoji,
  ChatMessageReactionUpdatedEvent,
  ChatMessageUpdatedEvent,
  ChatPinnedMessageItem,
  ChatUserSummary,
  CreateChatMessagePollInput,
} from '@/modules/chat/models/chat.types'
import {
  applyMentionSelection,
  applyMessageReactionsUpdate,
  filterMentionMembers,
  findMentionTrigger,
  resolveMentionUserIds,
  type MentionTrigger,
} from '@/modules/chat/models/chatGroupInteraction'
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
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useChatAttachmentDraft } from '@/modules/chat/viewmodels/useChatAttachmentDraft'
import { useChatLayout } from '@/modules/chat/viewmodels/useChatLayout'
import { useChatTypingIndicator } from '@/modules/chat/viewmodels/useChatTypingIndicator'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface GroupLocationState {
  invite?: ChatGroupInviteResult
}

export type ChatRealtimeStatus = 'connecting' | 'connected' | 'disconnected'

const EMPTY_ARCHIVE: ChatArchiveResponse = { links: [] }

const mergeMessages = (
  currentMessages: readonly ChatMessage[],
  incomingMessages: readonly ChatMessage[],
): ChatMessage[] => {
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

export function useChatGroupViewModel() {
  const { groupId = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const highlightedMessageId = searchParams.get('message') ?? ''
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, tApi } = useTranslation()
  const { friends, recordGroupMessage, clearConversationUnread, removeGroup, syncGroupSummary, silentReload } = useChatLayout().vm
  const { showToast } = useToast()
  const attachment = useChatAttachmentDraft()
  const initialInvite = (location.state as GroupLocationState | null)?.invite
  const [group, setGroup] = useState<ChatGroupDetail | null>(null)
  const [invite, setInvite] = useState<ChatGroupInviteResult | null>(initialInvite ?? null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pinnedMessages, setPinnedMessages] = useState<ChatPinnedMessageItem[]>([])
  const [archive, setArchive] = useState<ChatArchiveResponse>(EMPTY_ARCHIVE)
  const [isLoadingArchive, setIsLoadingArchive] = useState(false)
  const [nextMessageCursor, setNextMessageCursor] = useState<string | null>(null)
  const [jumpedMessageId, setJumpedMessageId] = useState('')
  const [messageDraft, setMessageDraftState] = useState('')
  const [messageError, setMessageError] = useState<string | null>(null)
  const [replyTarget, setReplyTarget] = useState<StoredReplyPreview | null>(null)
  const [selectedMentions, setSelectedMentions] = useState<ChatUserSummary[]>([])
  const [mentionTrigger, setMentionTrigger] = useState<MentionTrigger | null>(null)
  const [reactingMessageIds, setReactingMessageIds] = useState<ReadonlySet<string>>(() => new Set())
  const [pinningMessageIds, setPinningMessageIds] = useState<ReadonlySet<string>>(() => new Set())
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingOlderMessages, setIsLoadingOlderMessages] = useState(false)
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const [isCreatingInvite, setIsCreatingInvite] = useState(false)
  const [isMutatingGroup, setIsMutatingGroup] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [realtimeStatus, setRealtimeStatus] = useState<ChatRealtimeStatus>('connecting')
  const {
    typingUsers,
    bindSocket: bindTypingSocket,
    notifyTyping,
    stopTyping,
  } = useChatTypingIndicator('group', groupId, user?.id ?? '')

  const markRead = useCallback(async () => {
    if (!groupId) return
    clearConversationUnread('group', groupId)
    try {
      await chatApi.markGroupAsRead(groupId)
    } catch {
      // Non-fatal.
    }
  }, [clearConversationUnread, groupId])

  const loadArchive = useCallback(async () => {
    if (!groupId) return
    setIsLoadingArchive(true)
    try {
      const result = await chatApi.getGroupArchive(groupId)
      setArchive(result.data)
    } catch {
      // Non-fatal.
    } finally {
      setIsLoadingArchive(false)
    }
  }, [groupId])

  const load = useCallback(async () => {
    if (!groupId) return
    setIsLoading(true)
    setLoadError(null)
    try {
      const [groupResult, messageResult, pinResult] = await Promise.all([
        chatApi.getGroup(groupId),
        chatApi.getGroupMessages(groupId, undefined, highlightedMessageId || undefined),
        chatApi.getGroupPinnedMessages(groupId),
      ])
      const restoredDraft = loadChatDraft('group', groupId)
      setGroup(groupResult.data.group)
      setMessages(messageResult.data.messages)
      setPinnedMessages(pinResult.data.pinnedMessages)
      setNextMessageCursor(messageResult.data.nextCursor)
      setMessageDraftState(restoredDraft?.content ?? '')
      setReplyTarget(restoredDraft?.replyTo ?? null)
      setMessageError(null)
      setSelectedMentions([])
      setMentionTrigger(null)
      void markRead()
      void loadArchive()
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : t('chat.vm.groupLoadError'))
    } finally {
      setIsLoading(false)
    }
  }, [groupId, highlightedMessageId, loadArchive, markRead, t])

  const catchUpMessages = useCallback(async () => {
    if (!groupId) return
    try {
      const [messageResult, pinResult] = await Promise.all([
        chatApi.getGroupMessages(groupId),
        chatApi.getGroupPinnedMessages(groupId),
      ])
      setMessages((current) => mergeMessages(current, messageResult.data.messages))
      setPinnedMessages(pinResult.data.pinnedMessages)
      void markRead()
    } catch {
      // Handled by REST actions.
    }
  }, [groupId, markRead])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  useEffect(() => {
    if (!group?.id) return undefined
    const socket = createChatSocket()
    const unbindTyping = bindTypingSocket(socket)
    let hasConnectedBefore = false

    const joinGroup = () => {
      setRealtimeStatus('connecting')
      socket.emit('chat:join-group', { groupId: group.id }, (result) => {
        if (result.success) {
          setRealtimeStatus('connected')
          // Tin đến giữa lúc tải trang và lúc vào phòng không được đẩy tới, phải tải bù.
          if (hasConnectedBefore || !highlightedMessageId) void catchUpMessages()
          hasConnectedBefore = true
          return
        }
        setRealtimeStatus('disconnected')
      })
    }
    const receiveMessage = (message: ChatMessage) => {
      if (message.groupId === group.id) {
        setMessages((current) => mergeMessages(current, [message]))
        recordGroupMessage(message, user?.id ?? '')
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
      if (payload.conversationType !== 'group' || payload.conversationId !== group.id) return
      const updated = payload.message as ChatMessage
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
    const receivePollUpdated = (payload: ChatMessagePollUpdatedEvent) => {
      if (payload.groupId !== group.id) return
      setMessages((current) =>
        current.map((msg) => (msg.id === payload.messageId ? { ...msg, poll: payload.poll } : msg)),
      )
    }
    const receiveReactionUpdate = (payload: ChatMessageReactionUpdatedEvent) => {
      if (payload.groupId === group.id) {
        setMessages((current) => applyMessageReactionsUpdate(current, payload))
      }
    }
    const receivePinUpdated = (payload: ChatMessagePinUpdatedEvent) => {
      if (payload.conversationType !== 'group' || payload.conversationId !== group.id) return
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
    const receiveMembershipRemoved = (payload: ChatGroupMembershipRemovedEvent) => {
      if (payload.groupId === group.id && payload.userId === user?.id) {
        removeGroup(group.id)
        navigate('/chat', { replace: true })
      }
    }
    const markDisconnected = () => setRealtimeStatus('disconnected')

    socket.on('connect', joinGroup)
    socket.on('chat:message-created', receiveMessage)
    socket.on('chat:message-updated', receiveMessageUpdated)
    socket.on('chat:message-poll-updated', receivePollUpdated)
    socket.on('chat:message-reaction-updated', receiveReactionUpdate)
    socket.on('chat:message-pin-updated', receivePinUpdated)
    socket.on('chat:group-membership-removed', receiveMembershipRemoved)
    socket.on('disconnect', markDisconnected)
    socket.on('connect_error', markDisconnected)
    socket.connect()

    return () => {
      unbindTyping()
      socket.emit('chat:leave-group', { groupId: group.id })
      socket.off('connect', joinGroup)
      socket.off('chat:message-created', receiveMessage)
      socket.off('chat:message-updated', receiveMessageUpdated)
      socket.off('chat:message-poll-updated', receivePollUpdated)
      socket.off('chat:message-reaction-updated', receiveReactionUpdate)
      socket.off('chat:message-pin-updated', receivePinUpdated)
      socket.off('chat:group-membership-removed', receiveMembershipRemoved)
      socket.off('disconnect', markDisconnected)
      socket.off('connect_error', markDisconnected)
      socket.disconnect()
    }
  }, [bindTypingSocket, catchUpMessages, group?.id, highlightedMessageId, loadArchive, markRead, navigate, recordGroupMessage, removeGroup, showToast, t, user?.id])

  const loadOlderMessages = async () => {
    if (!groupId || !nextMessageCursor || isLoadingOlderMessages) return
    setIsLoadingOlderMessages(true)
    try {
      const result = await chatApi.getGroupMessages(groupId, nextMessageCursor)
      setMessages((current) => mergeMessages(result.data.messages, current))
      setNextMessageCursor(result.data.nextCursor)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.loadMoreMessagesError'), 'error')
    } finally {
      setIsLoadingOlderMessages(false)
    }
  }

  const persistDraftState = (content: string, reply: StoredReplyPreview | null) => {
    if (!groupId) return
    saveChatDraft('group', groupId, {
      content,
      ...(reply ? { replyTo: reply } : {}),
    })
  }

  const setMessageDraft = (value: string, cursorPosition?: number) => {
    setMessageDraftState(value)
    setMessageError(null)
    setMentionTrigger(findMentionTrigger(value, cursorPosition ?? value.length))
    persistDraftState(value, replyTarget)
    if (value.trim()) {
      notifyTyping()
    } else {
      stopTyping()
    }
  }

  const updateMentionCursor = (cursorPosition: number) => {
    setMentionTrigger(findMentionTrigger(messageDraft, cursorPosition))
  }

  const mentionSuggestions = group && mentionTrigger
    ? filterMentionMembers(group.members, user?.id ?? '', mentionTrigger.query)
    : []

  const selectMention = (member: ChatUserSummary): number | null => {
    if (!mentionTrigger) return null
    const { nextDraft, nextCursor } = applyMentionSelection(messageDraft, mentionTrigger, member)
    setMessageDraftState(nextDraft)
    setMessageError(null)
    setMentionTrigger(null)
    setSelectedMentions((current) =>
      current.some((item) => item.id === member.id) ? current : [...current, member],
    )
    persistDraftState(nextDraft, replyTarget)
    notifyTyping()
    return nextCursor
  }

  const startReply = (message: ChatMessage) => {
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
    if (!groupId || isSendingMessage || !canSend) return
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
          const result = await chatApi.sendGroupMessage(groupId, '', createClientMessageId(), {
            ...(fileIndex === 0 && replyTarget ? { replyToMessageId: replyTarget.id } : {}),
            file: files[fileIndex],
          })
          sentFilesCount += 1
          setMessages((current) => mergeMessages(current, [result.data.message]))
          recordGroupMessage(result.data.message, user?.id ?? '')
        }
      } else {
        for (let index = 0; index < chunks.length; index += 1) {
          const chunk = chunks[index]!
          const chunkMentionUserIds = resolveMentionUserIds(
            chunk,
            selectedMentions,
            group?.members ?? [],
            user?.id ?? '',
          )
          const attachedFirstFile = index === 0 ? files[0] : undefined
          const result = await chatApi.sendGroupMessage(groupId, chunk, createClientMessageId(), {
            ...(index === 0 && replyTarget ? { replyToMessageId: replyTarget.id } : {}),
            ...(chunkMentionUserIds.length > 0 ? { mentionUserIds: chunkMentionUserIds } : {}),
            ...(attachedFirstFile ? { file: attachedFirstFile } : {}),
          })
          sentChunksCount += 1
          if (attachedFirstFile) sentFilesCount += 1
          setMessages((current) => mergeMessages(current, [result.data.message]))
          recordGroupMessage(result.data.message, user?.id ?? '')
          if (
            chunk.includes('http')
            || chunk.includes('/calendar/shared/')
            || chunk.includes('/notes/')
          ) {
            void loadArchive()
          }
        }
        for (let fileIndex = 1; fileIndex < files.length; fileIndex += 1) {
          const result = await chatApi.sendGroupMessage(groupId, '', createClientMessageId(), {
            file: files[fileIndex],
          })
          sentFilesCount += 1
          setMessages((current) => mergeMessages(current, [result.data.message]))
          recordGroupMessage(result.data.message, user?.id ?? '')
        }
      }
      setMessageDraftState('')
      setMessageError(null)
      setReplyTarget(null)
      setSelectedMentions([])
      setMentionTrigger(null)
      attachment.clearAttachments()
      clearChatDraft('group', groupId)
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
    if (!groupId || !trimmed || isSendingMessage) return
    setIsSendingMessage(true)
    try {
      const result = await chatApi.sendGroupMessage(groupId, trimmed, createClientMessageId())
      setMessages((current) => mergeMessages(current, [result.data.message]))
      recordGroupMessage(result.data.message, user?.id ?? '')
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

  const createPoll = async (poll: CreateChatMessagePollInput) => {
    if (!groupId || isSendingMessage) return
    setIsSendingMessage(true)
    try {
      const result = await chatApi.sendGroupMessage(groupId, poll.question.trim(), createClientMessageId(), { poll })
      setMessages((current) => mergeMessages(current, [result.data.message]))
      recordGroupMessage(result.data.message, user?.id ?? '')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.createPollError'), 'error')
      throw error
    } finally {
      setIsSendingMessage(false)
    }
  }

  const votePoll = async (messageId: string, optionIds: string[]) => {
    if (!groupId) return
    try {
      const result = await chatApi.voteGroupPoll(groupId, messageId, optionIds)
      if (result.data.poll) {
        setMessages((current) =>
          current.map((msg) => (msg.id === messageId ? { ...msg, poll: result.data.poll } : msg)),
        )
      }
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.votePollError'), 'error')
    }
  }

  const closePoll = async (messageId: string) => {
    if (!groupId) return
    try {
      const result = await chatApi.closeGroupPoll(groupId, messageId)
      if (result.data.poll) {
        setMessages((current) =>
          current.map((msg) => (msg.id === messageId ? { ...msg, poll: result.data.poll } : msg)),
        )
      }
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.closePollError'), 'error')
    }
  }

  const editMessage = async (messageId: string, content: string) => {
    if (!groupId) return
    try {
      const result = await chatApi.editGroupMessage(groupId, messageId, content)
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
    if (!groupId) return
    try {
      const result = await chatApi.recallGroupMessage(groupId, messageId)
      setMessages((current) => mergeMessages(current, [result.data.message]))
      setPinnedMessages((current) => current.filter((item) => item.id !== messageId))
      void loadArchive()
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.recallMessageError'), 'error')
    }
  }

  const deleteMessageForMe = async (messageId: string) => {
    if (!groupId) return
    try {
      await chatApi.deleteGroupMessageForMe(groupId, messageId)
      setMessages((current) => current.filter((item) => item.id !== messageId))
      setPinnedMessages((current) => current.filter((item) => item.id !== messageId))
      void loadArchive()
      void silentReload()
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.deleteMessageError'), 'error')
    }
  }

  const togglePinMessage = async (message: ChatMessage) => {
    if (!groupId || pinningMessageIds.has(message.id)) return
    setPinningMessageIds((current) => new Set([...current, message.id]))
    try {
      if (message.isPinned) {
        await chatApi.unpinGroupMessage(groupId, message.id)
        setMessages((current) =>
          current.map((item) => (
            item.id === message.id ? { ...item, isPinned: false, pinnedBy: undefined } : item
          )),
        )
        setPinnedMessages((current) => current.filter((item) => item.id !== message.id))
        showToast(t('chat.pin.unpinnedSelfNotice'), 'success')
      } else {
        const result = await chatApi.pinGroupMessage(groupId, message.id)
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
    if (!groupId || pinningMessageIds.has(messageId)) return
    setPinningMessageIds((current) => new Set([...current, messageId]))
    try {
      await chatApi.unpinGroupMessage(groupId, messageId)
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
    if (!groupId) return
    if (messages.some((item) => item.id === messageId)) {
      setJumpedMessageId(messageId)
      document.getElementById(`chat-message-${messageId}`)?.scrollIntoView({
        block: 'center',
        behavior: 'smooth',
      })
      return
    }
    try {
      const result = await chatApi.getGroupMessages(groupId, undefined, messageId)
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
    if (!groupId) return
    try {
      const result = await chatApi.getGroupMessages(groupId)
      setMessages(result.data.messages)
      setNextMessageCursor(result.data.nextCursor)
    } catch {
      // Non-fatal.
    }
  }

  const toggleReaction = async (messageId: string, emoji: ChatMessageReactionEmoji) => {
    if (!groupId || reactingMessageIds.has(messageId)) return
    setReactingMessageIds((current) => new Set([...current, messageId]))
    try {
      const result = await chatApi.toggleGroupMessageReaction(groupId, messageId, emoji)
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

  const updateGroup = async (input: {
    name?: string
    description?: string
    inviteLinksEnabled?: boolean
    historyVisibility?: ChatGroupHistoryVisibility
    requireJoinApproval?: boolean
    joinQuestions?: string[]
  }) => {
    if (!groupId || isMutatingGroup) return
    setIsMutatingGroup(true)
    try {
      const res = await chatApi.updateGroup(groupId, input)
      setGroup(res.data.group)
      syncGroupSummary(res.data.group)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.updateGroupError'), 'error')
    } finally {
      setIsMutatingGroup(false)
    }
  }

  const cancelInvitation = async (invitationId: string) => {
    if (!groupId || isMutatingGroup) return
    setIsMutatingGroup(true)
    try {
      const res = await chatApi.cancelGroupInvitation(groupId, invitationId)
      setGroup(res.data.group)
      syncGroupSummary(res.data.group)
      showToast(t('chat.vm.cancelInviteSuccess'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.cancelInviteError'), 'error')
    } finally {
      setIsMutatingGroup(false)
    }
  }

  const approveJoinRequest = async (requestId: string) => {
    if (!groupId || isMutatingGroup) return
    setIsMutatingGroup(true)
    try {
      const res = await chatApi.approveGroupJoinRequest(groupId, requestId)
      setGroup(res.data.group)
      syncGroupSummary(res.data.group)
      showToast(t('chat.vm.approveJoinSuccess'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.approveJoinError'), 'error')
    } finally {
      setIsMutatingGroup(false)
    }
  }

  const rejectJoinRequest = async (requestId: string) => {
    if (!groupId || isMutatingGroup) return
    setIsMutatingGroup(true)
    try {
      const res = await chatApi.rejectGroupJoinRequest(groupId, requestId)
      setGroup(res.data.group)
      syncGroupSummary(res.data.group)
      showToast(t('chat.vm.rejectJoinSuccess'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.rejectJoinError'), 'error')
    } finally {
      setIsMutatingGroup(false)
    }
  }

  const uploadGroupAvatar = async (file: File) => {
    if (!groupId || isMutatingGroup) return
    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
    if (!allowedTypes.has(file.type)) {
      showToast(t('chat.vm.avatarInvalidType'), 'warning')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast(t('chat.vm.avatarTooLarge'), 'warning')
      return
    }
    setIsMutatingGroup(true)
    setIsUploadingAvatar(true)
    try {
      const res = await chatApi.uploadGroupAvatar(groupId, file)
      setGroup(res.data.group)
      syncGroupSummary(res.data.group)
      showToast(t('chat.vm.avatarUpdated'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.avatarUpdateError'), 'error')
    } finally {
      setIsUploadingAvatar(false)
      setIsMutatingGroup(false)
    }
  }

  const addMembers = async (participantIds: string[]) => {
    if (!groupId || isMutatingGroup) return
    setIsMutatingGroup(true)
    try {
      const res = await chatApi.addGroupMembers(groupId, participantIds)
      setGroup(res.data.group)
      syncGroupSummary(res.data.group)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.addMemberError'), 'error')
    } finally {
      setIsMutatingGroup(false)
    }
  }

  const updateMemberRole = async (memberId: string, role: ChatGroupRole) => {
    if (!groupId || isMutatingGroup) return
    setIsMutatingGroup(true)
    try {
      const res = await chatApi.updateGroupMemberRole(groupId, memberId, role)
      setGroup(res.data.group)
      syncGroupSummary(res.data.group)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.updateRoleError'), 'error')
    } finally {
      setIsMutatingGroup(false)
    }
  }

  const removeMember = async (memberId: string) => {
    if (!groupId || isMutatingGroup) return
    setIsMutatingGroup(true)
    try {
      const res = await chatApi.removeGroupMember(groupId, memberId)
      setGroup(res.data.group)
      syncGroupSummary(res.data.group)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.removeMemberError'), 'error')
    } finally {
      setIsMutatingGroup(false)
    }
  }

  const leaveGroup = async () => {
    if (!groupId || isMutatingGroup) return
    setIsMutatingGroup(true)
    try {
      await chatApi.leaveGroup(groupId)
      removeGroup(groupId)
      navigate('/chat', { replace: true })
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.leaveGroupError'), 'error')
    } finally {
      setIsMutatingGroup(false)
    }
  }

  const createInviteLink = async () => {
    if (!groupId || isCreatingInvite) return
    setIsCreatingInvite(true)
    try {
      const result = await chatApi.createGroupInviteLink(groupId)
      setInvite(result.data.invite)
      showToast(tApi(result.message, 'chat.vm.createInviteLinkSuccess'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.createInviteLinkError'), 'error')
    } finally {
      setIsCreatingInvite(false)
    }
  }

  const copyInvite = async () => {
    if (!invite) return
    try {
      await navigator.clipboard.writeText(invite.url)
      showToast(t('chat.vm.copyInviteSuccess'), 'success')
    } catch {
      showToast(t('chat.vm.copyInviteManual'), 'warning')
    }
  }

  const messageCharacterCount = useMemo(
    () => countChatMessageCharacters(messageDraft.trim()),
    [messageDraft],
  )

  return {
    group,
    friends,
    invite,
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
    mentionSuggestions,
    reactingMessageIds,
    pinningMessageIds,
    typingUsers,
    hasOlderMessages: Boolean(nextMessageCursor),
    isLoading,
    isLoadingOlderMessages,
    isSendingMessage,
    isCreatingInvite,
    isMutatingGroup,
    realtimeStatus,
    loadError,
    setMessageDraft,
    updateMentionCursor,
    selectMention,
    dismissMentions: () => setMentionTrigger(null),
    startReply,
    cancelReply,
    sendMessage,
    sendQuickMessage,
    createPoll,
    votePoll,
    closePoll,
    editMessage,
    recallMessage,
    deleteMessageForMe,
    togglePinMessage,
    unpinMessageById,
    jumpToMessage,
    toggleReaction,
    updateGroup,
    uploadGroupAvatar,
    isUploadingAvatar,
    cancelInvitation,
    approveJoinRequest,
    rejectJoinRequest,
    addMembers,
    updateMemberRole,
    removeMember,
    leaveGroup,
    loadOlderMessages,
    goToLatestMessages,
    createInviteLink,
    copyInvite,
    retry: load,
    goBack: () => navigate('/chat'),
  }
}
