import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { OutgoingChatMessage } from '@/modules/chat/models/chatOutbox'

const item = (id: string, extra: Partial<OutgoingChatMessage> = {}): OutgoingChatMessage =>
  ({ clientMessageId: id, content: id, createdAt: '2026-12-28T10:00:00.000Z', status: 'sending', ...extra })

describe('chatOutboxStore', () => {
  const stored = new Map<string, string>()
  const freshStore = async () => {
    vi.resetModules()
    return (await import('@/modules/chat/services/chatOutboxStore')).chatOutboxStore
  }

  beforeEach(() => {
    stored.clear()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => void stored.set(key, value),
        removeItem: (key: string) => void stored.delete(key),
      },
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('tải lại trang khi chưa gửi xong: chữ còn lại ở trạng thái chưa gửi được, tin chỉ có tệp thì bỏ', async () => {
    (await freshStore()).add('u.direct.c', [item('một'), item('hai', { content: '' })])
    const reloaded = await freshStore()
    expect(reloaded.get('u.direct.c').map((entry) => [entry.clientMessageId, entry.status])).toEqual([['một', 'failed']])
    expect(reloaded.get('khac.direct.c')).toEqual([])
    reloaded.remove('u.direct.c', new Set(['một']))
    expect(stored.size).toBe(0)
  })

  it('gửi lần lượt theo thứ tự bấm trong cùng cuộc trò chuyện', async () => {
    const store = await freshStore()
    const order: string[] = []
    const slow = store.enqueue('k', async () => { await new Promise((resolve) => setTimeout(resolve, 20)); order.push('một') })
    const fast = store.enqueue('k', async () => { order.push('hai') })
    await Promise.all([slow, fast])
    expect(order).toEqual(['một', 'hai'])
  })
})
