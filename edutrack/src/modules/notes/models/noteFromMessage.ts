export const NOTE_AI_MIN_LENGTH = 3

export interface NoteSourceMessage {
  text: string
  title: string
}

export interface NoteSuggestion {
  title: string
  points: string[]
}

export const noteMessageState = (text: string, title: string) => ({ noteFromMessage: { text, title } })

export const readNoteMessage = (state: unknown): NoteSourceMessage | null => {
  const source = (state as { noteFromMessage?: Partial<NoteSourceMessage> } | null)?.noteFromMessage
  return typeof source?.text === 'string' && source.text.trim() && typeof source.title === 'string'
    ? { text: source.text, title: source.title }
    : null
}

export const suggestionContent = (heading: string, points: readonly string[]) => [
  { type: 'paragraph', content: [{ type: 'text', text: heading, marks: [{ type: 'bold' }] }] },
  {
    type: 'bulletList',
    content: points.map((text) => ({
      type: 'listItem',
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
    })),
  },
]
