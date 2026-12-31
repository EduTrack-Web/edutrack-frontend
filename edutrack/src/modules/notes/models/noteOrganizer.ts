import { NOTE_FOLDER_MAX_DEPTH, NOTE_TAG_GROUP_MIN_SHOWN, toEditableNoteTitle } from '@/modules/notes/config/notes.config'
import type { NoteAccess, NoteFolder, NoteListItem, NoteTag } from '@/modules/notes/models/notes.types'

export interface NoteTagGroup {
  key: string
  tags: NoteTag[]
  notes: NoteListItem[]
}

export interface NoteFolderRow {
  folder: NoteFolder
  depth: number
}

const compareNames = (left: string, right: string, locale: string): number =>
  left.localeCompare(right, locale, { numeric: true, sensitivity: 'base' })

export const sortPinnedFirst = <T extends { isPinned?: boolean | undefined }>(notes: readonly T[]): T[] =>
  [...notes].sort((left, right) => Number(Boolean(right.isPinned)) - Number(Boolean(left.isPinned)))

export type NoteFolderSort = 'updated' | 'az' | 'za'

export const NOTE_FOLDER_SORTS: readonly NoteFolderSort[] = ['updated', 'az', 'za']

export const sortFolderNotes = <T extends { title: string; isPinned?: boolean | undefined }>(
  notes: readonly T[],
  sort: NoteFolderSort,
  locale: string,
): T[] => {
  if (sort === 'updated') return sortPinnedFirst(notes)
  return sortPinnedFirst([...notes].sort((left, right) => {
    const [leftTitle, rightTitle] = [toEditableNoteTitle(left.title), toEditableNoteTitle(right.title)]
    if (!leftTitle || !rightTitle) return Number(!leftTitle) - Number(!rightTitle)
    return sort === 'az' ? compareNames(leftTitle, rightTitle, locale) : compareNames(rightTitle, leftTitle, locale)
  }))
}

export const rangeBetween = (ids: readonly string[], fromId: string | null, toId: string): string[] => {
  const to = ids.indexOf(toId)
  const from = fromId === null ? to : ids.indexOf(fromId)
  if (to < 0) return []
  return from < 0 ? [toId] : ids.slice(Math.min(from, to), Math.max(from, to) + 1)
}

export const groupNotesByTags = (notes: readonly NoteListItem[], locale: string): NoteTagGroup[] => {
  const groups = new Map<string, NoteTagGroup>()
  for (const note of notes) {
    const key = note.tags.map((tag) => tag.id).sort().join('+')
    const group = groups.get(key)
    if (group) group.notes.push(note)
    else {
      groups.set(key, {
        key,
        tags: [...note.tags].sort((left, right) => compareNames(left.name, right.name, locale)),
        notes: [note],
      })
    }
  }
  const nameOf = (group: NoteTagGroup) => group.tags.map((tag) => tag.name).join(' + ')
  return [...groups.values()].sort((left, right) => {
    if (left.tags.length === 0 || right.tags.length === 0) return right.tags.length - left.tags.length
    return compareNames(nameOf(left), nameOf(right), locale)
  })
}

export interface LimitedNoteTagGroup extends NoteTagGroup {
  isCollapsed: boolean
  isFullyShown: boolean
  shownNotes: NoteListItem[]
  hiddenCount: number
}

export const limitTagGroups = (
  groups: readonly NoteTagGroup[],
  collapsedKeys: readonly string[],
  fullyShownKeys: ReadonlySet<string>,
  columnCount: number,
): LimitedNoteTagGroup[] => {
  const limit = Math.max(NOTE_TAG_GROUP_MIN_SHOWN, columnCount * 2)
  return groups.map((group) => {
    const isCollapsed = collapsedKeys.includes(group.key)
    const isFullyShown = group.notes.length > limit && fullyShownKeys.has(group.key)
    const shownNotes = isCollapsed ? [] : isFullyShown ? group.notes : group.notes.slice(0, limit)
    return { ...group, isCollapsed, isFullyShown, shownNotes, hiddenCount: group.notes.length - shownNotes.length }
  })
}

export const repairFolderParents = (folders: readonly NoteFolder[]): NoteFolder[] => {
  const byId = new Map(folders.map((folder) => [folder.id, folder]))
  return folders.map((folder) => {
    if (!folder.parentId) return folder
    if (!byId.has(folder.parentId)) return { ...folder, parentId: null }
    const visited = new Set<string>()
    let current: NoteFolder | undefined = byId.get(folder.parentId)
    while (current && !visited.has(current.id)) {
      if (current.id === folder.id) return { ...folder, parentId: null }
      visited.add(current.id)
      current = current.parentId ? byId.get(current.parentId) : undefined
    }
    return folder
  })
}

export const childFolders = (
  folders: readonly NoteFolder[],
  parentId: string | null,
  locale: string,
): NoteFolder[] => folders
  .filter((folder) => folder.parentId === parentId)
  .sort((left, right) => compareNames(left.name, right.name, locale))

export const folderRows = (folders: readonly NoteFolder[], locale: string): NoteFolderRow[] => {
  const rows: NoteFolderRow[] = []
  const visit = (parentId: string | null, depth: number) => {
    for (const folder of childFolders(folders, parentId, locale)) {
      rows.push({ folder, depth })
      visit(folder.id, depth + 1)
    }
  }
  visit(null, 1)
  return rows
}

export const folderPath = (folders: readonly NoteFolder[], folderId: string | null | undefined): NoteFolder[] => {
  const path: NoteFolder[] = []
  let current = folders.find((folder) => folder.id === folderId)
  while (current) {
    path.unshift(current)
    const { parentId } = current
    current = parentId ? folders.find((folder) => folder.id === parentId) : undefined
  }
  return path
}

const subtreeHeight = (folders: readonly NoteFolder[], folderId: string): number =>
  1 + Math.max(0, ...folders.filter((folder) => folder.parentId === folderId)
    .map((folder) => subtreeHeight(folders, folder.id)))

export const isFolderShared = (folders: readonly NoteFolder[], folderId: string | null): boolean =>
  folderPath(folders, folderId).some((folder) => folder.isShared || folder.permission)

export const canAddFolderInside = (folders: readonly NoteFolder[], parentId: string | null): boolean => {
  const path = folderPath(folders, parentId)
  return path.length < NOTE_FOLDER_MAX_DEPTH && !path.some((folder) => folder.permission)
}

export const canTrashNote = (note: { access: NoteAccess }): boolean =>
  note.access.role === 'owner' || Boolean(note.access.canTrash)

export const canMoveFolderTo = (
  folders: readonly NoteFolder[],
  folderId: string,
  parentId: string | null,
): boolean => {
  const destination = folderPath(folders, parentId)
  return !destination.some((folder) => folder.id === folderId)
    && destination.length + subtreeHeight(folders, folderId) <= NOTE_FOLDER_MAX_DEPTH
}

export const notesInFolder = <T extends { folderId?: string | null | undefined; access?: { sharedFolderId?: string } }>(
  notes: readonly T[],
  folders: readonly NoteFolder[],
  folderId: string | null,
): T[] => {
  const knownIds = new Set(folders.map((folder) => folder.id))
  return notes.filter((note) => {
    const placedIds = [note.folderId, note.access?.sharedFolderId].filter((id) => id && knownIds.has(id))
    return folderId ? placedIds.includes(folderId) : placedIds.length === 0
  })
}
