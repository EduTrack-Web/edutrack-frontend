import type { ChatUserSummary } from '@/modules/chat/models/chat.types'

export interface ChatContactSection {
  initial: string
  users: ChatUserSummary[]
}

const VIETNAMESE_ALPHABET = [
  'A', 'Ă', 'Â', 'B', 'C', 'D', 'Đ', 'E', 'Ê', 'F', 'G', 'H', 'I', 'J', 'K',
  'L', 'M', 'N', 'O', 'Ô', 'Ơ', 'P', 'Q', 'R', 'S', 'T', 'U', 'Ư', 'V', 'W',
  'X', 'Y', 'Z', '#',
] as const

const LETTER_ORDER = new Map<string, number>(
  VIETNAMESE_ALPHABET.map((letter, index) => [letter, index]),
)

const LETTER_SET = new Set<string>(VIETNAMESE_ALPHABET.filter((item) => item !== '#'))

export const normalizeVietnameseInitial = (fullName: string): string => {
  const firstChar = fullName.trim().charAt(0).toLocaleUpperCase('vi')
  if (!firstChar) return '#'
  const baseChar = firstChar
    .normalize('NFD')
    .replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '')
    .normalize('NFC')
  return LETTER_SET.has(baseChar) ? baseChar : '#'
}

export const sortChatContacts = <T extends ChatUserSummary>(friends: T[]): T[] =>
  [...friends].sort((left, right) => {
    const leftInitial = normalizeVietnameseInitial(left.fullName)
    const rightInitial = normalizeVietnameseInitial(right.fullName)
    const orderDiff = (LETTER_ORDER.get(leftInitial) ?? 999) - (LETTER_ORDER.get(rightInitial) ?? 999)
    if (orderDiff !== 0) return orderDiff
    return left.fullName.localeCompare(right.fullName, 'vi', { sensitivity: 'base' })
  })

export const groupChatContacts = (friends: ChatUserSummary[]): ChatContactSection[] => {
  const sortedFriends = sortChatContacts(friends)

  const grouped = new Map<string, ChatUserSummary[]>()
  for (const friend of sortedFriends) {
    const initial = normalizeVietnameseInitial(friend.fullName)
    const list = grouped.get(initial)
    if (list) list.push(friend)
    else grouped.set(initial, [friend])
  }

  return Array.from(grouped.entries())
    .sort(([left], [right]) => (LETTER_ORDER.get(left) ?? 999) - (LETTER_ORDER.get(right) ?? 999))
    .map(([initial, users]) => ({ initial, users }))
}
