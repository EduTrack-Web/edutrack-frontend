export interface StoredReplyPreview {
  id: string
  senderName: string
  contentPreview: string
}

export interface StoredChatDraft {
  content: string
  replyTo?: StoredReplyPreview
}

const storageKey = (kind: 'group' | 'direct', conversationId: string): string =>
  `edutrack.chat.draft.${kind}.${conversationId}`

export const loadChatDraft = (kind: 'group' | 'direct', conversationId: string): StoredChatDraft | null => {
  if (!conversationId || typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(storageKey(kind, conversationId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<StoredChatDraft> | null
    if (!parsed || typeof parsed.content !== 'string') return null
    return {
      content: parsed.content,
      ...(parsed.replyTo && typeof parsed.replyTo.id === 'string' ? { replyTo: parsed.replyTo } : {}),
    }
  } catch {
    return null
  }
}

export const saveChatDraft = (
  kind: 'group' | 'direct',
  conversationId: string,
  draft: StoredChatDraft,
): void => {
  if (!conversationId || typeof window === 'undefined') return
  try {
    if (!draft.content && !draft.replyTo) {
      window.localStorage.removeItem(storageKey(kind, conversationId))
      return
    }
    window.localStorage.setItem(storageKey(kind, conversationId), JSON.stringify(draft))
  } catch {
    // Ignore storage quota or private-browsing failures.
  }
}

export const clearChatDraft = (kind: 'group' | 'direct', conversationId: string): void => {
  if (!conversationId || typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(storageKey(kind, conversationId))
  } catch {
    // Ignore storage failures.
  }
}
