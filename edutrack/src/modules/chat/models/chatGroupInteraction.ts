import { translate, type InterfaceLanguage } from '@/modules/i18n/services/translator'
import type {
  ChatGroupMemberItem,
  ChatMessage,
  ChatMessageReactionUpdatedEvent,
  ChatUserSummary,
} from '@/modules/chat/models/chat.types'

export interface MentionTrigger {
  start: number
  end: number
  query: string
}

export interface MessageTextSegment {
  text: string
  mention?: ChatUserSummary
}

const MAX_MENTION_QUERY_LENGTH = 40
const MAX_MENTION_SUGGESTIONS = 8
const MAX_MESSAGE_MENTIONS = 50

const normalizeSearchText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()

export const findMentionTrigger = (draft: string, cursorPosition: number): MentionTrigger | null => {
  const safeCursor = Math.max(0, Math.min(cursorPosition, draft.length))
  const beforeCursor = draft.slice(0, safeCursor)
  const atIndex = beforeCursor.lastIndexOf('@')
  if (atIndex < 0) return null

  if (atIndex > 0 && !/\s/.test(beforeCursor.charAt(atIndex - 1))) {
    return null
  }

  const query = beforeCursor.slice(atIndex + 1)
  if (query.includes('\n') || query.length > MAX_MENTION_QUERY_LENGTH) {
    return null
  }

  return { start: atIndex, end: safeCursor, query }
}

export const filterMentionMembers = (
  members: readonly ChatGroupMemberItem[],
  currentUserId: string,
  query: string,
): ChatGroupMemberItem[] => {
  const normalizedQuery = normalizeSearchText(query)
  const matches = members.filter((member) => {
    if (member.user.id === currentUserId) return false
    if (!normalizedQuery) return true
    return (
      normalizeSearchText(member.user.fullName).includes(normalizedQuery)
      || normalizeSearchText(member.user.username).includes(normalizedQuery)
    )
  })
  return matches.slice(0, MAX_MENTION_SUGGESTIONS)
}

export const applyMentionSelection = (
  draft: string,
  trigger: MentionTrigger,
  member: ChatUserSummary,
): { nextDraft: string; nextCursor: number } => {
  const insertion = `@${member.fullName} `
  const nextDraft = `${draft.slice(0, trigger.start)}${insertion}${draft.slice(trigger.end)}`
  return {
    nextDraft,
    nextCursor: trigger.start + insertion.length,
  }
}

export const resolveMentionUserIds = (
  content: string,
  selectedMentions: readonly ChatUserSummary[],
  members: readonly ChatGroupMemberItem[],
  currentUserId: string,
): string[] => {
  const lowerContent = content.toLowerCase()
  const memberUserIds = new Set(members.map((member) => member.user.id))
  const resolved: string[] = []
  const seen = new Set<string>()

  const addIfEligible = (userId: string) => {
    if (userId === currentUserId || !memberUserIds.has(userId) || seen.has(userId)) return
    seen.add(userId)
    resolved.push(userId)
  }

  for (const mention of selectedMentions) {
    const hasNameToken = lowerContent.includes(`@${mention.fullName.toLowerCase()}`)
    const hasUsernameToken = lowerContent.includes(`@${mention.username.toLowerCase()}`)
    if (hasNameToken || hasUsernameToken) {
      addIfEligible(mention.id)
    }
  }

  for (const member of members) {
    const escapedUsername = member.user.username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(`(?:^|\\s)@${escapedUsername}(?=\\s|$|[.,!?;:])`, 'i')
    if (pattern.test(content)) {
      addIfEligible(member.user.id)
    }
  }

  return resolved.slice(0, MAX_MESSAGE_MENTIONS)
}

export const splitMessageWithMentions = (
  text: string,
  mentions: readonly ChatUserSummary[] | undefined,
): MessageTextSegment[] => {
  if (!text || !mentions || mentions.length === 0) {
    return [{ text }]
  }

  const tokenEntries: Array<{ token: string; lowerToken: string; mention: ChatUserSummary }> = []
  for (const mention of mentions) {
    tokenEntries.push({
      token: `@${mention.fullName}`,
      lowerToken: `@${mention.fullName.toLowerCase()}`,
      mention,
    })
    tokenEntries.push({
      token: `@${mention.username}`,
      lowerToken: `@${mention.username.toLowerCase()}`,
      mention,
    })
  }
  tokenEntries.sort((first, second) => second.token.length - first.token.length)

  const lowerText = text.toLowerCase()
  const segments: MessageTextSegment[] = []
  let cursor = 0

  while (cursor < text.length) {
    let bestIndex = -1
    let bestEntry: (typeof tokenEntries)[number] | null = null

    for (const entry of tokenEntries) {
      const foundIndex = lowerText.indexOf(entry.lowerToken, cursor)
      if (foundIndex < 0) continue
      if (foundIndex > 0 && !/\s/.test(text.charAt(foundIndex - 1))) continue
      if (
        bestIndex === -1
        || foundIndex < bestIndex
        || (foundIndex === bestIndex && entry.token.length > (bestEntry?.token.length ?? 0))
      ) {
        bestIndex = foundIndex
        bestEntry = entry
      }
    }

    if (bestIndex < 0 || !bestEntry) {
      segments.push({ text: text.slice(cursor) })
      break
    }

    if (bestIndex > cursor) {
      segments.push({ text: text.slice(cursor, bestIndex) })
    }
    segments.push({
      text: text.slice(bestIndex, bestIndex + bestEntry.token.length),
      mention: bestEntry.mention,
    })
    cursor = bestIndex + bestEntry.token.length
  }

  return segments
}

