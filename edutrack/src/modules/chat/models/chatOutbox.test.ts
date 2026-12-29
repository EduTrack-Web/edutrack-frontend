import { describe, expect, it } from 'vitest'

import { buildOutgoingBatches, chatMessageKey, pendingOutgoing, toOutgoingMessageView } from '@/modules/chat/models/chatOutbox'

const at = '2026-12-28T10:00:00.000Z'
const me = { id: 'me', fullName: 'Tôi', username: 'toi' }
const image = (name: string) => new File(['x'], name, { type: 'image/png' })
const ids = () => { let next = 0; return () => `id-${next += 1}` }

describe('hàng chờ gửi tin', () => {
  it('chữ và nhiều tệp đi chung một lô, mỗi tệp một tin, mã khớp cách máy chủ đánh số', () => {
    const [batch, ...others] = buildOutgoingBatches(
      { chunks: ['Xem ảnh'], files: [image('a.png'), image('b.png'), image('c.png')], replyTo: { id: 'r', senderName: 'An', contentPreview: 'hi' } },
      ids(), at,
    )
    expect(others).toEqual([])
    expect(batch!.map((item) => [item.clientMessageId, item.content, item.file?.name, item.replyTo?.id])).toEqual([
      ['id-1', 'Xem ảnh', 'a.png', 'r'], ['id-1_1', '', 'b.png', undefined], ['id-1_2', '', 'c.png', undefined],
    ])
  })

  it('tin dài tách nhiều lô: trả lời ở tin đầu, tệp ở tin cuối; chỉ có tệp vẫn gửi được', () => {
    const batches = buildOutgoingBatches({ chunks: ['một', 'hai'], files: [image('a.png')], replyTo: { id: 'r', senderName: 'An', contentPreview: '' } }, ids(), at)
    expect(batches.map(([item]) => [item!.content, item!.file?.name, item!.replyTo?.id])).toEqual([['một', undefined, 'r'], ['hai', 'a.png', undefined]])
    expect(buildOutgoingBatches({ chunks: [], files: [image('a.png')] }, ids(), at)).toHaveLength(1)
    expect(buildOutgoingBatches({ chunks: [], files: [] }, ids(), at)).toEqual([])
  })

  it('ẩn tin chờ khi tin thật của chính mình đã tới, giữ nguyên khóa hiển thị', () => {
    const [batch] = buildOutgoingBatches({ chunks: ['chào'], files: [] }, ids(), at)
    const real = { clientMessageId: 'id-1', sender: me }
    expect(pendingOutgoing(batch!, [], 'me')).toHaveLength(1)
    expect(pendingOutgoing(batch!, [{ ...real, sender: { id: 'khac' } }], 'me')).toHaveLength(1)
    expect(pendingOutgoing(batch!, [real], 'me')).toEqual([])
    expect(chatMessageKey(toOutgoingMessageView(batch![0]!, me))).toBe(chatMessageKey(real))
  })
})
