import { useCallback, useEffect, useRef, useState } from 'react'

import type { ChatTypingEvent } from '@/modules/chat/models/chat.types'
import type { ChatSocket } from '@/modules/chat/services/chatSocket'

export function useChatTypingIndicator(
  conversationType: 'group' | 'direct',
  conversationId: string,
  currentUserId: string,
) {
  const [typingUsers, setTypingUsers] = useState<Array<{ userId: string; fullName: string }>>([])
  const socketRef = useRef<ChatSocket | null>(null)
  const isTypingSentRef = useRef(false)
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
    if (!isTypingSentRef.current) {
      socketRef.current.emit('chat:typing-start', { conversationType, conversationId })
      isTypingSentRef.current = true
    }
    clearIdleTimer()
    idleTimerRef.current = window.setTimeout(() => {
      stopTyping()
    }, 2_200)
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

      if (!event.isTyping) {
        setTypingUsers((current) => current.filter((item) => item.userId !== event.userId))
        return
      }

      setTypingUsers((current) => {
        if (current.some((item) => item.userId === event.userId)) return current
        return [...current, { userId: event.userId, fullName: event.fullName }]
      })

      const expireTimer = window.setTimeout(() => {
        remoteTimersRef.current.delete(event.userId)
        setTypingUsers((current) => current.filter((item) => item.userId !== event.userId))
      }, 4_000)
      remoteTimersRef.current.set(event.userId, expireTimer)
    }

    socket.on('chat:typing', handleTyping)
    return () => {
      stopTyping()
      socket.off('chat:typing', handleTyping)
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
