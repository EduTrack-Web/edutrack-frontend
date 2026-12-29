import { describe, expect, it } from 'vitest'

import { filesFromClipboard } from '@/modules/chat/models/chatClipboard'

const clipboard = (files: File[], data: Record<string, string> = {}) => ({ files, getData: (type: string) => data[type] ?? '' })
const now = new Date(2026, 11, 28, 9, 5, 7)

describe('dán ảnh và tệp vào ô soạn tin', () => {
  it('ảnh chụp màn hình được đặt tên theo thời điểm dán', () => {
    const [file] = filesFromClipboard(clipboard([new File(['x'], 'image.png', { type: 'image/png' })]), now)
    expect([file?.name, file?.type]).toEqual(['image-20261228-090507.png', 'image/png'])
  })

  it('ảnh sao chép từ trang web và tệp từ thư mục vẫn dán được, giữ tên gốc', () => {
    const web = clipboard([new File(['x'], 'image.png', { type: 'image/png' })], { 'text/html': '<img src="a">' })
    expect(filesFromClipboard(web, now)).toHaveLength(1)
    const pdf = new File(['x'], 'bai-tap.pdf', { type: 'application/pdf' })
    expect(filesFromClipboard(clipboard([pdf], { 'text/plain': 'bai-tap.pdf' }), now)).toEqual([pdf])
  })

  it('dán chữ thường hoặc chữ từ Word, Excel thì không biến thành ảnh', () => {
    expect(filesFromClipboard(null)).toEqual([])
    expect(filesFromClipboard(clipboard([], { 'text/plain': 'chào' }))).toEqual([])
    const word = clipboard([new File(['x'], 'image.png', { type: 'image/png' })], { 'text/plain': 'chào', 'text/html': '<p>chào</p>' })
    expect(filesFromClipboard(word)).toEqual([])
  })
})
