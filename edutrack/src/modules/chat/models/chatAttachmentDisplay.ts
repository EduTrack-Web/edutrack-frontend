import type { ChatMessageAttachment } from '@/modules/chat/models/chat.types'
import { hasArchivableLink } from '@/modules/chat/models/chatGroupInteraction'

export const affectsArchive = (message: { content: string; attachment?: ChatMessageAttachment }): boolean =>
  Boolean(message.attachment) || hasArchivableLink(message.content)

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export const getFileBadge = (fileName: string): string => {
  const dotIdx = fileName.lastIndexOf('.')
  const ext = dotIdx >= 0 ? fileName.slice(dotIdx + 1).toUpperCase() : 'FILE'
  return ext.slice(0, 4) || 'FILE'
}
