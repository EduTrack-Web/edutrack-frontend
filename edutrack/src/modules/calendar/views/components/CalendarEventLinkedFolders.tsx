import { useCallback, useEffect, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import type { NoteLinkedFolder } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { Icon } from '@/shared/components/Icon'
import { useToast } from '@/shared/viewmodels/useToast'

interface CalendarEventLinkedFoldersProps {
  eventId: string
  canUnlink: boolean
  onOpen: (path: string) => void
}

export function CalendarEventLinkedFolders({ eventId, canUnlink, onOpen }: CalendarEventLinkedFoldersProps) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [result, setResult] = useState<{ eventId: string; folders: NoteLinkedFolder[] } | null>(null)
  const [folderToUnlink, setFolderToUnlink] = useState<NoteLinkedFolder | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const load = useCallback(() => {
    if (!eventId) return () => undefined
    let active = true
    void notesApi.getEventFolders(eventId).then(
      ({ data }) => { if (active) setResult({ eventId, folders: data.folders }) },
      () => { if (active) setResult({ eventId, folders: [] }) },
    )
    return () => { active = false }
  }, [eventId])
  useEffect(() => load(), [load])

  const unlink = async () => {
    if (!folderToUnlink || isSaving) return
    setIsSaving(true)
    try {
      await notesApi.unlinkFolderEvent(folderToUnlink.id, eventId)
      setFolderToUnlink(null)
      load()
      showToast(t('notes.folderShare.unlinkedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.folderShare.error'), 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const folders = result?.eventId === eventId ? result.folders : []
  if (folders.length === 0) return null

  return (
    <>
      <ul aria-label={t('notes.folderShare.eventFoldersAria')} className="mt-1.5 space-y-1.5">
        {folders.map((folder) => (
          <li className="flex min-h-9 items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs dark:border-white/10 dark:bg-white/5" key={folder.id}>
            <button
              aria-label={t('notes.folders.openAria', { name: folder.name })}
              className="flex min-w-0 flex-1 items-center gap-2 text-left font-medium text-slate-800 hover:text-blue-600 dark:text-white dark:hover:text-blue-300"
              onClick={() => onOpen(`/notes?view=folders&folder=${folder.id}`)}
              type="button"
            >
              <Icon className="size-3.5 shrink-0 text-slate-400" name="book" />
              <span className="min-w-0 truncate">{t('notes.folderShare.eventFolder', { name: folder.name })}</span>
            </button>
            {(canUnlink || folder.role === 'owner') && (
              <button
                aria-label={t('notes.folderShare.unlinkFolderAria', { name: folder.name })}
                className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                onClick={() => setFolderToUnlink(folder)}
                title={t('notes.folderShare.unlink')}
                type="button"
              >
                <Icon className="size-3.5" name="close" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {folderToUnlink && (
        <NoteConfirmDialog
          confirmLabel={t('notes.folderShare.unlink')}
          description={t('notes.folderShare.confirmUnlinkFolder', { name: folderToUnlink.name })}
          icon={<Icon className="size-4" name="close" />}
          isBusy={isSaving}
          onCancel={() => { if (!isSaving) setFolderToUnlink(null) }}
          onConfirm={() => void unlink()}
          title={t('notes.folderShare.unlinkTitle')}
        />
      )}
    </>
  )
}
