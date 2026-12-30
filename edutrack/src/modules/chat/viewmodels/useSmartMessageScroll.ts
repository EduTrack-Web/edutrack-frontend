import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

export function useSmartMessageScroll(
  lastMessageId: string | undefined,
  lastMessageSenderId: string | undefined,
  currentUserId: string | undefined,
  highlightedMessageId: string | null,
  messageCount: number,
  conversationKey?: string,
) {
  const listRef = useRef<HTMLDivElement>(null)
  const isNearBottomRef = useRef(true)
  const previousLastMessageIdRef = useRef<string | undefined>(undefined)
  const previousCountRef = useRef(0)
  const hasAnchoredInitialRef = useRef(false)
  const previousConversationKeyRef = useRef<string | undefined>(conversationKey)
  const [isNearBottom, setIsNearBottom] = useState(true)
  const [pendingNewCount, setPendingNewCount] = useState(0)

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const list = listRef.current
    if (!list) return
    list.scrollTo({ top: list.scrollHeight, behavior })
    isNearBottomRef.current = true
    setIsNearBottom(true)
    setPendingNewCount(0)
  }, [])

  const handleScroll = useCallback(() => {
    const list = listRef.current
    if (!list) return
    const distanceFromBottom = list.scrollHeight - list.scrollTop - list.clientHeight
    const nearBottom = distanceFromBottom < 140
    isNearBottomRef.current = nearBottom
    setIsNearBottom(nearBottom)
    if (nearBottom) {
      setPendingNewCount(0)
    }
  }, [])

  useLayoutEffect(() => {
    if (previousConversationKeyRef.current !== conversationKey) {
      previousConversationKeyRef.current = conversationKey
      hasAnchoredInitialRef.current = false
      previousLastMessageIdRef.current = undefined
      previousCountRef.current = 0
    }

    if (hasAnchoredInitialRef.current || messageCount === 0 || highlightedMessageId) {
      return
    }

    const list = listRef.current
    if (!list) return

    hasAnchoredInitialRef.current = true
    previousLastMessageIdRef.current = lastMessageId
    previousCountRef.current = messageCount
    isNearBottomRef.current = true
    list.scrollTop = list.scrollHeight

    const rafId = window.requestAnimationFrame(() => {
      const activeList = listRef.current
      if (!activeList || highlightedMessageId) return
      activeList.scrollTop = activeList.scrollHeight
      isNearBottomRef.current = true
      setIsNearBottom(true)
      setPendingNewCount(0)
    })

    return () => window.cancelAnimationFrame(rafId)
  }, [conversationKey, highlightedMessageId, lastMessageId, messageCount])

  useEffect(() => {
    if (!lastMessageId) {
      previousLastMessageIdRef.current = undefined
      previousCountRef.current = messageCount
      return
    }

    const prevId = previousLastMessageIdRef.current
    const prevCount = previousCountRef.current
    previousLastMessageIdRef.current = lastMessageId
    previousCountRef.current = messageCount

    if (!prevId || prevId === lastMessageId) {
      return
    }

    const isOwnNewMessage = Boolean(currentUserId && lastMessageSenderId === currentUserId)
    if (isOwnNewMessage || isNearBottomRef.current) {
      const rafId = window.requestAnimationFrame(() => {
        const list = listRef.current
        if (!list) return
        list.scrollTo({ top: list.scrollHeight, behavior: isOwnNewMessage ? 'auto' : 'smooth' })
        isNearBottomRef.current = true
        setIsNearBottom(true)
        setPendingNewCount(0)
      })
      return () => window.cancelAnimationFrame(rafId)
    }

    if (messageCount > prevCount) {
      const rafId = window.requestAnimationFrame(() => {
        setPendingNewCount((count) => count + Math.max(1, messageCount - prevCount))
      })
      return () => window.cancelAnimationFrame(rafId)
    }
    return undefined
  }, [currentUserId, lastMessageId, lastMessageSenderId, messageCount])

  useEffect(() => {
    const list = listRef.current
    if (!list) return undefined
    const keepAtBottom = () => {
      if (isNearBottomRef.current && !highlightedMessageId) list.scrollTop = list.scrollHeight
    }
    const resizeObserver = new ResizeObserver(keepAtBottom)
    resizeObserver.observe(list)
    list.addEventListener('load', keepAtBottom, true)
    return () => {
      resizeObserver.disconnect()
      list.removeEventListener('load', keepAtBottom, true)
    }
  }, [highlightedMessageId])

  return {
    listRef,
    isNearBottom,
    pendingNewCount,
    handleScroll,
    scrollToBottom,
  }
}
