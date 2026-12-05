import { describe, expect, it } from 'vitest'

import { groupChatContacts } from '@/modules/chat/models/chatContacts'
import type { ChatUserSummary } from '@/modules/chat/models/chat.types'

const user = (id: string, fullName: string): ChatUserSummary => ({
  id,
  fullName,
  username: id,
})

describe('groupChatContacts', () => {
  it('sắp xếp danh bạ theo bảng chữ cái tiếng Việt (giữ Đ, Ă, Â, Ê, Ô, Ơ, Ư)', () => {
    const sections = groupChatContacts([
      user('tran', 'Trần Văn Minh'),
      user('dang', 'Đặng Thị Ngọc'),
      user('le', 'Lê Thị Mai'),
      user('an', 'Ánh Tuyết'),
      user('anh', 'Ân Tình'),
      user('au', 'Ấu Thơ'),
      user('an2', 'Ăn Vặt'),
      user('dung', 'Dũng Sĩ'),
    ])

    expect(sections.map((section) => section.initial)).toEqual(['A', 'Ă', 'Â', 'D', 'Đ', 'L', 'T'])
    expect(sections.find((section) => section.initial === 'Đ')?.users.map((item) => item.id)).toEqual(['dang'])
    expect(sections.find((section) => section.initial === 'Â')?.users.map((item) => item.id)).toEqual(['anh', 'au'])
  })

  it('đưa tên không bắt đầu bằng chữ cái vào nhóm khác', () => {
    expect(groupChatContacts([user('number', '123 User')])[0]?.initial).toBe('#')
  })
})
