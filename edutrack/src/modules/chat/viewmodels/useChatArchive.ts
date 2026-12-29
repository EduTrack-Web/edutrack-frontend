import { useCallback, useRef, useState } from 'react'

import type { ChatArchiveResponse } from '@/modules/chat/models/chat.types'

const EMPTY_ARCHIVE: ChatArchiveResponse = { links: [], images: [], files: [] }

export function useChatArchive(
  conversationId: string,
  fetchArchive: (conversationId: string) => Promise<{ data: ChatArchiveResponse }>,
) {
  const [loaded, setLoaded] = useState({ conversationId: '', archive: EMPTY_ARCHIVE })
  const latestRequest = useRef(0)

  const loadArchive = useCallback(async () => {
    if (!conversationId) return
    const requestId = ++latestRequest.current
    try {
      const { data } = await fetchArchive(conversationId)
      if (requestId === latestRequest.current) setLoaded({ conversationId, archive: { ...EMPTY_ARCHIVE, ...data } })
    } catch {
      if (requestId !== latestRequest.current) return
      setLoaded((current) => current.conversationId === conversationId ? current : { conversationId, archive: EMPTY_ARCHIVE })
    }
  }, [conversationId, fetchArchive])

  const isLoaded = loaded.conversationId === conversationId
  return { archive: isLoaded ? loaded.archive : EMPTY_ARCHIVE, isLoadingArchive: !isLoaded, loadArchive }
}
