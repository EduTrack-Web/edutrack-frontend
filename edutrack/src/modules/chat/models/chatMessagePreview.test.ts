import { describe, expect, it } from 'vitest'

import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { translate, type TranslationKey } from '@/modules/i18n/services/translator'

const t = (key: TranslationKey) => translate('VI', key)

describe('formatChatPreview', () => {
  it('thay đường dẫn chia sẻ bằng nhãn sự kiện và ghi chú', () => {
    expect(formatChatPreview('Họp nhóm\n/calendar/shared/abc123', undefined, t)).toBe('📅 Sự kiện: Họp nhóm')
    expect(formatChatPreview('Đề cương\n/notes/674012345678901234567890', undefined, t)).toBe('📝 Ghi chú: Đề cương')
  })

  it('hiện loại tệp đính kèm, bình chọn và liên kết', () => {
    expect(formatChatPreview('', { kind: 'image', originalName: 'a.png' }, t)).toBe('🖼️ Hình ảnh')
    expect(formatChatPreview('', { kind: 'file', originalName: 'bai.pdf' }, t)).toBe('📎 Tệp: bai.pdf')
    expect(formatChatPreview('[Bình chọn] Ăn gì?', undefined, t)).toBe('📊 Bình chọn: Ăn gì?')
    expect(formatChatPreview('https://edutrack.app', undefined, t)).toBe('🔗 https://edutrack.app')
    expect(formatChatPreview('Chào bạn', undefined, t)).toBe('Chào bạn')
  })

  it('hiện tên nhóm cho lời mời vào nhóm theo ngôn ngữ đang dùng', () => {
    const content = 'Mời bạn tham gia nhóm “Đồ án”.'
    expect(formatChatPreview(content, undefined, (key, params) => translate('VI', key, params), 'Đồ án')).toBe('👥 Mời vào nhóm: Đồ án')
    expect(formatChatPreview(content, undefined, (key, params) => translate('EN', key, params), 'Đồ án')).toBe('👥 Group invitation: Đồ án')
  })
})
