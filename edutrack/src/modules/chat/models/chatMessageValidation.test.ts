import { describe, expect, it } from 'vitest'

import {
  canSubmitChatMessage,
  countChatMessageCharacters,
  isWithinChatRecallWindow,
  splitChatMessageIntoChunks,
  validateChatMessageContent,
  validateChatMessageDraft,
} from '@/modules/chat/models/chatMessageValidation'

describe('chat message validation', () => {
  it('disables empty submission instead of surfacing an empty-draft error banner', () => {
    expect(canSubmitChatMessage('  \n  ')).toBe(false)
    expect(validateChatMessageDraft('  \n  ')).toBeNull()
    expect(canSubmitChatMessage('Xin chào')).toBe(true)
    expect(validateChatMessageContent('  \n  ')).toBe('Vui lòng nhập nội dung tin nhắn.')
  })

  it('counts emoji as one character and accepts exactly 5000 characters', () => {
    const content = '😀'.repeat(5_000)
    expect(countChatMessageCharacters(content)).toBe(5_000)
    expect(validateChatMessageDraft(content)).toBeNull()
    expect(validateChatMessageContent(content)).toBeNull()
  })

  it('rejects single-message content longer than 5000 Unicode characters', () => {
    expect(validateChatMessageDraft('đ'.repeat(5_001))).toContain('5.000')
    expect(validateChatMessageContent('đ'.repeat(5_001))).toContain('5.000')
  })

  it('splits messages exceeding 5000 characters into sequential chunks at natural breaks', () => {
    const firstPart = `${'a'.repeat(4_900)}\n`
    const secondPart = 'b'.repeat(2_000)
    const chunks = splitChatMessageIntoChunks(`${firstPart}${secondPart}`)
    expect(chunks.length).toBe(2)
    expect(chunks[0]).toBe('a'.repeat(4_900))
    expect(chunks[1]).toBe('b'.repeat(2_000))
  })

  it('checks whether a message is still within the 12-hour recall window', () => {
    const sentAt = new Date('2026-12-04T00:00:00.000Z')
    expect(isWithinChatRecallWindow(sentAt.toISOString(), sentAt.getTime() + 12 * 60 * 60 * 1_000)).toBe(true)
    expect(isWithinChatRecallWindow(sentAt.toISOString(), sentAt.getTime() + 12 * 60 * 60 * 1_000 + 1)).toBe(false)
  })
})
