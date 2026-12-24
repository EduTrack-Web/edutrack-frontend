import { afterEach, describe, expect, it, vi } from 'vitest'

import { clearChatDraft, loadChatDraft, saveChatDraft } from '@/modules/chat/services/chatDraftStorage'

describe('chatDraftStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('saves, loads, and clears group and direct chat drafts cleanly', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    })

    expect(loadChatDraft('group', '')).toBeNull()
    expect(loadChatDraft('group', 'g-1')).toBeNull()

    saveChatDraft('group', 'g-1', {
      content: 'Tin nháp',
      replyTo: { id: 'm-1', senderName: 'An', contentPreview: 'Chào' },
    })
    expect(loadChatDraft('group', 'g-1')).toEqual({
      content: 'Tin nháp',
      replyTo: { id: 'm-1', senderName: 'An', contentPreview: 'Chào' },
    })

    // Empty draft removes key; corrupted JSON returns null.
    saveChatDraft('group', 'g-1', { content: '' })
    expect(loadChatDraft('group', 'g-1')).toBeNull()

    store.set('edutrack.chat.draft.direct.d-1', '{corrupted')
    expect(loadChatDraft('direct', 'd-1')).toBeNull()

    saveChatDraft('direct', 'd-1', { content: 'abc' })
    clearChatDraft('direct', 'd-1')
    expect(loadChatDraft('direct', 'd-1')).toBeNull()
  })
})
