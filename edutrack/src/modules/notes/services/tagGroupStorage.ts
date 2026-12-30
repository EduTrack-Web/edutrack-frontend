const COLLAPSED_KEY = 'edutrack.notes.collapsedTagGroups'
const MAX_KEYS = 200
let fullyShownKeys: ReadonlySet<string> = new Set()

export const readCollapsedTagGroups = (): string[] => {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(COLLAPSED_KEY) ?? '[]')
    return Array.isArray(stored) ? stored.filter((key): key is string => typeof key === 'string') : []
  } catch {
    return []
  }
}

export const saveCollapsedTagGroups = (keys: readonly string[]): void => {
  try {
    window.localStorage.setItem(COLLAPSED_KEY, JSON.stringify(keys.slice(-MAX_KEYS)))
  } catch {
    return
  }
}

export const readFullyShownTagGroups = (): ReadonlySet<string> => fullyShownKeys

export const rememberFullyShownTagGroups = (keys: ReadonlySet<string>): void => { fullyShownKeys = keys }
