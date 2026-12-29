import { describe, expect, it } from 'vitest'

import {
  applyTypingEvent,
  formatTypingText,
  TYPING_EXPIRE_MS,
  TYPING_HEARTBEAT_MS,
  TYPING_IDLE_MS,
  type TypingUser,
} from '@/modules/chat/models/chatTyping'
import { translate } from '@/modules/i18n/services/translator'

const a = { userId: 'a', fullName: 'An' }
const b = { userId: 'b', fullName: 'Bình' }
const c = { userId: 'c', fullName: 'Chi' }
const d = { userId: 'd', fullName: 'Dũng' }
const vi: Parameters<typeof formatTypingText>[1] = (key, params) => translate('VI', key, params)
const en: Parameters<typeof formatTypingText>[1] = (key, params) => translate('EN', key, params)

describe('chỉ báo đang nhập', () => {
  it('giữ đủ những người đang nhập và chỉ bỏ đúng người đã dừng', () => {
    let users: TypingUser[] = []
    for (const user of [a, b, c]) users = applyTypingEvent(users, { ...user, isTyping: true })
    expect(users.map((user) => user.userId)).toEqual(['a', 'b', 'c'])
    users = applyTypingEvent(users, { ...b, isTyping: false })
    expect(users.map((user) => user.userId)).toEqual(['a', 'c'])
  })

  it('tín hiệu lặp lại không nhân đôi người nhập và cập nhật tên mới', () => {
    const users = applyTypingEvent([a, b], { ...a, isTyping: true })
    expect(users).toEqual([a, b])
    expect(applyTypingEvent(users, { userId: 'a', fullName: 'An Mới', isTyping: true })[0]?.fullName).toBe('An Mới')
  })

  it('nêu tên theo số người đang nhập ở cả hai ngôn ngữ', () => {
    expect(formatTypingText([], vi)).toBe('')
    expect(formatTypingText([a], vi)).toBe('An đang nhập…')
    expect(formatTypingText([a, b], vi)).toBe('An và Bình đang nhập…')
    expect(formatTypingText([a, b, c], vi)).toBe('An, Bình và 1 người khác đang nhập…')
    expect(formatTypingText([a, b, c, d], en)).toBe('An, Bình and 2 others are typing…')
    expect(formatTypingText([a, b, c], en)).toBe('An, Bình and 1 other are typing…')
  })

  it('người gõ chậm vẫn báo lại trước khi máy nhận xóa tên', () => {
    expect(TYPING_HEARTBEAT_MS + TYPING_IDLE_MS).toBeLessThan(TYPING_EXPIRE_MS)
  })
})
