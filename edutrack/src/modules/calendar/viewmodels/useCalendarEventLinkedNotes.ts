import { useEffect, useMemo, useState } from 'react'

import { toLinkedNote, type DisplayLinkedNote } from '@/modules/calendar/models/linkedNotesDraft'
import { useEventLinks, type EventLinkOptions, type EventLinkSource } from '@/modules/calendar/viewmodels/useEventLinks'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NoteEventSharePermission, NoteLinkScope, NoteListItem } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

export type { DisplayLinkedNote }

const NOTE_LINKS: EventLinkSource = {
  list: async (eventId, occurrence) => {
    const { data } = await notesApi.getLinkedNotes(eventId, occurrence)
    return { links: data.notes, canScope: Boolean(data.canScope) }
  },
  link: async (id, eventId, permission, target) =>
    (await notesApi.linkEvent(id, eventId, permission, target)).data?.event?.eventPermission,
  unlink: (id, eventId, target) => notesApi.unlinkEvent(id, eventId, target),
  updatePermission: (id, eventId, permission) => notesApi.updateLinkedEventPermission(id, eventId, permission),
  canCopy: (note) => note.canEdit,
}

export function useCalendarEventLinkedNotes(eventId: string, options: EventLinkOptions = {}) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const links = useEventLinks(eventId, NOTE_LINKS, options)
  const { takenIds } = links
  const [isPickerOpen, setPickerOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<NoteListItem[]>([])
  const [isSearching, setSearching] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [permission, setPermission] = useState<NoteEventSharePermission>('view')
  const [scope, setScope] = useState<NoteLinkScope>('this')

  const openPicker = () => {
    setQuery('')
    setFound([])
    setSelectedIds([])
    setPermission('view')
    setScope('this')
    setSearching(true)
    setPickerOpen(true)
  }

  const closePicker = () => {
    setPickerOpen(false)
    setSelectedIds([])
  }

  useEffect(() => {
    if (!isPickerOpen) return
    let active = true
    const timer = window.setTimeout(() => {
      setSearching(true)
      void notesApi.getNotes(query)
        .then((response) => { if (active) setFound(response.data.notes) })
        .catch((error: unknown) => {
          if (!active) return
          setFound([])
          showToast(error instanceof ApiError ? error.message : t('notes.events.loadError'), 'error')
        })
        .finally(() => { if (active) setSearching(false) })
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [isPickerOpen, query, showToast, t])

  const candidates = useMemo(
    () => found.filter((note) => note.access.canEdit && !takenIds.has(note.id)),
    [found, takenIds],
  )

  const confirmPicker = () => {
    if (selectedIds.length === 0 || isSearching) return false
    links.stageAdds(candidates.filter((note) => selectedIds.includes(note.id)).map(toLinkedNote), permission, scope)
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
      isLoading: isSearching,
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

export type CalendarEventLinkedNotesController = ReturnType<typeof useCalendarEventLinkedNotes>
