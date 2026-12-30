import { useMemo, useState } from 'react'

import { useEventLinks, type EventLinkOptions, type EventLinkSource } from '@/modules/calendar/viewmodels/useEventLinks'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { folderPath, folderRows, repairFolderParents } from '@/modules/notes/models/noteOrganizer'
import type { NoteEventSharePermission, NoteFolder, NoteLinkScope } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

const FOLDER_LINKS: EventLinkSource = {
  list: async (eventId, occurrence) => {
    const { data } = await notesApi.getEventFolders(eventId, occurrence)
    return {
      canScope: Boolean(data.canScope),
      links: data.folders.map(({ id, name, role, eventPermission, occurrences }) => ({
        id,
        title: name,
        canEdit: role === 'owner' || role === 'edit',
        canManageEventPermission: role === 'owner',
        eventPermission,
        ...(occurrences ? { occurrences } : {}),
      })),
    }
  },
  link: async (id, eventId, permission, target) =>
    (await notesApi.linkFolderEvent(id, eventId, permission, target)).data?.event?.eventPermission,
  unlink: (id, eventId, target) => notesApi.unlinkFolderEvent(id, eventId, target),
  updatePermission: (id, eventId, permission) => notesApi.updateFolderEvent(id, eventId, permission),
  canCopy: (folder) => Boolean(folder.canManageEventPermission),
}

export function useCalendarEventLinkedFolders(eventId: string, options: EventLinkOptions = {}) {
  const { language, t } = useTranslation()
  const { showToast } = useToast()
  const links = useEventLinks(eventId, FOLDER_LINKS, options)
  const { takenIds } = links
  const [isPickerOpen, setPickerOpen] = useState(false)
  const [folders, setFolders] = useState<NoteFolder[]>([])
  const [isLoading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [permission, setPermission] = useState<NoteEventSharePermission>('view')
  const [scope, setScope] = useState<NoteLinkScope>('this')
  const locale = interfaceLocale(language)

  const openPicker = () => {
    setQuery('')
    setSelectedIds([])
    setPermission('view')
    setScope('this')
    setLoading(true)
    setPickerOpen(true)
    void notesApi.getFolders()
      .then(({ data }) => setFolders(repairFolderParents(data.folders)))
      .catch((error: unknown) => {
        setFolders([])
        showToast(error instanceof ApiError ? error.message : t('notes.folderShare.error'), 'error')
      })
      .finally(() => setLoading(false))
  }

  const closePicker = () => {
    setPickerOpen(false)
    setSelectedIds([])
  }

  const candidates = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase(locale)
    return folderRows(folders, locale)
      .filter(({ folder }) => !takenIds.has(folder.id) && folder.name.toLocaleLowerCase(locale).includes(keyword))
      .map(({ folder }) => ({
        id: folder.id,
        title: folder.name,
        parents: folderPath(folders, folder.parentId).map((parent) => parent.name).join(' / '),
      }))
  }, [folders, locale, query, takenIds])

  const confirmPicker = () => {
    if (selectedIds.length === 0 || isLoading) return false
    const chosen = folders.filter((folder) => selectedIds.includes(folder.id))
    links.stageAdds(
      chosen.map(({ id, name }) => ({ id, title: name, canEdit: true, canManageEventPermission: true })),
      permission,
      scope,
    )
    closePicker()
    return true
  }

  return {
    ...links,
    resetDraft: () => {
      links.resetDraft()
      closePicker()
    },
    picker: {
      isOpen: isPickerOpen,
      open: openPicker,
      close: closePicker,
      confirm: confirmPicker,
      query,
      setQuery,
      candidates,
      isLoading,
      selectedIds,
      toggle: (id: string) =>
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id])),
      permission,
      setPermission,
      scope,
      setScope,
    },
  }
}

export type CalendarEventLinkedFoldersController = ReturnType<typeof useCalendarEventLinkedFolders>
