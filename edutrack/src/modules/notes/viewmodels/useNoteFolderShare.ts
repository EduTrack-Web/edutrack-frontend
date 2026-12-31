import { useEffect, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type {
  LinkedCalendarEvent,
  NoteEventSharePermission,
  NoteFolder,
  NoteFolderSharing,
  NotePermission,
  NoteShareUser,
} from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import { useUserProfilePatch } from '@/shared/viewmodels/useUserProfilePatch'

const EVENT_RESULT_LIMIT = 8

export type FolderShareConfirm =
  | { type: 'share'; user: NoteShareUser; permission: NotePermission }
  | { type: 'revoke'; user: NoteShareUser }
  | { type: 'unlink'; event: LinkedCalendarEvent }

const isShared = (sharing: NoteFolderSharing): boolean =>
  sharing.collaborators.length > 0 || sharing.events.some((event) => event.eventPermission !== 'none')

export function useNoteFolderShare(onSharedChange: (folderId: string, isShared: boolean) => void) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [folder, setFolder] = useState<NoteFolder | null>(null)
  const [sharing, setSharing] = useState<NoteFolderSharing | null>(null)
  const [query, setQuery] = useState('')
  const [users, setUsers] = useState<NoteShareUser[] | null>(null)
  const [permission, setPermission] = useState<NotePermission>('view')
  const [isEventPickerOpen, setIsEventPickerOpen] = useState(false)
  const [eventQuery, setEventQuery] = useState('')
  const [events, setEvents] = useState<LinkedCalendarEvent[] | null>(null)
  const [eventPermission, setEventPermission] = useState<NoteEventSharePermission>('view')
  const [confirm, setConfirm] = useState<FolderShareConfirm | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  useUserProfilePatch((patch) => {
    setSharing(patch)
    setUsers(patch)
  })
  const folderId = folder?.id

  const reportError = (error: unknown) =>
    showToast(error instanceof ApiError ? error.message : t('notes.folderShare.error'), 'error')

  const applySharing = (id: string, next: NoteFolderSharing) => {
    setSharing(next)
    onSharedChange(id, isShared(next))
  }

  const open = async (target: NoteFolder) => {
    setFolder(target)
    setSharing(null)
    setQuery('')
    setUsers(null)
    setEventQuery('')
    setIsEventPickerOpen(false)
    try {
      applySharing(target.id, (await notesApi.getFolderSharing(target.id)).data)
    } catch (error) {
      setFolder(null)
      reportError(error)
    }
  }

  useEffect(() => {
    const keyword = query.trim()
    if (!folderId || keyword.length < 2) return undefined
    let active = true
    const timer = window.setTimeout(() => {
      void notesApi.searchFolderUsers(folderId, keyword).then(
        (result) => { if (active) setUsers(result.data.users) },
        () => { if (active) setUsers([]) },
      )
    }, 300)
    return () => { active = false; window.clearTimeout(timer) }
  }, [folderId, query])

  useEffect(() => {
    if (!folderId || !isEventPickerOpen) return undefined
    let active = true
    const timer = window.setTimeout(() => {
      const today = new Date().toISOString().slice(0, 10)
      void notesApi.searchLinkableEvents(eventQuery, eventQuery.trim() ? '' : today, '').then(
        (result) => { if (active) setEvents(result.data.events.slice(0, EVENT_RESULT_LIMIT)) },
        () => { if (active) setEvents([]) },
      )
    }, 300)
    return () => { active = false; window.clearTimeout(timer) }
  }, [eventQuery, folderId, isEventPickerOpen])

  const save = async (action: (id: string) => Promise<unknown>, message: string) => {
    if (!folderId || isSaving) return
    setIsSaving(true)
    try {
      await action(folderId)
      applySharing(folderId, (await notesApi.getFolderSharing(folderId)).data)
      setConfirm(null)
      showToast(message, 'success')
    } catch (error) {
      reportError(error)
    } finally {
      setIsSaving(false)
    }
  }

  const confirmAction = async () => {
    if (!confirm) return
    if (confirm.type === 'share') {
      await save((id) => notesApi.setFolderCollaborator(id, confirm.user.id, confirm.permission), t('notes.folderShare.savedToast'))
      setQuery('')
      setUsers(null)
    } else if (confirm.type === 'revoke') {
      await save((id) => notesApi.removeFolderCollaborator(id, confirm.user.id), t('notes.folderShare.revokedToast'))
    } else {
      await save((id) => notesApi.unlinkFolderEvent(id, confirm.event.id), t('notes.folderShare.unlinkedToast'))
    }
  }

  return {
    folder,
    sharing,
    query,
    updateQuery: (value: string) => { setQuery(value); setUsers(null) },
    users,
    permission,
    setPermission,
    isEventPickerOpen,
    toggleEventPicker: () => { setIsEventPickerOpen((current) => !current); setEvents(null); setEventQuery('') },
    eventQuery,
    updateEventQuery: (value: string) => { setEventQuery(value); setEvents(null) },
    events,
    eventPermission,
    setEventPermission,
    linkEvent: async (event: LinkedCalendarEvent) => {
      await save((id) => notesApi.linkFolderEvent(id, event.id, eventPermission), t('notes.folderShare.linkedToast'))
      setIsEventPickerOpen(false)
    },
    changeEventPermission: (event: LinkedCalendarEvent, next: NoteEventSharePermission) =>
      save((id) => notesApi.updateFolderEvent(id, event.id, next), t('notes.folderShare.savedToast')),
    confirm,
    requestConfirm: setConfirm,
    cancelConfirm: () => { if (!isSaving) setConfirm(null) },
    confirmAction,
    isSaving,
    open,
    close: () => { if (!isSaving) setFolder(null) },
  }
}

export type NoteFolderShare = ReturnType<typeof useNoteFolderShare>
