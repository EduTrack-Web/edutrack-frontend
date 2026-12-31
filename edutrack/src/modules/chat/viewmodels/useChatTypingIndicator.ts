import { useCallback, useEffect, useRef, useState } from 'react'

import {
  applyTypingEvent,
  TYPING_EXPIRE_MS,
  TYPING_HEARTBEAT_MS,
  TYPING_IDLE_MS,
  type TypingUser,
} from '@/modules/chat/models/chatTyping'
import type { ChatTypingEvent } from '@/modules/chat/models/chat.types'
import type { ChatSocket } from '@/modules/chat/services/chatSocket'
import { useUserProfilePatch } from '@/shared/viewmodels/useUserProfilePatch'

export function useChatTypingIndicator(
  conversationType: 'group' | 'direct',
  conversationId: string,
  currentUserId: string,
) {
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([])
  useUserProfilePatch((patch) => {
    setTypingUsers(patch)
  })
  const socketRef = useRef<ChatSocket | null>(null)
  const isTypingSentRef = useRef(false)
  const lastTypingSentAtRef = useRef(0)
  const idleTimerRef = useRef<number | null>(null)
  const remoteTimersRef = useRef<Map<string, number>>(new Map())

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current)
      idleTimerRef.current = null
    }
  }, [])

  const stopTyping = useCallback(() => {
    clearIdleTimer()
    if (isTypingSentRef.current && socketRef.current && conversationId) {
      socketRef.current.emit('chat:typing-stop', { conversationType, conversationId })
      isTypingSentRef.current = false
    }
  }, [clearIdleTimer, conversationId, conversationType])

  const notifyTyping = useCallback(() => {
    if (!socketRef.current || !conversationId) return
    const now = Date.now()
    if (!isTypingSentRef.current || now - lastTypingSentAtRef.current >= TYPING_HEARTBEAT_MS) {
      socketRef.current.emit('chat:typing-start', { conversationType, conversationId })
      isTypingSentRef.current = true
      lastTypingSentAtRef.current = now
    }
    clearIdleTimer()
    idleTimerRef.current = window.setTimeout(() => {
      stopTyping()
    }, TYPING_IDLE_MS)
  }, [clearIdleTimer, conversationId, conversationType, stopTyping])

  const bindSocket = useCallback((socket: ChatSocket | null) => {
    socketRef.current = socket
    if (!socket) return () => undefined

    const handleTyping = (event: ChatTypingEvent) => {
      if (
        event.conversationType !== conversationType
        || event.conversationId !== conversationId
        || event.userId === currentUserId
      ) {
        return
      }
      const existingTimer = remoteTimersRef.current.get(event.userId)
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer)
        remoteTimersRef.current.delete(event.userId)
      }

      setTypingUsers((current) => applyTypingEvent(current, event))
      if (!event.isTyping) return

      const expireTimer = window.setTimeout(() => {
        remoteTimersRef.current.delete(event.userId)
        setTypingUsers((current) => current.filter((item) => item.userId !== event.userId))
      }, TYPING_EXPIRE_MS)
      remoteTimersRef.current.set(event.userId, expireTimer)
    }

    const remoteTimers = remoteTimersRef.current
    socket.on('chat:typing', handleTyping)
    return () => {
      stopTyping()
      socket.off('chat:typing', handleTyping)
      for (const timer of remoteTimers.values()) window.clearTimeout(timer)
      remoteTimers.clear()
      setTypingUsers([])
      socketRef.current = null
    }
  }, [conversationId, conversationType, currentUserId, stopTyping])

  useEffect(() => {
    const remoteTimers = remoteTimersRef.current
    return () => {
      clearIdleTimer()
      for (const timer of remoteTimers.values()) {
        window.clearTimeout(timer)
      }
      remoteTimers.clear()
    }
  }, [clearIdleTimer, conversationId])

  return {
    typingUsers,
    bindSocket,
    notifyTyping,
    stopTyping,
  }
}
