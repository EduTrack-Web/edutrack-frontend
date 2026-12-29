import { useCallback, useState, type PropsWithChildren } from 'react'

import { ChatImageViewer, type ChatViewerImage } from '@/modules/chat/components/ChatImageViewer'
import type { ChatArchiveAttachmentItem, ChatMessageAttachment } from '@/modules/chat/models/chat.types'
import { ChatImageViewerContext } from '@/modules/chat/viewmodels/chatImageViewerContext'

export function ChatImageViewerProvider({ images, children }: PropsWithChildren<{ images: ChatArchiveAttachmentItem[] }>) {
  const [current, setCurrent] = useState<ChatViewerImage | null>(null)
  const openImage = useCallback((attachment: ChatMessageAttachment) => setCurrent({ attachment }), [])

  const oldestFirst: ChatViewerImage[] = [...images].reverse()
  const isListed = oldestFirst.some((item) => item.attachment.id === current?.attachment.id)

  return (
    <ChatImageViewerContext value={openImage}>
      {children}
      {current && (
        <ChatImageViewer
          currentId={current.attachment.id}
          images={isListed ? oldestFirst : [current]}
          onClose={() => setCurrent(null)}
          onSelect={setCurrent}
        />
      )}
    </ChatImageViewerContext>
  )
}
