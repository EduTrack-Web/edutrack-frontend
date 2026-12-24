import { describe, expect, it, vi } from 'vitest'

import type { AuthUser } from '@/modules/auth/models/AuthUser'
import {
  createUsernameAvailabilityChecker,
  mergeProfileSetupUser,
} from './profileSetupHelpers'

describe('createUsernameAvailabilityChecker', () => {
  it('calls API only once when onBlur and handleNext check the same username sequentially or concurrently', async () => {
    const checker = createUsernameAvailabilityChecker()
    let resolveFetch!: (val: { available: boolean; message?: string }) => void
    const fetcher = vi.fn(
      () =>
        new Promise<{ available: boolean; message?: string }>((resolve) => {
          resolveFetch = resolve
        }),
    )

    const blurPromise = checker.check({
      candidate: 'Alice_2026',
      ownUsername: 'old-user-1234',
      language: 'VI',
      fetcher,
      defaultTakenMessage: 'Taken',
      extractErrorMessage: () => 'Failed',
    })

    const nextPromise = checker.check({
      candidate: 'alice_2026',
      ownUsername: 'old-user-1234',
      language: 'VI',
      fetcher,
      defaultTakenMessage: 'Taken',
      extractErrorMessage: () => 'Failed',
    })

    resolveFetch({ available: true })

    const [blurRes, nextRes] = await Promise.all([blurPromise, nextPromise])
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(fetcher).toHaveBeenCalledWith('alice_2026')
    expect(blurRes.available).toBe(true)
    expect(nextRes.available).toBe(true)

    const revisitRes = await checker.check({
      candidate: 'alice_2026',
      ownUsername: 'old-user-1234',
      language: 'VI',
      fetcher,
      defaultTakenMessage: 'Taken',
      extractErrorMessage: () => 'Failed',
    })
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(revisitRes.source).toBe('cache')
    expect(revisitRes.available).toBe(true)
  })

  it('caches taken username result and does not cache transient errors', async () => {
    const checker = createUsernameAvailabilityChecker()
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ available: false, message: 'Đã tồn tại' })
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ available: true })

    const takenFirst = await checker.check({
      candidate: 'taken_user',
      ownUsername: 'me',
      language: 'VI',
      fetcher,
      defaultTakenMessage: 'Taken',
      extractErrorMessage: () => 'Check failed',
    })
    const takenSecond = await checker.check({
      candidate: 'taken_user',
      ownUsername: 'me',
      language: 'VI',
      fetcher,
      defaultTakenMessage: 'Taken',
      extractErrorMessage: () => 'Check failed',
    })

    expect(takenFirst.available).toBe(false)
    expect(takenSecond.available).toBe(false)
    expect(takenSecond.source).toBe('cache')
    expect(fetcher).toHaveBeenCalledTimes(1)

    const errAttempt = await checker.check({
      candidate: 'flaky_user',
      ownUsername: 'me',
      language: 'VI',
      fetcher,
      defaultTakenMessage: 'Taken',
      extractErrorMessage: () => 'Check failed',
    })
    expect(errAttempt.available).toBe(false)
    expect(errAttempt.source).toBe('error')

    const retryAttempt = await checker.check({
      candidate: 'flaky_user',
      ownUsername: 'me',
      language: 'VI',
      fetcher,
      defaultTakenMessage: 'Taken',
      extractErrorMessage: () => 'Check failed',
    })
    expect(retryAttempt.available).toBe(true)
    expect(retryAttempt.source).toBe('api')
    expect(fetcher).toHaveBeenCalledTimes(3)
  })

  it('skips API call when username matches current own username', async () => {
    const checker = createUsernameAvailabilityChecker()
    const fetcher = vi.fn()

    const outcome = await checker.check({
      candidate: 'MyName',
      ownUsername: 'myname',
      language: 'VI',
      fetcher,
      defaultTakenMessage: 'Taken',
      extractErrorMessage: () => 'Failed',
    })

    expect(outcome.available).toBe(true)
    expect(outcome.source).toBe('own')
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('keeps an unchanged 31–35 char auto-generated username but rejects it when typed as a new name or with spaces (DEV-01, DEV-02)', async () => {
    const own = `${'a'.repeat(30)}-1234`
    const fetcher = vi.fn(async () => ({ available: true }))
    const base = { ownUsername: own, language: 'VI' as const, fetcher, defaultTakenMessage: 'Taken', extractErrorMessage: () => 'Failed' }
    const kept = await createUsernameAvailabilityChecker().check({ ...base, candidate: own })
    expect([kept.available, kept.source]).toEqual([true, 'own'])
    const typedNew = await createUsernameAvailabilityChecker().check({ ...base, candidate: `${'b'.repeat(30)}-1234` })
    expect([typedNew.available, typedNew.source]).toEqual([false, 'validation'])
    const padded = await createUsernameAvailabilityChecker().check({ ...base, candidate: ` ${own} ` })
    expect([padded.available, padded.source]).toEqual([false, 'validation'])
    expect(fetcher).not.toHaveBeenCalled()
  })
})

describe('mergeProfileSetupUser', () => {
  it('updates onboarding fields without requiring sensitive fields in setup API response', () => {
    const baseUser: AuthUser = {
      id: 'u1',
      fullName: 'Nguyen Van A',
      username: 'old-name',
      email: 'a@example.com',
      avatarUrl: 'https://cdn.example.com/a.png',
      role: 'user',
      status: 'active',
      emailVerified: true,
      twoFactorEnabled: false,
      profileCompleted: false,
    }

    const merged = mergeProfileSetupUser(baseUser, {
      id: 'u1',
      fullName: 'Nguyen Van A',
      username: 'new_name',
      userType: 'teacher',
      organization: 'HCMUTE',
      profileCompleted: true,
    })

    expect(merged.username).toBe('new_name')
    expect(merged.userType).toBe('teacher')
    expect(merged.organization).toBe('HCMUTE')
    expect(merged.profileCompleted).toBe(true)
    expect(merged.email).toBe('a@example.com')
    expect(merged.role).toBe('user')
  })
})
