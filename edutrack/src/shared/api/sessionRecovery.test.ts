import type { Socket } from 'socket.io-client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { authApi } from '@/modules/auth/services/authApi'
import { clearCsrfToken, renewSession, request } from '@/shared/api/httpClient'
import { keepSocketAlive } from '@/shared/api/realtimeSocket'
import {
  clearSessionActivity,
  endSessionActivity,
  isSessionIdle,
  markSessionActivity,
  SESSION_IDLE_LIMIT_MS,
} from '@/shared/api/sessionActivity'

const json = (status: number, body: unknown = { success: status < 400, code: 'X', message: 'x', data: { csrfToken: 'csrf' } }) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const stubApi = (renewal: () => Response | Promise<Response>, isExpired = () => true) => {
  const calls: Array<{ method: string; path: string; headers: Headers }> = []
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const call = { method: init?.method ?? 'GET', path: String(input).split('/api/v1')[1] ?? '', headers: new Headers(init?.headers) }
    calls.push(call)
    if (call.path === '/auth/csrf-token') return json(200)
    if (call.method === 'PATCH' && call.path === '/auth/sessions/current') return renewal()
    return json(isExpired() ? 401 : 200)
  }))
  return { calls, renewals: () => calls.filter((call) => call.method === 'PATCH').length }
}

describe('session recovery', () => {
  const events: string[] = []
  const storage = new Map<string, string>()

  beforeEach(() => {
    vi.useFakeTimers({ now: Date.parse('2026-12-29T08:00:00Z') })
    storage.clear()
    events.length = 0
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => { storage.set(key, value) },
        removeItem: (key: string) => { storage.delete(key) },
      },
      dispatchEvent: (event: Event) => { events.push(event.type); return true },
    })
    clearSessionActivity()
    clearCsrfToken()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('counts activity in any tab and becomes idle only after 30 minutes', () => {
    expect(isSessionIdle()).toBe(false)
    markSessionActivity()
    vi.advanceTimersByTime(SESSION_IDLE_LIMIT_MS)
    expect(isSessionIdle()).toBe(false)
    vi.advanceTimersByTime(1)
    expect(isSessionIdle()).toBe(true)
    storage.set('edutrack:last-activity', String(Date.now()))
    expect(isSessionIdle()).toBe(false)
  })

  it('never asks for a new access token once the session is idle', async () => {
    const api = stubApi(() => json(200))
    markSessionActivity()
    vi.advanceTimersByTime(SESSION_IDLE_LIMIT_MS + 1)
    await expect(request('/notifications')).rejects.toMatchObject({ status: 401 })
    expect(api.renewals()).toBe(0)
    expect(events).toEqual(['edutrack:session-expired'])
  })

  it('does not revive a session that has just ended, but works again after the next login', async () => {
    const api = stubApi(() => json(200))
    endSessionActivity()
    expect(await renewSession()).toBe('rejected')
    expect(api.renewals()).toBe(0)
    markSessionActivity()
    expect(await renewSession()).toBe('renewed')
    expect(api.renewals()).toBe(1)
  })

  it('logs out only after a running renewal has finished', async () => {
    let finish = () => {}
    const api = stubApi(() => new Promise<Response>((resolve) => { finish = () => resolve(json(200)) }), () => false)
    const renewal = renewSession()
    const logout = authApi.logout()
    await vi.advanceTimersByTimeAsync(10)
    expect(api.calls.some((call) => call.method === 'DELETE')).toBe(false)
    finish()
    await Promise.all([renewal, logout])
    expect(api.calls.at(-1)).toMatchObject({ method: 'DELETE', path: '/auth/sessions/current' })
  })

  it('renews when the page asks who is logged in with an expired access token', async () => {
    let expired = true
    const api = stubApi(() => { expired = false; return json(200) }, () => expired)
    await expect(request('/auth/sessions/current')).resolves.toMatchObject({ success: true })
    expect(api.renewals()).toBe(1)
  })

  it('keeps the user logged in when the server is unreachable, logs out only when it refuses', async () => {
    stubApi(() => Promise.reject(new TypeError('Failed to fetch')))
    expect(await renewSession()).toBe('unavailable')
    stubApi(() => json(503))
    expect(await renewSession()).toBe('unavailable')
    expect(events).toEqual([])
    stubApi(() => json(401))
    expect(await renewSession()).toBe('rejected')
    expect(events).toEqual(['edutrack:session-expired'])
  })

  it('does not rotate again for a request sent before another tab renewed the session', async () => {
    const api = stubApi(() => json(200))
    const sentAt = Date.now()
    vi.advanceTimersByTime(500)
    storage.set('edutrack:session-renewed-at', String(Date.now()))
    expect(await renewSession(sentAt)).toBe('renewed')
    expect(api.renewals()).toBe(0)
    vi.advanceTimersByTime(60_000)
    expect(await renewSession(Date.now())).toBe('renewed')
    expect(api.renewals()).toBe(1)
  })

  it('sends plain GET requests without a content type so browsers skip the preflight', async () => {
    const api = stubApi(() => json(200), () => false)
    await request('/notes')
    await request('/notes', { method: 'POST', body: '{}' })
    const [get, post] = api.calls.filter((call) => call.path === '/notes')
    expect(get?.headers.has('content-type')).toBe(false)
    expect(post?.headers.get('content-type')).toBe('application/json')
  })

  describe('realtime connection', () => {
    const fakeSocket = () => {
      const handlers = new Map<string, (value: never) => void>()
      const connect = vi.fn()
      const socket = keepSocketAlive({
        active: false, connect, disconnect: vi.fn(),
        on: (name: string, handler: (value: never) => void) => { handlers.set(name, handler) },
      } as unknown as Socket)
      const emit = (name: string, value?: unknown) => handlers.get(name)?.(value as never)
      return { socket, connect, emit }
    }

    it('reconnects after a rejected handshake once the session is renewed', async () => {
      const api = stubApi(() => json(200))
      const { socket, connect, emit } = fakeSocket()
      socket.connect()
      emit('connect_error', new Error('AUTHENTICATION_REQUIRED'))
      await vi.advanceTimersByTimeAsync(10)
      expect(api.renewals()).toBe(1)
      expect(connect).toHaveBeenCalledTimes(2)
    })

    it('reconnects when the server restarts, but not after the page closed the socket', async () => {
      const { socket, connect, emit } = fakeSocket()
      socket.connect()
      emit('disconnect', 'io server disconnect')
      await vi.advanceTimersByTimeAsync(1_000)
      expect(connect).toHaveBeenCalledTimes(2)
      emit('disconnect', 'io server disconnect')
      socket.disconnect()
      await vi.advanceTimersByTimeAsync(60_000)
      expect(connect).toHaveBeenCalledTimes(2)
    })

    it('stops for a locked account and for a refused session', async () => {
      const api = stubApi(() => json(401))
      const { socket, connect, emit } = fakeSocket()
      socket.connect()
      emit('connect_error', new Error('ACCOUNT_NOT_ACTIVE'))
      await vi.advanceTimersByTimeAsync(60_000)
      expect(api.renewals()).toBe(0)
      emit('connect_error', new Error('INVALID_ACCESS_TOKEN'))
      await vi.advanceTimersByTimeAsync(60_000)
      expect(connect).toHaveBeenCalledTimes(1)
      expect(events).toEqual(['edutrack:session-expired'])
    })
  })
})
