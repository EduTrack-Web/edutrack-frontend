import { useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react'

import { ApiError, clearCsrfToken, renewSession } from '@/shared/api/httpClient'
import {
  endSessionActivity,
  isSessionIdle,
  markSessionActivity,
  markSessionRenewed,
  SESSION_RENEW_AFTER_MS,
  sessionRenewedAt,
} from '@/shared/api/sessionActivity'
import type { AuthUser } from '@/modules/auth/models/AuthUser'
import { authApi } from '@/modules/auth/services/authApi'
import { markSignedIn, markSignedOut } from '@/modules/auth/services/returnPath'
import { AuthContext, type AuthContextValue } from '@/modules/auth/viewmodels/authContext'
import { useUserProfilePatch } from '@/shared/viewmodels/useUserProfilePatch'

const SESSION_HINT_KEY = 'edutrack:has-session'
const IDLE_CHECK_MS = 30_000
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'focus'] as const
const PUBLIC_ENTRY_PATHS = new Set(['/', '/login', '/register', '/forgot-password'])

const hasSessionHint = (): boolean => {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === '1'
  } catch {
    return false
  }
}

const setSessionHint = (hasSession: boolean): void => {
  if (typeof window === 'undefined') return
  try {
    if (hasSession) window.localStorage.setItem(SESSION_HINT_KEY, '1')
    else window.localStorage.removeItem(SESSION_HINT_KEY)
  } catch {
    // Storage may be unavailable in a restricted browser context.
  }
}

const shouldRestoreSession = (): boolean => {
  if (typeof window === 'undefined') return true
  return hasSessionHint() || !PUBLIC_ENTRY_PATHS.has(window.location.pathname)
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(shouldRestoreSession)
  useUserProfilePatch((patch) => {
    setUser(patch)
  })
  const hasUser = Boolean(user)

  const endIdleSession = useCallback(async () => {
    endSessionActivity()
    setSessionHint(false)
    setUser(null)
    try {
      await authApi.logout()
    } catch {
      // The server also rejects idle sessions on its own.
    } finally {
      clearCsrfToken()
    }
  }, [])

  useEffect(() => {
    let active = true
    const restore = async () => {
      if (isSessionIdle()) {
        setIsLoading(false)
        await endIdleSession()
        return
      }
      try {
        const result = await authApi.me()
        if (active) {
          if (!sessionRenewedAt()) markSessionRenewed()
          setUser(result.data.user)
          setSessionHint(true)
        }
      } catch (error) {
        if (active) {
          setUser(null)
          if (error instanceof ApiError && error.status === 403) setSessionHint(false)
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    if (shouldRestoreSession()) void restore()

    const handleSessionExpired = () => {
      setUser(null)
      setSessionHint(false)
      clearCsrfToken()
    }

    window.addEventListener('edutrack:session-expired', handleSessionExpired)

    return () => {
      active = false
      window.removeEventListener('edutrack:session-expired', handleSessionExpired)
    }
  }, [endIdleSession])

  useEffect(() => {
    if (!hasUser) return undefined
    markSessionActivity()
    const handleActivity = () => {
      if (isSessionIdle()) void endIdleSession()
      else markSessionActivity()
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') handleActivity()
    }
    const timer = window.setInterval(() => {
      if (isSessionIdle()) void endIdleSession()
      else if (document.visibilityState === 'visible' && Date.now() - sessionRenewedAt() > SESSION_RENEW_AFTER_MS) {
        void renewSession()
      }
    }, IDLE_CHECK_MS)
    for (const name of ACTIVITY_EVENTS) window.addEventListener(name, handleActivity, { passive: true })
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.clearInterval(timer)
      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, handleActivity)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [endIdleSession, hasUser])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      markSignedOut()
      clearCsrfToken()
      setSessionHint(false)
      setUser(null)
    }
  }, [])

  const setAuthenticatedUser = useCallback((authenticatedUser: AuthUser) => {
    if (!hasSessionHint()) markSessionRenewed()
    setSessionHint(true)
    markSignedIn()
    setUser(authenticatedUser)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, setAuthenticatedUser, logout }),
    [isLoading, logout, setAuthenticatedUser, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
