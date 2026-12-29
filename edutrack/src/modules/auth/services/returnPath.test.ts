import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  blockedLoginPath,
  clearReturnPath,
  loginPath,
  markSignedIn,
  markSignedOut,
  pendingReturnPath,
  rememberReturnPath,
  requestedReturnPath,
  safeReturnPath,
} from '@/modules/auth/services/returnPath'

describe('returnPath', () => {
  beforeEach(() => {
    const items = new Map<string, string>()
    vi.stubGlobal('window', {
      location: { origin: 'https://edutrack.test' },
      sessionStorage: {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => items.set(key, value),
        removeItem: (key: string) => items.delete(key),
      },
    })
    markSignedIn()
    clearReturnPath()
    return () => vi.unstubAllGlobals()
  })

  it('giữ nguyên đường dẫn trong web kèm tham số', () => {
    rememberReturnPath('/chat/groups/1?message=2#cuoi')
    expect(pendingReturnPath()).toBe('/chat/groups/1?message=2#cuoi')
  })

  it('ghi trang cần quay lại vào địa chỉ đăng nhập và đọc lại nguyên vẹn', () => {
    const address = loginPath('/chat/groups/1?message=2#cuoi')
    expect(address).toBe('/login?returnUrl=%2Fchat%2Fgroups%2F1%3Fmessage%3D2%23cuoi')
    expect(requestedReturnPath(address.slice('/login'.length))).toBe('/chat/groups/1?message=2#cuoi')
    expect(loginPath('/dashboard')).toBe('/login')
    expect(requestedReturnPath('?returnUrl=https%3A%2F%2Fevil.example')).toBeNull()
  })

  it.each(['https://evil.example/a', '//evil.example/a', '/.//evil.example/a', '/\t/evil.example/a', '/\\evil.example/a', 'javascript:alert(1)', '', null])(
    'từ chối đường dẫn ngoài web: %s',
    (path) => expect(safeReturnPath(path)).toBeNull(),
  )

  it.each(['/', '/login?oauthError=1', '/register', '/onboarding', '/dashboard'])(
    'bỏ qua trang không cần quay lại: %s',
    (path) => expect(safeReturnPath(path)).toBeNull(),
  )

  it('tự đăng xuất thì không quay lại trang cũ, đăng nhập lại thì nhớ bình thường', () => {
    rememberReturnPath('/notes')
    markSignedOut()
    expect(pendingReturnPath()).toBeNull()
    expect(blockedLoginPath('/account')).toBe('/login')
    markSignedIn()
    expect(blockedLoginPath('/account')).toBe('/login?returnUrl=%2Faccount')
  })
})