export const applyMessageReactionsUpdate = <
  T extends { id: string; reactions?: ChatMessage['reactions'] },
>(
  messages: readonly T[],
  event: {
    groupId?: string
    conversationId?: string
    messageId: string
    reactions: ChatMessageReactionUpdatedEvent['reactions']
  },
): T[] =>
  messages.map((message) =>
    message.id === event.messageId
      ? { ...message, reactions: event.reactions }
      : message,
  )

export const CHAT_POLL_QUESTION_MAX_LENGTH = 200
export const CHAT_POLL_OPTION_MAX_LENGTH = 120
export const CHAT_POLL_MIN_OPTIONS = 2
export const CHAT_POLL_MAX_OPTIONS = 10

export interface ChatPollValidationResult {
  question: string
  options: string[]
  fieldErrors: {
    question?: string
    options?: string
  }
}

export const validateChatPollDraft = (
  rawQuestion: string,
  rawOptions: readonly string[],
  language: InterfaceLanguage = 'VI',
): ChatPollValidationResult => {
  const question = rawQuestion.trim().replace(/\s+/gu, ' ')
  const fieldErrors: { question?: string; options?: string } = {}
  const questionLen = Array.from(question).length
  if (!question) {
    fieldErrors.question = translate(language, 'chat.validation.pollQuestionRequired')
  } else if (questionLen > CHAT_POLL_QUESTION_MAX_LENGTH) {
    fieldErrors.question = translate(language, 'chat.validation.pollQuestionMax', {
      max: CHAT_POLL_QUESTION_MAX_LENGTH,
    })
  }

  const options: string[] = []
  const seen = new Set<string>()
  let hasDuplicate = false
  let hasTooLongOption = false

  for (const rawOption of rawOptions) {
    const trimmed = rawOption.trim().replace(/\s+/gu, ' ')
    if (!trimmed) continue
    if (Array.from(trimmed).length > CHAT_POLL_OPTION_MAX_LENGTH) {
      hasTooLongOption = true
    }
    const key = trimmed.toLowerCase()
    if (seen.has(key)) {
      hasDuplicate = true
      continue
    }
    seen.add(key)
    options.push(trimmed)
  }

  if (hasTooLongOption) {
    fieldErrors.options = translate(language, 'chat.validation.pollOptionMax', {
      max: CHAT_POLL_OPTION_MAX_LENGTH,
    })
  } else if (hasDuplicate) {
    fieldErrors.options = translate(language, 'chat.validation.pollOptionDuplicate')
  } else if (options.length < CHAT_POLL_MIN_OPTIONS || options.length > CHAT_POLL_MAX_OPTIONS) {
    fieldErrors.options = translate(language, 'chat.validation.pollOptionsRange', {
      min: CHAT_POLL_MIN_OPTIONS,
      max: CHAT_POLL_MAX_OPTIONS,
    })
  }

  return { question, options, fieldErrors }
}

const SHARED_EVENT_PATH_REGEX = /(?:https?:\/\/[^\s]+)?(\/calendar\/shared\/([A-Za-z0-9_-]+))/
const SHARED_NOTE_PATH_REGEX = /(?:https?:\/\/[^\s]+)?(\/notes\/([0-9a-fA-F]{24}))/

export const hasArchivableLink = (content: string): boolean =>
  content.includes('http') || content.includes('/calendar/shared/') || content.includes('/notes/')

export interface ExtractedSharedLinks {
  eventPath?: string
  notePath?: string
  remainingText: string
}

export const extractSharedLinks = (content: string): ExtractedSharedLinks => {
  let remainingText = content
  let eventPath: string | undefined
  let notePath: string | undefined

  const eventMatch = remainingText.match(SHARED_EVENT_PATH_REGEX)
  if (eventMatch?.[1]) {
    eventPath = eventMatch[1]
    remainingText = remainingText.replace(eventMatch[0], '').trim()
  }

  const noteMatch = remainingText.match(SHARED_NOTE_PATH_REGEX)
  if (noteMatch?.[1]) {
    notePath = noteMatch[1]
    remainingText = remainingText.replace(noteMatch[0], '').trim()
  }

  return { eventPath, notePath, remainingText }
}

export const buildTextNoteContentNode = (
  rawText: string,
  senderName?: string,
  language: InterfaceLanguage = 'VI',
) => {
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
  const paragraphs = lines.map((line) =>
    line.length > 0
      ? { type: 'paragraph', content: [{ type: 'text', text: line }] }
      : { type: 'paragraph' },
  )
  const content = senderName
    ? [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: translate(language, 'chat.validation.noteFromChatPrefix', { senderName }),
            },
          ],
        },
        ...paragraphs,
      ]
    : paragraphs
  return {
    type: 'doc',
    content: content.length > 0 ? content : [{ type: 'paragraph' }],
  }
}
