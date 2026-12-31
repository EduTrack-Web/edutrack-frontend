import { useMemo, useState } from 'react'

import { limitTagGroups, type NoteTagGroup } from '@/modules/notes/models/noteOrganizer'
import {
  readCollapsedTagGroups,
  readFullyShownTagGroups,
  rememberFullyShownTagGroups,
  saveCollapsedTagGroups,
} from '@/modules/notes/services/tagGroupStorage'

export function useNoteTagGroups(groups: readonly NoteTagGroup[], columnCount: number, canCollapse: boolean) {
  const [collapsedKeys, setCollapsedKeys] = useState<readonly string[]>(readCollapsedTagGroups)
  const [fullyShownKeys, setFullyShownKeys] = useState(readFullyShownTagGroups)
  const items = useMemo(
    () => limitTagGroups(groups, canCollapse ? collapsedKeys : [], fullyShownKeys, columnCount),
    [canCollapse, collapsedKeys, columnCount, fullyShownKeys, groups],
  )
  const isAllCollapsed = items.length > 0 && items.every((group) => group.isCollapsed)

  const saveCollapsed = (keys: readonly string[]) => {
    setCollapsedKeys(keys)
    saveCollapsedTagGroups(keys)
  }

  return {
    items,
    canCollapse,
    isAllCollapsed,
    toggleGroup: (key: string) => saveCollapsed(
      collapsedKeys.includes(key) ? collapsedKeys.filter((item) => item !== key) : [...collapsedKeys, key],
    ),
    toggleAllGroups: () => {
      const keys = new Set(groups.map((group) => group.key))
      const others = collapsedKeys.filter((key) => !keys.has(key))
      saveCollapsed(isAllCollapsed ? others : [...others, ...keys])
    },
    toggleShowAll: (key: string) => {
      const next = new Set(fullyShownKeys)
      if (!next.delete(key)) next.add(key)
      rememberFullyShownTagGroups(next)
      setFullyShownKeys(next)
    },
  }
}

export type NoteTagGroupsState = ReturnType<typeof useNoteTagGroups>
