import { describe, expect, it } from 'vitest'

import { compactNoteContent, formatFileSize, isSafeLink, toLinkAddress, usesExtendedContent } from '@/modules/notes/models/noteContentFormat'

describe('noteContentFormat', () => {
  it('chỉ nhận liên kết http, https và mailto', () => {
    expect(toLinkAddress(' example.com/a?b=1 ')).toBe('https://example.com/a?b=1')
    expect(toLinkAddress('http://example.com')).toBe('http://example.com/')
    expect(toLinkAddress('an@example.com')).toBe('mailto:an@example.com')
    expect(toLinkAddress('mailto:an@example.com')).toBe('mailto:an@example.com')
    expect(toLinkAddress('localhost:5173/a')).toBe('https://localhost:5173/a')
    for (const value of ['', 'abc', 'a b.com', 'javascript:alert(1)', 'data:text/html,x', 'file:///c:/a', `https://a.vn/${'x'.repeat(2_100)}`]) {
      expect(toLinkAddress(value), value.slice(0, 40)).toBeNull()
    }
    expect(isSafeLink('/notes/1')).toBe(false)
    expect(isSafeLink(undefined)).toBe(false)
  })

  it('bỏ thuộc tính mặc định và nhận ra nội dung bản cũ không đọc được', () => {
    const plain = {
      type: 'doc',
      content: [
        { type: 'paragraph', attrs: { textAlign: null, indent: 0 }, content: [{ type: 'text', text: 'a' }] },
        { type: 'heading', attrs: { level: 1, textAlign: null, indent: 0 } },
        { type: 'image', attrs: { src: 'x', alt: null, align: null } },
      ],
    }
    expect(compactNoteContent(plain)).toEqual({
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'a' }] },
        { type: 'heading', attrs: { level: 1 } },
        { type: 'image', attrs: { src: 'x', alt: null } },
      ],
    })
    expect(usesExtendedContent(plain)).toBe(false)
    expect(usesExtendedContent({ type: 'doc', content: [{ type: 'paragraph', attrs: { indent: 1 } }] })).toBe(true)
    expect(usesExtendedContent({ type: 'doc', content: [{ type: 'table' }] })).toBe(true)
    expect(usesExtendedContent({ type: 'doc', content: [{ type: 'text', text: 'x', marks: [{ type: 'link' }] }] })).toBe(true)
  })

  it('hiện dung lượng tệp dễ đọc', () => {
    expect(formatFileSize(200, 'vi-VN')).toBe('1 KB')
    expect(formatFileSize(2.55 * 1024 * 1024, 'vi-VN')).toBe('2,6 MB')
  })
})
