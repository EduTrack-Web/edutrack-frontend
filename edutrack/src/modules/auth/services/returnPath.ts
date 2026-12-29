const RETURN_PARAM = 'returnUrl'
const STORAGE_KEY = 'edutrack:return-path'
const IGNORED_PATHS = new Set(['/', '/login', '/register', '/forgot-password', '/onboarding', '/dashboard'])

const listeners = new Set<() => void>()
let signedOut = false

export const safeReturnPath = (path: string | null): string | null => {
  if (!path || !path.startsWith('/')) return null
  try {
    const url = new URL(path, window.location.origin)
    if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return null
    if (IGNORED_PATHS.has(url.pathname)) return null
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return null
  }
}

export const loginPath = (returnPath: string): string => {
  const safePath = safeReturnPath(returnPath)
  return safePath ? `/login?${RETURN_PARAM}=${encodeURIComponent(safePath)}` : '/login'
}

export const blockedLoginPath = (returnPath: string): string => signedOut ? '/login' : loginPath(returnPath)

export const requestedReturnPath = (search: string): string | null =>
  safeReturnPath(new URLSearchParams(search).get(RETURN_PARAM))

const store = (path: string | null): void => {
  try {
    if (path) window.sessionStorage.setItem(STORAGE_KEY, path)
    else window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage may be unavailable in a restricted browser context.
  }
  for (const listener of listeners) listener()
}

export const pendingReturnPath = (): string | null => {
  try {
    return safeReturnPath(window.sessionStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

export const subscribeReturnPath = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export const rememberReturnPath = (path: string): void => {
  const safePath = safeReturnPath(path)
  if (safePath) store(safePath)
}

export const clearReturnPath = (): void => {
  if (pendingReturnPath()) store(null)
}

export const markSignedOut = (): void => {
  signedOut = true
  clearReturnPath()
}

export const markSignedIn = (): void => {
  signedOut = false
}
