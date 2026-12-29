export const SESSION_IDLE_LIMIT_MS = 30 * 60 * 1000
export const SESSION_RENEW_AFTER_MS = 13 * 60 * 1000

const ACTIVITY_KEY = 'edutrack:last-activity'
const RENEWED_KEY = 'edutrack:session-renewed-at'
const WRITE_GAP_MS = 5_000

let lastActivityAt = 0
let lastWriteAt = 0
let hasEnded = false

const readTime = (key: string): number => {
  try {
    return Number(window.localStorage.getItem(key)) || 0
  } catch {
    return 0
  }
}

const writeTime = (key: string, value: number | null): void => {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, String(value))
  } catch {
    // Storage may be unavailable in a restricted browser context.
  }
}

export const markSessionActivity = (): void => {
  const now = Date.now()
  hasEnded = false
  lastActivityAt = now
  if (now - lastWriteAt < WRITE_GAP_MS) return
  lastWriteAt = now
  writeTime(ACTIVITY_KEY, now)
}

// Shared by every open tab: using one tab keeps the others alive.
export const isSessionIdle = (): boolean => {
  const now = Date.now()
  if (lastActivityAt > 0 && now - lastActivityAt <= SESSION_IDLE_LIMIT_MS) return false
  const latest = Math.max(lastActivityAt, readTime(ACTIVITY_KEY))
  return latest > 0 && now - latest > SESSION_IDLE_LIMIT_MS
}

export const clearSessionActivity = (): void => {
  hasEnded = false
  lastActivityAt = 0
  lastWriteAt = 0
  writeTime(ACTIVITY_KEY, null)
}

// Late requests and sockets must not revive a session that has just ended.
export const endSessionActivity = (): void => {
  clearSessionActivity()
  hasEnded = true
}
export const canRenewSession = (): boolean => !hasEnded && !isSessionIdle()

export const sessionRenewedAt = (): number => readTime(RENEWED_KEY)
export const markSessionRenewed = (): void => writeTime(RENEWED_KEY, Date.now())
