import type { ChatMessageAttachment, ChatMessageReplyPreview, ChatUserSummary } from '@/modules/chat/models/chat.types'

export interface OutgoingReply {
  id: string
  senderName: string
  contentPreview: string
}

export interface OutgoingChatMessage {
  clientMessageId: string
  content: string
  file?: File
  replyTo?: OutgoingReply
  mentions?: ChatUserSummary[]
  createdAt: string
  status: 'sending' | 'failed'
  errorMessage?: string
}

export type OutgoingState = Pick<OutgoingChatMessage, 'status' | 'errorMessage'>
export type WithOutgoing<T> = T & { outgoing?: OutgoingState }

interface OutgoingDraft {
  chunks: readonly string[]
  files: readonly File[]
  replyTo?: OutgoingReply | null
  mentionsFor?: (chunk: string) => ChatUserSummary[]
}

export const buildOutgoingBatches = (
  { chunks, files, replyTo, mentionsFor }: OutgoingDraft,
  createId: () => string,
  createdAt: string,
): OutgoingChatMessage[][] => {
  const texts = chunks.length > 0 ? chunks : (files.length > 0 ? [''] : [])
  return texts.map((content, index) => {
    const id = createId()
    const batchFiles = index === texts.length - 1 ? files : []
    const mentions = mentionsFor?.(content) ?? []
    const first: OutgoingChatMessage = {
      clientMessageId: id,
      content,
      createdAt,
      status: 'sending',
      ...(batchFiles[0] ? { file: batchFiles[0] } : {}),
      ...(index === 0 && replyTo ? { replyTo } : {}),
      ...(mentions.length > 0 ? { mentions } : {}),
    }
    const rest = batchFiles.slice(1).map((file, fileIndex): OutgoingChatMessage => ({
      clientMessageId: `${id}_${fileIndex + 1}`,
      content: '',
      file,
      createdAt,
      status: 'sending',
    }))
    return [first, ...rest]
  })
}

export const pendingOutgoing = (
  outgoing: readonly OutgoingChatMessage[],
  messages: readonly { clientMessageId: string; sender: { id: string } }[],
  currentUserId: string,
): readonly OutgoingChatMessage[] => {
  if (outgoing.length === 0) return outgoing
  const delivered = new Set(
    messages.filter((message) => message.sender.id === currentUserId).map((message) => message.clientMessageId),
  )
  return outgoing.filter((item) => !delivered.has(item.clientMessageId))
}

const toLocalAttachment = (file: File): ChatMessageAttachment => ({
  id: '',
  originalName: file.name,
  mimeType: file.type,
  sizeBytes: file.size,
  kind: file.type.startsWith('image/') ? 'image' : 'file',
})

const toReplyPreview = (reply: OutgoingReply): ChatMessageReplyPreview => ({
  id: reply.id,
  sender: { id: '', fullName: reply.senderName, username: '' },
  contentPreview: reply.contentPreview,
  isUnavailable: false,
})

export const toOutgoingMessageView = (item: OutgoingChatMessage, sender: ChatUserSummary) => ({
  id: `outgoing-${item.clientMessageId}`,
  clientMessageId: item.clientMessageId,
  content: item.content,
  createdAt: item.createdAt,
  sender,
  outgoing: { status: item.status, ...(item.errorMessage ? { errorMessage: item.errorMessage } : {}) },
  ...(item.file ? { attachment: toLocalAttachment(item.file) } : {}),
  ...(item.replyTo ? { replyTo: toReplyPreview(item.replyTo) } : {}),
  ...(item.mentions ? { mentions: item.mentions } : {}),
})

export const chatMessageKey = (message: { sender: { id: string }; clientMessageId: string }): string =>
  `${message.sender.id}:${message.clientMessageId}`
