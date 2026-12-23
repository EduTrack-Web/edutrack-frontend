import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  API_ORIGIN,
  ApiError,
  clearCsrfToken,
  formatAvatarUrl,
  request,
} from '@/shared/api/httpClient'

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

describe('httpClient API & security transport', () => {
  afterEach(() => {
    clearCsrfToken()
    vi.unstubAllGlobals()
  })

  it('resolves relative and absolute avatar URLs cleanly', () => {
    expect(formatAvatarUrl(undefined)).toBeUndefined()
    expect(formatAvatarUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png')
    expect(formatAvatarUrl('/uploads/avatars/a.png')).toBe(`${API_ORIGIN}/uploads/avatars/a.png`)
  })

  it('fetches CSRF token before mutating requests and recovers once from stale CSRF 403', async () => {
    let csrfCalls = 0
    const seenHeaders: string[] = []
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/auth/csrf-token')) {
        csrfCalls += 1
        return jsonResponse({ success: true, data: { csrfToken: `csrf-${csrfCalls}` } })
      }
      const header = new Headers(init?.headers).get('x-csrf-token') ?? ''
      seenHeaders.push(header)
      if (seenHeaders.length === 1) {
        return jsonResponse({ success: false, code: 'CSRF_TOKEN_INVALID', message: 'Expired CSRF' }, 403)
      }
      return jsonResponse({ success: true, data: { saved: true } }, 201)
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await request<{ success: boolean; data: { saved: boolean } }>('/notes', { method: 'POST' })
    expect(result.data.saved).toBe(true)
    expect(csrfCalls).toBe(2)
    expect(seenHeaders).toEqual(['csrf-1', 'csrf-2'])
  })

  it('silently refreshes expired access tokens once on 401 and replays the original request', async () => {
    let protectedCalls = 0
    let refreshCalls = 0
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/auth/csrf-token')) {
        return jsonResponse({ success: true, data: { csrfToken: 'csrf-ok' } })
      }
      if (url.endsWith('/auth/sessions/current') && init?.method === 'PATCH') {
        refreshCalls += 1
        return jsonResponse({ success: true }, 200)
      }
      protectedCalls += 1
      if (protectedCalls === 1) {
        return jsonResponse({ success: false, code: 'INVALID_ACCESS_TOKEN', message: 'Expired' }, 401)
      }
      return jsonResponse({ success: true, data: { items: [] } }, 200)
    })
    vi.stubGlobal('fetch', fetchMock)

    const res = await request<{ success: boolean; data: { items: unknown[] } }>('/notifications')
    expect(res.data.items).toEqual([])
    expect(refreshCalls).toBe(1)
    expect(protectedCalls).toBe(2)
  })

  it('surfaces backend ApiError with fieldErrors and skips silent refresh on auth-exempt login route', async () => {
    let refreshCalls = 0
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/auth/csrf-token')) {
        return jsonResponse({ success: true, data: { csrfToken: 'csrf-login' } })
      }
      if (url.endsWith('/auth/sessions/current') && init?.method === 'PATCH') {
        refreshCalls += 1
      }
      return jsonResponse(
        {
          success: false,
          code: 'INVALID_CREDENTIALS',
          message: 'Sai mật khẩu.',
          fieldErrors: { password: 'Sai mật khẩu.' },
        },
        401,
      )
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      request('/auth/sessions', { method: 'POST', body: JSON.stringify({ identifier: 'a', password: 'b' }) }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      code: 'INVALID_CREDENTIALS',
      fieldErrors: { password: 'Sai mật khẩu.' },
    })
    expect(ApiError).toBeDefined()
    expect(refreshCalls).toBe(0)
  })
})
