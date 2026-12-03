import { useCallback, useEffect, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { LinkedCalendarEvent, NoteEventSharePermission } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

const NOTE_RELOAD_ERROR_CODES = new Set(['NOTE_NOT_FOUND', 'NOTE_EDIT_FORBIDDEN', 'OBJECT_NOT_FOUND'])

export function useNoteEventLinksViewModel(noteId: string, onEntityMissing: () => void) {
  const { showToast } = useToast()
  const { t } = useTranslation()
  const [linked, setLinked] = useState<LinkedCalendarEvent[]>([])
  const [candidates, setCandidates] = useState<LinkedCalendarEvent[]>([])
  const [isPickerOpen, setPickerOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [selectedPermission, setSelectedPermission] = useState<NoteEventSharePermission>('none')
  const [pendingUnlink, setPendingUnlink] = useState<LinkedCalendarEvent | null>(null)
  const [isBusy, setBusy] = useState(false)
  const [isLoading, setLoading] = useState(false)
  const [searchVersion, setSearchVersion] = useState(0)

  const dateRangeError = from && to && from > to ? t('notes.events.invalidDateRange') : null

  const changeFilter = (field: 'query' | 'from' | 'to', value: string) => {
    setSelectedId('')
    if (field === 'query') setQuery(value)
    else if (field === 'from') setFrom(value)
    else setTo(value)
  }

  const openPicker = () => {
    setQuery('')
    setFrom('')
    setTo('')
    setCandidates([])
    setSelectedId('')
    setSelectedPermission('none')
    setLoading(true)
    setPickerOpen(true)
    setSearchVersion((current) => current + 1)
  }

  const closePicker = () => {
    if (isBusy) return
    setPickerOpen(false)
    setSelectedId('')
  }

  const closeUnlinkDialog = () => {
    if (isBusy) return
    setPendingUnlink(null)
  }

  const reload = useCallback(async () => {
    const result = await notesApi.getLinkedEvents(noteId)
    setLinked(result.data.events)
  }, [noteId])

  useEffect(() => {
    let active = true
    void notesApi.getLinkedEvents(noteId).then((result) => {
      if (active) setLinked(result.data.events)
    }).catch(() => {
      if (active) showToast(t('notes.events.loadError'), 'error')
    })
    return () => { active = false }
  }, [noteId, showToast, t])

  useEffect(() => {
    if (!isPickerOpen || dateRangeError) return
    let active = true
    const timer = window.setTimeout(() => {
      setLoading(true)
      void notesApi.searchLinkableEvents(query, from, to).then((result) => {
        if (!active) return
        setCandidates(result.data.events.filter((event) => !linked.some((item) => item.id === event.id)))
      }).catch((error: unknown) => {
        if (!active) return
        setCandidates([])
        showToast(error instanceof ApiError ? error.message : t('notes.events.loadError'), 'error')
      }).finally(() => {
        if (active) setLoading(false)
      })
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [isPickerOpen, query, from, to, dateRangeError, linked, searchVersion, showToast, t])

  const handleFailure = async (error: unknown, context: 'link' | 'unlink') => {
    const fallbackMessage = error instanceof ApiError && error.status === 404
      ? t('notes.events.missing')
      : t('notes.events.loadError')
    showToast(error instanceof ApiError && error.message ? error.message : fallbackMessage, 'error')

    if (!(error instanceof ApiError)) return

    if (NOTE_RELOAD_ERROR_CODES.has(error.code)) {
      setPickerOpen(false)
      setPendingUnlink(null)
      setSelectedId('')
      onEntityMissing()
      return
    }

    if (context === 'unlink') {
      setPendingUnlink(null)
      await reload().catch(() => undefined)
      return
    }

    if (error.status === 404 || error.status === 403 || error.status === 409) {
      setSelectedId('')
      await reload().catch(() => undefined)
      setSearchVersion((current) => current + 1)
    }
  }

  const link = async () => {
    if (!selectedId || isBusy || isLoading || !candidates.some((event) => event.id === selectedId)) return
    setBusy(true)
    try {
      await notesApi.linkEvent(noteId, selectedId, selectedPermission)
      await reload()
      setPickerOpen(false)
      setSelectedId('')
      showToast(t('notes.events.linked'), 'success')
    } catch (error) {
      await handleFailure(error, 'link')
    } finally {
      setBusy(false)
    }
  }

  const updateEventPermission = async (eventId: string, permission: NoteEventSharePermission) => {
    if (isBusy) return
    setBusy(true)
    try {
      await notesApi.updateLinkedEventPermission(noteId, eventId, permission)
      await reload()
      showToast(t('notes.events.permissionUpdated'), 'success')
    } catch (error) {
      await handleFailure(error, 'link')
    } finally {
      setBusy(false)
    }
  }

  const unlink = async () => {
    if (!pendingUnlink || isBusy) return
    setBusy(true)
    try {
      await notesApi.unlinkEvent(noteId, pendingUnlink.id)
      await reload()
      setPendingUnlink(null)
      showToast(t('notes.events.unlinked'), 'success')
    } catch (error) {
      await handleFailure(error, 'unlink')
    } finally {
      setBusy(false)
    }
  }

  return {
    linked,
    candidates: dateRangeError ? [] : candidates,
    isPickerOpen,
    openPicker,
    closePicker,
    query,
    from,
    to,
    dateRangeError,
    changeFilter,
    selectedId,
    setSelectedId,
    selectedPermission,
    setSelectedPermission,
    pendingUnlink,
    setPendingUnlink,
    closeUnlinkDialog,
    isBusy,
    isLoading: dateRangeError ? false : isLoading,
    link,
    updateEventPermission,
    unlink,
  }
}
