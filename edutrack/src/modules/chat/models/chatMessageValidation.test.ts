import { describe, expect, it } from 'vitest'

import {
  CHAT_ATTACHMENT_MAX_BYTES,
  CHAT_ATTACHMENT_MAX_COUNT,
  CHAT_ATTACHMENT_MAX_TOTAL_BYTES,
  canSubmitChatMessage,
  countChatMessageCharacters,
  isWithinChatRecallWindow,
  splitChatMessageIntoChunks,
  validateChatAttachment,
  validateChatAttachmentsBatch,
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

  it('validates single attachment extension, MIME type, and 25MB limit', () => {
    const makeFakeFile = (name: string, type: string, size: number) =>
      ({ name, type, size } as unknown as File)

    expect(validateChatAttachment(makeFakeFile('pic.png', 'image/png', 1024))).toBeNull()
    expect(
      validateChatAttachment(makeFakeFile('slide.pptx', 'application/octet-stream', 2048)),
    ).toBeNull()
    expect(
      validateChatAttachment(makeFakeFile('notes.pdf', 'application/pdf', CHAT_ATTACHMENT_MAX_BYTES)),
    ).toBeNull()

    expect(validateChatAttachment(makeFakeFile('empty.png', 'image/png', 0))).not.toBeNull()
    expect(
      validateChatAttachment(
        makeFakeFile('big.pdf', 'application/pdf', CHAT_ATTACHMENT_MAX_BYTES + 1),
      ),
    ).not.toBeNull()
    expect(validateChatAttachment(makeFakeFile('spoof.png', 'text/plain', 1024))).not.toBeNull()
    expect(validateChatAttachment(makeFakeFile('script.exe', 'application/octet-stream', 1024))).not.toBeNull()
  })

  it('enforces max 10 files and max 50MB total size per attachment batch', () => {
    const makeFakeFile = (name: string, type: string, size: number) =>
      ({ name, type, size } as unknown as File)

    const tenFiles = Array.from({ length: CHAT_ATTACHMENT_MAX_COUNT }, (_, idx) =>
      makeFakeFile(`img-${idx}.jpg`, 'image/jpeg', 1024),
    )
    expect(validateChatAttachmentsBatch(tenFiles)).toBeNull()

    const elevenFiles = [
      ...tenFiles,
      makeFakeFile('extra.jpg', 'image/jpeg', 1024),
    ]
    expect(validateChatAttachmentsBatch(elevenFiles)).toContain('10')

    const two25MbFiles = [
      makeFakeFile('a.pdf', 'application/pdf', CHAT_ATTACHMENT_MAX_BYTES),
      makeFakeFile('b.pdf', 'application/pdf', CHAT_ATTACHMENT_MAX_BYTES),
    ]
    expect(validateChatAttachmentsBatch(two25MbFiles)).toBeNull()

    const over50MbFiles = [
      ...two25MbFiles,
      makeFakeFile('c.png', 'image/png', 1),
    ]
    expect(validateChatAttachmentsBatch(over50MbFiles)).toContain('50MB')
    expect(CHAT_ATTACHMENT_MAX_TOTAL_BYTES).toBe(50 * 1024 * 1024)
  })
})
