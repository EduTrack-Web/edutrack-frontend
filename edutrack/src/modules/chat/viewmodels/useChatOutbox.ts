import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

import type { ChatUserSummary } from '@/modules/chat/models/chat.types'
import { createClientMessageId } from '@/modules/chat/models/chatClientMessageId'
import {
  buildOutgoingBatches,
  pendingOutgoing,
  toOutgoingMessageView,
  type OutgoingChatMessage,
  type WithOutgoing,
} from '@/modules/chat/models/chatOutbox'
import { chatOutboxStore } from '@/modules/chat/services/chatOutboxStore'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'

interface OutboxMessage {
  clientMessageId: string
  sender: ChatUserSummary
}

interface UseChatOutboxOptions<TMessage extends OutboxMessage> {
  kind: 'direct' | 'group'
  conversationId: string
  currentUser: ChatUserSummary | null
  messages: readonly TMessage[]
  sendBatch: (batch: readonly OutgoingChatMessage[]) => Promise<TMessage[]>
  onDelivered: (messages: TMessage[], isStillOpen: boolean) => void
}

export const chatOutboxKey = (userId: string, kind: 'direct' | 'group', conversationId: string): string =>
  conversationId && userId ? `${userId}.${kind}.${conversationId}` : ''

const REPLY_TARGET_ERRORS = new Set(['CHAT_REPLY_TARGET_REMOVED', 'CHAT_REPLY_TARGET_NOT_FOUND'])

export function useChatOutbox<TMessage extends OutboxMessage>({
  kind,
  conversationId,
  currentUser,
  messages,
  sendBatch,
  onDelivered,
}: UseChatOutboxOptions<TMessage>) {
  const { t } = useTranslation()
  const currentUserId = currentUser?.id ?? ''
  const key = chatOutboxKey(currentUserId, kind, conversationId)
  const openKeyRef = useRef('')
  const outgoing = useSyncExternalStore(chatOutboxStore.subscribe, () => chatOutboxStore.get(key))
  const pending = useMemo(
    () => pendingOutgoing(outgoing, messages, currentUserId),
    [currentUserId, messages, outgoing],
  )

  useEffect(() => {
    openKeyRef.current = key
    return () => { openKeyRef.current = '' }
  }, [key])

  useEffect(() => {
    if (!key || pending.length === outgoing.length) return
    const waiting = new Set(pending.map((item) => item.clientMessageId))
    chatOutboxStore.remove(key, new Set(
      outgoing.filter((item) => !waiting.has(item.clientMessageId)).map((item) => item.clientMessageId),
    ))
  }, [key, outgoing, pending])

  const deliver = async (batch: readonly OutgoingChatMessage[]) => {
    const ids = new Set(batch.map((item) => item.clientMessageId))
    try {
      const delivered = await sendBatch(batch)
      flushSync(() => onDelivered(delivered, openKeyRef.current === key))
      chatOutboxStore.remove(key, ids)
    } catch (error) {
      const errorMessage = error instanceof ApiError ? error.message : t('chat.outbox.networkError')
      const isReplyGone = error instanceof ApiError && REPLY_TARGET_ERRORS.has(error.code)
      chatOutboxStore.update(key, (current) => current.map((item) => (
        ids.has(item.clientMessageId)
          ? { ...item, status: 'failed', errorMessage, ...(isReplyGone ? { replyTo: undefined } : {}) }
          : item
      )))
    }
  }

  const send = (draft: Parameters<typeof buildOutgoingBatches>[0]) => {
    if (!key) return
    for (const batch of buildOutgoingBatches(draft, createClientMessageId, new Date().toISOString())) {
      chatOutboxStore.add(key, batch)
      void chatOutboxStore.enqueue(key, () => deliver(batch))
    }
  }

  const retry = (clientMessageId: string) => {
    const item = outgoing.find((candidate) => candidate.clientMessageId === clientMessageId)
    if (!key || item?.status !== 'failed') return
    const next: OutgoingChatMessage = { ...item, status: 'sending', errorMessage: undefined }
    chatOutboxStore.update(key, (current) =>
      current.map((candidate) => (candidate.clientMessageId === clientMessageId ? next : candidate)))
    void chatOutboxStore.enqueue(key, () => deliver([next]))
  }

  const discard = useCallback((clientMessageId: string) => {
    chatOutboxStore.releasePreview(clientMessageId)
    chatOutboxStore.remove(key, new Set([clientMessageId]))
  }, [key])

  const displayMessages = useMemo((): WithOutgoing<TMessage>[] => {
    if (!currentUser || pending.length === 0) return [...messages]
    return [
      ...messages,
      ...pending.map((item) => toOutgoingMessageView(item, currentUser) as unknown as WithOutgoing<TMessage>),
    ]
  }, [currentUser, messages, pending])

  return { displayMessages, send, retry, discard }
}
