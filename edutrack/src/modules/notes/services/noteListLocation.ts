let lastSearch = ''

export const rememberNoteListSearch = (search: string): void => { lastSearch = search }

export const noteListPath = (): string => `/notes${lastSearch}`
