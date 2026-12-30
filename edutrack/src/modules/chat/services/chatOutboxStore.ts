import type { OutgoingChatMessage } from '@/modules/chat/models/chatOutbox'

const STORAGE_PREFIX = 'edutrack.chat.outbox.'
const LOCAL_PREVIEW_LIMIT = 40
const EMPTY: readonly OutgoingChatMessage[] = []

const itemsByKey = new Map<string, readonly OutgoingChatMessage[]>()
const queueByKey = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()
const localPreviews = new Map<string, string>()

const readStored = (key: string): readonly OutgoingChatMessage[] => {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_PREFIX + key) ?? '[]')
    if (!Array.isArray(parsed)) return EMPTY
    return (parsed as OutgoingChatMessage[])
      .filter((item) => typeof item?.clientMessageId === 'string' && typeof item.content === 'string' && item.content)
      .map((item) => ({ ...item, status: 'failed' as const }))
  } catch {
    return EMPTY
  }
}

// Tệp không lưu được qua lần tải lại trang, chỉ giữ phần chữ.
const writeStored = (key: string, items: readonly OutgoingChatMessage[]): void => {
  try {
    const texts = items
      .filter((item) => item.content)
      .map((item) => ({ ...item, file: undefined, errorMessage: undefined }))
    if (texts.length > 0) window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(texts))
    else window.localStorage.removeItem(STORAGE_PREFIX + key)
  } catch {
    // Ignore storage quota or private-browsing failures.
  }
}

const releasePreview = (clientMessageId: string): void => {
  const url = localPreviews.get(clientMessageId)
  if (!url) return
  URL.revokeObjectURL(url)
  localPreviews.delete(clientMessageId)
}

const rememberPreview = (item: OutgoingChatMessage): void => {
  if (!item.file?.type.startsWith('image/')) return
  localPreviews.set(item.clientMessageId, URL.createObjectURL(item.file))
  const oldest = localPreviews.keys().next().value
  if (localPreviews.size > LOCAL_PREVIEW_LIMIT && oldest) releasePreview(oldest)
}

export const chatOutboxStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  },

  get(key: string): readonly OutgoingChatMessage[] {
    if (!key) return EMPTY
    const known = itemsByKey.get(key)
    if (known) return known
    const stored = readStored(key)
    itemsByKey.set(key, stored)
    return stored
  },

  update(key: string, change: (items: readonly OutgoingChatMessage[]) => readonly OutgoingChatMessage[]): void {
    const next = change(chatOutboxStore.get(key))
    itemsByKey.set(key, next)
    writeStored(key, next)
    for (const listener of listeners) listener()
  },

  add(key: string, items: readonly OutgoingChatMessage[]): void {
    items.forEach(rememberPreview)
    chatOutboxStore.update(key, (current) => [...current, ...items])
  },

  remove(key: string, ids: ReadonlySet<string>): void {
    if (!chatOutboxStore.get(key).some((item) => ids.has(item.clientMessageId))) return
    chatOutboxStore.update(key, (current) => current.filter((item) => !ids.has(item.clientMessageId)))
  },

  clearFailed(key: string): void {
    const failed = chatOutboxStore.get(key).filter((item) => item.status === 'failed')
    for (const item of failed) releasePreview(item.clientMessageId)
    chatOutboxStore.remove(key, new Set(failed.map((item) => item.clientMessageId)))
  },

  // Mỗi cuộc trò chuyện gửi lần lượt để giữ đúng thứ tự tin.
  enqueue(key: string, task: () => Promise<void>): Promise<void> {
    const next = (queueByKey.get(key) ?? Promise.resolve()).then(task)
    queueByKey.set(key, next)
    return next
  },

  localPreview: (clientMessageId?: string): string | undefined =>
    clientMessageId ? localPreviews.get(clientMessageId) : undefined,

  releasePreview,
}
