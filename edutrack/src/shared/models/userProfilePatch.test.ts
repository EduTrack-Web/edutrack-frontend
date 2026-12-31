import { describe, expect, it } from 'vitest'

import { applyUserProfile, type UserProfileUpdate } from '@/shared/models/userProfilePatch'

const update: UserProfileUpdate = { userId: 'u1', fullName: 'Tên mới', username: 'moi', avatarUrl: null }
const user = (id: string) => ({ id, fullName: 'Tên cũ', username: 'cu', avatarUrl: '/cu.png' })

describe('applyUserProfile', () => {
  it('đổi tên và ảnh ở mọi nơi lồng nhau, giữ nguyên người khác', () => {
    const state = [{ id: 'm1', content: 'Tên cũ', sender: user('u1'), replyTo: { id: 'm0', sender: user('u2') } }]
    const next = applyUserProfile(state, update)
    expect(next[0]?.sender).toEqual({ id: 'u1', fullName: 'Tên mới', username: 'moi', avatarUrl: undefined })
    expect(next[0]?.content).toBe('Tên cũ')
    expect(next[0]?.replyTo).toBe(state[0]?.replyTo)
  })

  it('không tạo trạng thái mới khi không có gì thay đổi', () => {
    const state = { members: [user('u2')], loaded: new Date(), tags: new Set(['u1']) }
    expect(applyUserProfile(state, update)).toBe(state)
    const patched = applyUserProfile([user('u1')], update)
    expect(applyUserProfile(patched, update)).toBe(patched)
    expect(applyUserProfile(null, update)).toBeNull()
  })

  it('người đang nhập và con trỏ chỉ đổi trường đang có', () => {
    expect(applyUserProfile([{ userId: 'u1', fullName: 'Tên cũ' }], update)).toEqual([{ userId: 'u1', fullName: 'Tên mới' }])
  })

  it('không nhầm nhóm trùng mã hoặc đối tượng không phải người dùng', () => {
    const group = { id: 'u1', name: 'Nhóm', avatarUrl: '/nhom.png' }
    expect(applyUserProfile(group, update)).toBe(group)
  })
})
