import type { FormEvent, ReactNode } from 'react'

import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import { NOTE_FOLDER_MAX_DEPTH, NOTE_FOLDER_NAME_MAX_LENGTH } from '@/modules/notes/config/notes.config'
import { NoteFolderShareDialog } from '@/modules/notes/components/NoteFolderShareDialog'
import { canAddFolderInside, canMoveFolderTo, folderRows, isFolderShared } from '@/modules/notes/models/noteOrganizer'
import type { NoteOrganizer } from '@/modules/notes/viewmodels/useNoteOrganizer'
import { Icon } from '@/shared/components/Icon'

const secondaryButton = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
const primaryButton = 'inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100'

function DialogFrame({ children, labelledBy, onClose }: { children: ReactNode; labelledBy: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid grid-cols-1 place-items-center bg-palette-900/50 p-4 backdrop-blur-sm" onMouseDown={onClose} role="presentation">
      <section aria-labelledby={labelledBy} aria-modal="true" className="content-card flex max-h-[min(640px,calc(100dvh-32px))] w-full max-w-md flex-col p-5 sm:p-6" onMouseDown={(event) => event.stopPropagation()} role="dialog">
        {children}
      </section>
    </div>
  )
}

function FolderPickerDialog({ vm }: { vm: NoteOrganizer }) {
  const { language, t } = useTranslation()
  const { picker } = vm
  if (!picker) return null
  const isMovingFolder = picker.kind === 'folder'
  const notes = picker.kind === 'note' ? [picker.note] : picker.kind === 'notes' ? picker.notes : []
  const hasOwnNotes = notes.some((note) => note.access.role === 'owner')
  const ownFolders = vm.folders.filter((folder) => !folder.permission)
  const sharedFolders = isMovingFolder ? [] : vm.folders.filter((folder) => folder.permission)
  const isAllowed = (folderId: string | null) => {
    const permission = vm.folders.find((folder) => folder.id === folderId)?.permission
    if (permission) return permission === 'edit' && hasOwnNotes
    return picker.kind !== 'folder' || canMoveFolderTo(ownFolders, picker.folder.id, folderId)
  }
  const option = (folderId: string | null, name: string, depth: number) => {
    const selected = vm.destinationId === folderId
    return (
      <button
        aria-checked={selected}
        className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl py-2 pr-3 text-left text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${selected ? 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950' : 'text-palette-900 enabled:hover:bg-palette-100/70 dark:text-white dark:enabled:hover:bg-white/10'}`}
        disabled={!isAllowed(folderId)}
        key={folderId ?? 'root'}
        onClick={() => vm.setDestinationId(folderId)}
        role="radio"
        style={{ paddingLeft: `${12 + (depth - 1) * 18}px` }}
        type="button"
      >
        {folderId ? <NoteActionIcon className="size-5 shrink-0" name="folder" /> : <Icon className="size-5 shrink-0" name="notes" />}
        <span className="min-w-0 flex-1 truncate" title={name}>{name}</span>
        {selected && <span aria-hidden="true" className="shrink-0">✓</span>}
      </button>
    )
  }
  return (
    <DialogFrame labelledBy="note-folder-picker-title" onClose={vm.closePicker}>
      <h2 className="text-lg font-bold text-palette-900 dark:text-white" id="note-folder-picker-title">
        {picker.kind === 'notes'
          ? t('notes.folders.moveNotesTitle', { count: picker.notes.length })
          : t(isMovingFolder ? 'notes.folders.moveFolderTitle' : 'notes.folders.moveNoteTitle')}
      </h2>
      {vm.isLoadingFolders ? (
        <div className="mt-4 h-32 animate-pulse rounded-2xl bg-palette-100/80 dark:bg-white/5" />
      ) : (
        <div aria-label={t('notes.folders.destinationAria')} className="auto-hide-scrollbar mt-4 min-h-24 space-y-1 overflow-y-auto rounded-2xl border border-palette-200/70 bg-white/45 p-2 dark:border-white/10 dark:bg-white/5" role="radiogroup">
          {option(null, t(isMovingFolder ? 'notes.folders.topLevel' : 'notes.folders.noFolder'), 1)}
          {folderRows(ownFolders, interfaceLocale(language)).map(({ folder, depth }) => option(folder.id, folder.name, depth))}
          {sharedFolders.length > 0 && <p className="px-3 pt-2 text-xs font-extrabold text-slate-600 dark:text-slate-300">{t('notes.folderShare.sharedWithMe')}</p>}
          {folderRows(sharedFolders, interfaceLocale(language)).map(({ folder, depth }) => option(folder.id, folder.name, depth))}
        </div>
      )}
      {vm.isDestinationShared && (
        <p className="mt-3 rounded-xl bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200" role="status">
          {t(isMovingFolder ? 'notes.folderShare.moveFolderWarning' : 'notes.folderShare.moveNoteWarning')}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
        {!isMovingFolder && (
          <button
            className={`${secondaryButton} mr-auto`}
            disabled={vm.isSaving || vm.isLoadingFolders || !canAddFolderInside(vm.folders, vm.destinationId)}
            onClick={() => vm.openCreateFolder(vm.destinationId)}
            title={canAddFolderInside(vm.folders, vm.destinationId) ? undefined : t('notes.folders.depthLimit', { max: NOTE_FOLDER_MAX_DEPTH })}
            type="button"
          >
            <NoteActionIcon className="size-4.5" name="folderPlus" />
            {t('notes.folders.create')}
          </button>
        )}
        <button className={secondaryButton} disabled={vm.isSaving} onClick={vm.closePicker} type="button">{t('notes.confirm.cancel')}</button>
        <button
          className={primaryButton}
          disabled={vm.isSaving || vm.isLoadingFolders || vm.destinationId === vm.pickerCurrentId || !isAllowed(vm.destinationId)}
          onClick={() => void vm.submitMove()}
          type="button"
        >
          {t(vm.isSaving ? 'notes.folders.saving' : 'notes.folders.moveHere')}
        </button>
      </div>
    </DialogFrame>
  )
}

function FolderNameForm({ vm }: { vm: NoteOrganizer }) {
  const { t } = useTranslation()
  const { nameDialog } = vm
  if (!nameDialog) return null
  const parent = nameDialog.mode === 'create'
    ? vm.folders.find((folder) => folder.id === nameDialog.parentId)
    : undefined
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void vm.submitName()
  }
  return (
    <DialogFrame labelledBy="note-folder-name-title" onClose={vm.closeNameDialog}>
      <form noValidate onSubmit={submit}>
        <h2 className="text-lg font-bold text-palette-900 dark:text-white" id="note-folder-name-title">
          {t(nameDialog.mode === 'create' ? 'notes.folders.createTitle' : 'notes.folders.renameTitle')}
        </h2>
        {parent && <p className="mt-1 text-sm break-words text-slate-600 dark:text-slate-300">{t('notes.folders.createInside', { name: parent.name })}</p>}
        <label className="mt-4 block text-xs font-extrabold text-palette-900 dark:text-white" htmlFor="note-folder-name">{t('notes.folders.nameLabel')}</label>
        <input
          aria-describedby={vm.nameError ? 'note-folder-name-error' : undefined}
          aria-invalid={Boolean(vm.nameError)}
          autoFocus
          className={`mt-2 min-h-10 w-full rounded-xl border bg-white/80 px-3.5 py-2 text-sm text-palette-900 outline-none dark:bg-[#111d33] dark:text-white ${vm.nameError ? 'border-rose-500' : 'border-palette-200/80 focus:border-palette-700 dark:border-white/15'}`}
          id="note-folder-name"
          maxLength={NOTE_FOLDER_NAME_MAX_LENGTH}
          onChange={(event) => vm.updateFolderName(event.target.value)}
          placeholder={t('notes.folders.namePlaceholder')}
          value={vm.folderName}
        />
        {vm.nameError && <p className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-300" id="note-folder-name-error">{vm.nameError}</p>}
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button className={secondaryButton} disabled={vm.isSaving} onClick={vm.closeNameDialog} type="button">{t('notes.confirm.cancel')}</button>
          <button className={primaryButton} disabled={vm.isSaving} type="submit">{t(vm.isSaving ? 'notes.folders.saving' : 'notes.folders.save')}</button>
        </div>
      </form>
    </DialogFrame>
  )
}

export function NoteOrganizerDialogs({ vm }: { vm: NoteOrganizer }) {
  const { t } = useTranslation()
  return (
    <>
      <FolderPickerDialog vm={vm} />
      <FolderNameForm vm={vm} />
      {vm.folderToDelete && (
        <NoteConfirmDialog
          confirmLabel={t('notes.folders.delete')}
          description={[
            t('notes.folders.deleteDescription', { name: vm.folderToDelete.name }),
            isFolderShared(vm.folders, vm.folderToDelete.id) ? t('notes.folderShare.deleteWarning') : '',
          ].filter(Boolean).join(' ')}
          icon={<NoteActionIcon name="trash" />}
          isBusy={vm.isSaving}
          onCancel={vm.cancelDeleteFolder}
          onConfirm={() => void vm.deleteFolder()}
          title={t('notes.folders.deleteTitle')}
        />
      )}
      {vm.noteToRemove && (
        <NoteConfirmDialog
          confirmLabel={t('notes.folderShare.removeNote')}
          description={t('notes.folderShare.removeNoteDescription', {
            folder: vm.noteToRemove.folder.name,
            owner: vm.noteToRemove.note.owner?.fullName ?? t('notes.editor.roleOwner'),
          })}
          icon={<NoteActionIcon name="folderMove" />}
          isBusy={vm.isSaving}
          onCancel={vm.cancelRemoveFromFolder}
          onConfirm={() => void vm.removeNoteFromFolder()}
          title={t('notes.folderShare.removeNoteTitle')}
        />
      )}
      <NoteFolderShareDialog vm={vm.folderShare} />
    </>
  )
}
