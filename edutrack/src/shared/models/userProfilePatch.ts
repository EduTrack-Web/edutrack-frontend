export interface UserProfileUpdate {
  userId: string
  fullName: string
  username: string
  avatarUrl: string | null
}

const isPlainObject = (value: object): value is Record<string, unknown> => {
  const prototype = Object.getPrototypeOf(value) as unknown
  return prototype === Object.prototype || prototype === null
}

const patchUser = (user: Record<string, unknown>, update: UserProfileUpdate): Record<string, unknown> => {
  const avatarUrl = update.avatarUrl ?? undefined
  const hasUsername = 'username' in user
  if (
    user.fullName === update.fullName
    && (!hasUsername || (user.username === update.username && (user.avatarUrl ?? undefined) === avatarUrl))
  ) return user
  return { ...user, fullName: update.fullName, ...(hasUsername ? { username: update.username, avatarUrl } : {}) }
}

export function applyUserProfile<T>(state: T, update: UserProfileUpdate): T {
  if (typeof state !== 'object' || state === null) return state
  if (Array.isArray(state)) {
    const next = state.map((item: unknown) => applyUserProfile(item, update))
    return next.some((item, index) => item !== state[index]) ? next as T : state
  }
  if (!isPlainObject(state)) return state

  let next: Record<string, unknown> = state
  for (const [key, value] of Object.entries(state)) {
    const patched = applyUserProfile(value, update)
    if (patched !== value) next = { ...next, [key]: patched }
  }
  const isTarget = typeof next.fullName === 'string' && (next.id === update.userId || next.userId === update.userId)
  return (isTarget ? patchUser(next, update) : next) as T
}
