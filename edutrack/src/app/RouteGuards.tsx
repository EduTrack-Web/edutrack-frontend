import { useEffect, useSyncExternalStore, type PropsWithChildren } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import {
  blockedLoginPath,
  clearReturnPath,
  pendingReturnPath,
  rememberReturnPath,
  requestedReturnPath,
  subscribeReturnPath,
} from '@/modules/auth/services/returnPath'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

function LoadingScreen() {
  const { t } = useTranslation()

  return (
    <div className="grid min-h-screen place-items-center">
      <div className="glass-panel rounded-3xl px-6 py-4 text-sm font-bold text-palette-950 dark:text-white">
        {t('common.guard.restoringSession')}
      </div>
    </div>
  )
}

export function RequireAuth({ children }: PropsWithChildren) {
  const { user, isLoading } = useAuth()
  const { hash, pathname, search } = useLocation()
  const returnPath = useSyncExternalStore(subscribeReturnPath, pendingReturnPath)
  const hasArrived = Boolean(user?.profileCompleted) && pathname !== '/dashboard' && pathname !== '/onboarding'

  useEffect(() => {
    if (hasArrived) clearReturnPath()
  }, [hasArrived])

  if (isLoading) return <LoadingScreen />
  if (!user) return <Navigate replace to={blockedLoginPath(`${pathname}${search}${hash}`)} />

  if (!user.profileCompleted && pathname !== '/onboarding') {
    return <Navigate replace to="/onboarding" />
  }

  if (user.profileCompleted && returnPath && !hasArrived) {
    return <Navigate replace to={returnPath} />
  }

  if (user.profileCompleted && pathname === '/onboarding') {
    return <Navigate replace to="/dashboard" />
  }

  return children
}

export function GuestOnly({ children }: PropsWithChildren) {
  const { user, isLoading } = useAuth()
  const { search } = useLocation()
  const pendingPath = useSyncExternalStore(subscribeReturnPath, pendingReturnPath)
  const requestedPath = requestedReturnPath(search)
  const returnPath = requestedPath ?? pendingPath

  // Google sign-in, registration and onboarding leave this address, so the tab keeps the target too.
  useEffect(() => {
    if (requestedPath) rememberReturnPath(requestedPath)
  }, [requestedPath])

  if (isLoading) return <LoadingScreen />
  if (user) {
    return <Navigate replace to={user.profileCompleted ? returnPath ?? '/dashboard' : '/onboarding'} />
  }

  return children
}

export function RequireAdmin({ children }: PropsWithChildren) {
  const { user, isLoading } = useAuth()

  if (isLoading) return <LoadingScreen />
  if (!user) return <Navigate replace to="/login" />
  if (user.role !== 'admin') return <Navigate replace to="/dashboard" />

  return children
}
