import { describe, expect, it } from 'vitest'

import { resolveChatMessageBody } from '@/modules/chat/models/chatMessageBody'
import type { SharedEventConflictHint } from '@/modules/chat/models/chatSharedEventConflict'

const note = '/notes/0123456789abcdef01234567'
const event = '/calendar/shared/token-1'
const hint = (eventTitle: string) => ({ 'token-1': { status: 'free', eventTitle } as SharedEventConflictHint })

describe('tách chữ và thẻ trong tin nhắn', () => {
  it('tin chia sẻ: tiêu đề nằm trong thẻ, không lặp thành bong bóng chữ', () => {
    expect(resolveChatMessageBody({ content: `Đề cương\n${note}` })).toMatchObject({ text: '', cardTitle: 'Đề cương', notePath: note })
    expect(resolveChatMessageBody({ content: `Họp nhóm\n${event}` })).toMatchObject({ text: '', cardTitle: 'Họp nhóm', eventPath: event })
    expect(resolveChatMessageBody({ content: `Họp nhóm\n${event}` }, hint('Họp nhóm')).text).toBe('')
  })

  it('lời nhắn tự gõ kèm đường dẫn vẫn giữ nguyên chữ', () => {
    expect(resolveChatMessageBody({ content: `Nhớ tham gia nhé\n${event}` }, hint('Họp nhóm'))).toMatchObject({ text: 'Nhớ tham gia nhé', cardTitle: 'Họp nhóm' })
    expect(resolveChatMessageBody({ content: `Xem ${note} trước` }).text).toBe('Xem  trước')
    expect(resolveChatMessageBody({ content: 'Chào bạn' })).toMatchObject({ text: 'Chào bạn' })
  })

  it('bình chọn và thẻ mời không lặp lại câu chữ', () => {
    expect(resolveChatMessageBody({ content: 'Ăn gì?', poll: { question: 'Ăn gì?' } }).text).toBe('')
    expect(resolveChatMessageBody({ content: 'Mời bạn', groupInvitation: {} }).text).toBe('')
  })
})
