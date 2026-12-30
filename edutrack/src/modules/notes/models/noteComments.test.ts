import { describe, expect, it } from 'vitest'

import { describeRange, locateQuote, toQuote, type NoteTextIndex } from '@/modules/notes/models/noteCommentAnchor'
import { layoutCommentCards } from '@/modules/notes/models/noteCommentLayout'

const indexOf = (value: string): NoteTextIndex => {
  const positions = [...value.split('')].flatMap((char, position) => (/\s/.test(char) ? [] : [position]))
  return { text: value.replace(/\s+/g, ''), positions }
}
const textAt = (value: string, range: { from: number; to: number } | null) => range && value.slice(range.from, range.to)

describe('noteCommentAnchor', () => {
  const doc = 'Bài một có đáp án. Bài hai có đáp án. Bài ba không có.'
  const second = doc.indexOf('đáp án', 20)
  const anchor = describeRange(indexOf(doc), { from: second, to: second + 6 })!

  it('tìm đúng đoạn khi trong ghi chú có nhiều chỗ giống nhau', () => {
    expect(locateQuote(indexOf(doc), 'đáp án', anchor)?.from).toBe(second)
    expect(locateQuote(indexOf(doc), 'đáp án')?.from).toBe(doc.indexOf('đáp án'))
    const edited = `Phần mở đầu mới. ${doc}`
    expect(locateQuote(indexOf(edited), 'đáp án', anchor)?.from).toBe(second + 17)
  })

  it('đoạn bị sửa vẫn tìm được nhờ phần chữ trước và sau, bị xóa hẳn thì không', () => {
    const edited = doc.replace('hai có đáp án', 'hai có lời giải')
    expect(textAt(edited, locateQuote(indexOf(edited), 'đáp án hai', anchor))).toBe('lời giải')
    expect(locateQuote(indexOf('Nội dung khác hẳn'), 'đáp án', anchor)).toBeNull()
    expect(locateQuote(indexOf(doc), '   ', anchor)).toBeNull()
  })

  it('không phụ thuộc khoảng trắng và không cắt đôi biểu tượng', () => {
    expect(textAt('a\n b  c d', locateQuote(indexOf('a\n b  c d'), 'b c'))).toBe('b  c')
    expect(toQuote('  ab 📘', 4)).toBe('ab')
    expect(describeRange(indexOf('abc'), { from: 3, to: 3 })).toBeNull()
  })
})

describe('layoutCommentCards', () => {
  const cards = [
    { id: 'a', wanted: 10, height: 50 },
    { id: 'b', wanted: 20, height: 50 },
    { id: 'c', wanted: 30, height: 50 },
    { id: 'd', wanted: 400, height: 50 },
  ]

  it('xếp thẻ ngang đoạn chữ và không chồng lên nhau', () => {
    expect(layoutCommentCards(cards, null)).toEqual({ a: 10, b: 68, c: 126, d: 400 })
  })

  it('thẻ đang chọn nằm ngang đoạn chữ nhất có thể, các thẻ khác tránh chỗ', () => {
    const far = cards.map((card) => ({ ...card, wanted: card.wanted + 200 }))
    expect(layoutCommentCards(far, 'c')).toEqual({ a: 114, b: 172, c: 230, d: 600 })
    expect(layoutCommentCards(cards, 'c')).toEqual({ a: 0, b: 58, c: 116, d: 400 })
    expect(layoutCommentCards([], 'x')).toEqual({})
  })
})
