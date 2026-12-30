import { useState } from 'react'

import type { DisplayLinkedNote } from '@/modules/calendar/models/linkedNotesDraft'
import type { CalendarEventLinkedFoldersController } from '@/modules/calendar/viewmodels/useCalendarEventLinkedFolders'
import { EventLinkRow } from '@/modules/calendar/views/components/EventLinkRow'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import type { NoteLinkScope } from '@/modules/notes/models/notes.types'
import { ApiError } from '@/shared/api/httpClient'
import { Icon } from '@/shared/components/Icon'
import { useToast } from '@/shared/viewmodels/useToast'

interface CalendarEventLinkedFoldersProps {
  vm: CalendarEventLinkedFoldersController
  canManage: boolean
  detailOf: (link: DisplayLinkedNote) => string | undefined
  onOpen: (path: string) => void
  onAskScope: (link: DisplayLinkedNote, remove: (scope?: NoteLinkScope) => void) => void
}

export function CalendarEventLinkedFolders({ vm, canManage, detailOf, onOpen, onAskScope }: CalendarEventLinkedFoldersProps) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [pending, setPending] = useState<{ folder: DisplayLinkedNote; scope?: NoteLinkScope | undefined } | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const unlinkNow = async () => {
    if (!pending || isSaving) return
    setIsSaving(true)
    try {
      await vm.removeNow(pending.folder.id, pending.scope)
      setPending(null)
      showToast(t('notes.folderShare.unlinkedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.folderShare.error'), 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const remove = (folder: DisplayLinkedNote) => {
    if (folder.isPendingAdd) vm.stageRemove(folder.id)
    else onAskScope(folder, (scope) => (vm.staged ? vm.stageRemove(folder.id, scope) : setPending({ folder, scope })))
  }

  if (vm.rows.length === 0) return null

  return (
    <>
      <ul aria-label={t('notes.folderShare.eventFoldersAria')} className="mt-1.5 space-y-1.5">
        {vm.rows.map((folder) => (
          <li key={folder.id}>
            <EventLinkRow
              canChangePermission={canManage && Boolean(folder.canManageEventPermission)}
              canRemove={canManage || Boolean(folder.canManageEventPermission)}
              detail={detailOf(folder)}
              icon={<Icon className="size-3.5 shrink-0 text-slate-400" name="book" />}
              link={folder}
              onOpen={() => onOpen(`/notes?view=folders&folder=${folder.id}`)}
              onPermissionChange={(permission) => void vm.changePermission(folder.id, permission)}
              onRemove={() => remove(folder)}
              onUndo={() => vm.undoRemove(folder.id)}
              openLabel={t('notes.folders.openAria', { name: folder.title })}
              removeLabel={t('notes.folderShare.unlinkFolderAria', { name: folder.title })}
              title={t('notes.folderShare.eventFolder', { name: folder.title })}
            />
          </li>
        ))}
      </ul>
      {pending && (
        <NoteConfirmDialog
          confirmLabel={t('notes.folderShare.unlink')}
          description={t('notes.folderShare.confirmUnlinkFolder', { name: pending.folder.title })}
          icon={<Icon className="size-4" name="close" />}
          isBusy={isSaving}
          onCancel={() => { if (!isSaving) setPending(null) }}
          onConfirm={() => void unlinkNow()}
          title={t('notes.folderShare.unlinkTitle')}
        />
      )}
    </>
  )
}
