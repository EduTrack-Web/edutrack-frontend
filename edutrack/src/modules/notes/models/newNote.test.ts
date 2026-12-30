import { describe, expect, it } from 'vitest'

import { createEmptyDraft, isBlankDraft, newNotePath, newNoteTargetFrom } from '@/modules/notes/models/newNote'

const withContent = (...content: Array<{ type: string; text?: string; content?: Array<{ type: string; text?: string }> }>) => ({
  ...createEmptyDraft(),
  content: { type: 'doc', content },
})

describe('ghi chú mới', () => {
  it('coi là trống khi không có tiêu đề, chữ hay ảnh, dù đã đổi màu nền', () => {
    expect(isBlankDraft({ ...createEmptyDraft(), background: 'blue' })).toBe(true)
    expect(isBlankDraft({ ...createEmptyDraft(), title: '   ' })).toBe(true)
    expect(isBlankDraft({ ...createEmptyDraft(), title: 'Ghi chú không tiêu đề' })).toBe(true)
    expect(isBlankDraft(withContent({ type: 'paragraph', content: [{ type: 'text', text: ' \u00a0' }] }))).toBe(true)
    expect(isBlankDraft({ ...createEmptyDraft(), title: 'Toán' })).toBe(false)
    expect(isBlankDraft(withContent({ type: 'paragraph', content: [{ type: 'text', text: 'a' }] }))).toBe(false)
    expect(isBlankDraft(withContent({ type: 'image' }))).toBe(false)
  })

  it('giữ danh mục, sự kiện và mức quyền trên đường dẫn, bỏ mức quyền lạ', () => {
    expect(newNotePath()).toBe('/notes/new')
    expect(newNotePath({ folderId: 'f1' })).toBe('/notes/new?folder=f1')
    const path = newNotePath({ eventId: 'e1', eventPermission: 'edit' })
    expect(newNoteTargetFrom(new URLSearchParams(path.split('?')[1]), 'e1')).toEqual({ folderId: null, eventId: 'e1', eventPermission: 'edit' })
    expect(newNoteTargetFrom(new URLSearchParams('permission=owner'), null)).toEqual({ folderId: null, eventId: null })
  })
})
