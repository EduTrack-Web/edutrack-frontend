import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createEmptyDraft } from '@/modules/notes/models/newNote'
import { createNoteFromDraft } from '@/modules/notes/services/createNoteFromDraft'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'

vi.mock('@/modules/notes/services/notesApi', () => ({
  notesApi: { createNote: vi.fn(), createLinkedNote: vi.fn(), updateNote: vi.fn() },
}))

const api = vi.mocked(notesApi)
const draft = { ...createEmptyDraft(), title: 'Toán' }
const reply = (note: object) => ({ success: true, data: { note: { id: 'n1', ...note } } }) as never

describe('createNoteFromDraft', () => {
  beforeEach(() => { vi.resetAllMocks() })

  it('chỉ gửi một yêu cầu khi máy chủ đã lưu nội dung', async () => {
    api.createNote.mockResolvedValue(reply(draft))
    expect((await createNoteFromDraft(draft, { folderId: 'f1' })).lostTarget).toBeUndefined()
    expect(api.createNote).toHaveBeenCalledWith(draft, 'f1')
    expect(api.updateNote).not.toHaveBeenCalled()
  })

  it('máy chủ bản cũ trả ghi chú trống thì lưu tiếp nội dung vào đúng ghi chú đó', async () => {
    api.createNote.mockResolvedValue(reply({ ...createEmptyDraft(), title: 'Ghi chú không tiêu đề' }))
    api.updateNote.mockResolvedValue(reply(draft))
    expect((await createNoteFromDraft(draft)).note.title).toBe('Toán')
    expect(api.updateNote).toHaveBeenCalledWith('n1', draft)
  })

  it('sự kiện hoặc danh mục không còn thì vẫn lưu ghi chú và báo lại', async () => {
    api.createLinkedNote.mockRejectedValue(new ApiError(404, 'X', 'x'))
    api.createNote.mockResolvedValue(reply(draft))
    expect((await createNoteFromDraft(draft, { eventId: 'e1' })).lostTarget).toBe('event')
    api.createNote.mockRejectedValueOnce(new ApiError(404, 'X', 'x')).mockResolvedValue(reply(draft))
    expect((await createNoteFromDraft(draft, { folderId: 'f1' })).lostTarget).toBe('folder')
  })

  it('lỗi mạng hoặc lỗi máy chủ không tạo ghi chú thứ hai', async () => {
    api.createNote.mockRejectedValue(new ApiError(500, 'X', 'x'))
    await expect(createNoteFromDraft(draft, { folderId: 'f1' })).rejects.toThrow()
    expect(api.createNote).toHaveBeenCalledTimes(1)
  })
})
