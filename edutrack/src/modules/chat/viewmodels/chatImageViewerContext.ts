import { createContext, useContext } from 'react'

import type { ChatMessageAttachment } from '@/modules/chat/models/chat.types'

export const ChatImageViewerContext = createContext<(attachment: ChatMessageAttachment) => void>(() => undefined)

export const useChatImageViewer = () => useContext(ChatImageViewerContext)
