import type { TranslationKey } from '@/modules/i18n/services/translator'

export interface TypingUser {
  userId: string
  fullName: string
}

export const TYPING_IDLE_MS = 2_200
export const TYPING_HEARTBEAT_MS = 2_000
export const TYPING_EXPIRE_MS = 5_000

export const applyTypingEvent = (
  current: TypingUser[],
  event: TypingUser & { isTyping: boolean },
): TypingUser[] => {
  const existing = current.find((item) => item.userId === event.userId)
  if (!event.isTyping) return existing ? current.filter((item) => item !== existing) : current
  if (existing?.fullName === event.fullName) return current
  const next = { userId: event.userId, fullName: event.fullName }
  return existing ? current.map((item) => (item === existing ? next : item)) : [...current, next]
}

export const formatTypingText = (
  users: TypingUser[],
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
): string => {
  const [first, second] = users
  if (!first) return ''
  if (!second) return t('chat.typing.single', { name: first.fullName })
  if (users.length === 2) return t('chat.typing.two', { first: first.fullName, second: second.fullName })
  return t(users.length === 3 ? 'chat.typing.three' : 'chat.typing.multiple', {
    first: first.fullName,
    second: second.fullName,
    count: users.length - 2,
  })
}
