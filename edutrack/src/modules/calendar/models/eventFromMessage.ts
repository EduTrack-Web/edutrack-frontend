export const EVENT_MESSAGE_TITLE_LENGTH = 120
export const EVENT_AI_PROMPT_LENGTH = 500
const EVENT_DESCRIPTION_LENGTH = 2_000
const AI_MIN_LENGTH = 3

const cut = (text: string, length: number): string => text.slice(0, length).replace(/[\uD800-\uDBFF]$/u, '')

export const eventMessageState = (text: string) => ({ eventMessage: text })

export const readEventMessage = (state: unknown): string | null => {
  const text = (state as { eventMessage?: unknown } | null)?.eventMessage
  return typeof text === 'string' && text.trim() ? text.trim() : null
}

export const describeEventMessage = (message: string) => {
  const text = message.trim()
  const title = cut(text.replace(/\s+/gu, ' '), EVENT_MESSAGE_TITLE_LENGTH).trim()
  return {
    title,
    description: title === text ? '' : cut(text, EVENT_DESCRIPTION_LENGTH),
    aiPrompt: cut(text, EVENT_AI_PROMPT_LENGTH),
    canUseAi: text.length >= AI_MIN_LENGTH,
    isAiPromptCut: text.length > EVENT_AI_PROMPT_LENGTH,
  }
}

export const nextFullHour = (now: Date): Date =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1)
