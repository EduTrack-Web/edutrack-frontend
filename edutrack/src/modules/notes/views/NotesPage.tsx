import { useCallback, useEffect, useRef } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import { BlankNoteDialog } from '@/modules/notes/components/BlankNoteDialog'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteCard } from '@/modules/notes/components/NoteCard'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import { NoteFolderBrowser } from '@/modules/notes/components/NoteFolderBrowser'
import { NoteMasonry } from '@/modules/notes/components/NoteMasonry'
import { NoteOrganizerDialogs } from '@/modules/notes/components/NoteOrganizerDialogs'
import { NoteSelectionBar } from '@/modules/notes/components/NoteSelectionBar'
import { NoteTagDialog } from '@/modules/notes/components/NoteTagDialog'
import { NoteTagGroups } from '@/modules/notes/components/NoteTagGroups'
import { NoteTagFilterDropdown } from '@/modules/notes/components/NoteTagFilterDropdown'
import { NoteShareDialog } from '@/modules/notes/components/NoteShareDialog'
import { NoteViewMenu } from '@/modules/notes/components/NoteViewMenu'
import type { NoteListItem } from '@/modules/notes/models/notes.types'
import { useNoteShareViewModel } from '@/modules/notes/viewmodels/useNoteShareViewModel'
import { useNotesViewModel } from '@/modules/notes/viewmodels/useNotesViewModel'

export function NotesPage() {
  const { t } = useTranslation()
  const vm = useNotesViewModel()
  const { updateContainerWidth, reportCardHeights } = vm
  const shareVm = useNoteShareViewModel(vm.setPendingAccessRequestCount)
  const isCreating = vm.blankNoteGuard.isBusy
  const isSearchingKeyword = vm.isSearching && !vm.isLoading && vm.searchQuery.trim().length > 0
  const sectionRef = useRef<HTMLElement>(null)
  const cardElementsRef = useRef<Map<string, HTMLElement>>(new Map())
  const cardObserverRef = useRef<ResizeObserver | null>(null)

  useEffect(() => {
    const element = sectionRef.current
    if (!element) return undefined
    updateContainerWidth(element.clientWidth)
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width
      if (typeof width === 'number' && width > 0) {
        updateContainerWidth(width)
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [updateContainerWidth])

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver((entries) => {
      const updates: Record<string, number> = {}
      for (const entry of entries) {
        const element = entry.target as HTMLElement
        const noteId = element.dataset.noteId
        if (!noteId) continue
        const measuredHeight = element.getBoundingClientRect().height || entry.contentRect.height
        if (measuredHeight > 0) {
          updates[noteId] = measuredHeight
        }
      }
      if (Object.keys(updates).length > 0) {
        reportCardHeights(updates)
      }
    })
    cardObserverRef.current = observer
    const initialUpdates: Record<string, number> = {}
    cardElementsRef.current.forEach((element, noteId) => {
      observer.observe(element)
      const measuredHeight = element.getBoundingClientRect().height
      if (measuredHeight > 0) {
        initialUpdates[noteId] = measuredHeight
      }
    })
    if (Object.keys(initialUpdates).length > 0) {
      reportCardHeights(initialUpdates)
    }
    return () => {
      observer.disconnect()
      cardObserverRef.current = null
    }
  }, [reportCardHeights])

  const registerNoteCardRef = useCallback((noteId: string, element: HTMLElement | null) => {
    const previous = cardElementsRef.current.get(noteId)
    if (previous === element) return
    if (previous) {
      cardObserverRef.current?.unobserve(previous)
      cardElementsRef.current.delete(noteId)
    }
    if (element) {
      cardElementsRef.current.set(noteId, element)
      cardObserverRef.current?.observe(element)
    }
  }, [])

  const renderCard = (note: NoteListItem) => (
    <NoteCard
      cardRef={(element) => registerNoteCardRef(note.id, element)}
      folderName={vm.folderNameOf(note)}
      isDuplicating={vm.busyNoteId === note.id}
      isSelected={vm.selection.isSelected(note.id)}
      isSelecting={vm.selection.isSelecting}
      key={note.id}
      note={note}
      onDelete={vm.requestMoveToTrash}
      onDuplicate={(noteId) => void vm.duplicateNote(noteId)}
      onMoveToFolder={vm.canOrganize ? (target) => void vm.organizer.openMoveNote(target) : undefined}
      onOpen={vm.openNote}
      onSelect={vm.canOrganize ? vm.selection.select : undefined}
      onShare={(target) => void shareVm.open(target)}
      onTags={(noteId) => void vm.openTagDialog(noteId)}
      onTogglePin={vm.canOrganize ? (target) => void vm.organizer.togglePin(target) : undefined}
      showTags={vm.view !== 'tags'}
    />
  )

  return (
    <div className="flex w-full max-w-none flex-1 flex-col">
      <section aria-labelledby="notes-page-title" className="pb-3" ref={sectionRef}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="min-w-0 truncate text-xl font-black tracking-tight text-palette-900 sm:text-2xl dark:text-white" id="notes-page-title">{t('notes.list.title')}</h1>
          <div className="flex shrink-0 items-center gap-2">
            {vm.selection.isEnabled && vm.notes.length > 0 && (
              <button
                aria-label={t('notes.select.start')}
                aria-pressed={vm.selection.isSelecting}
                className={`inline-flex size-10 min-h-10 items-center justify-center gap-2 rounded-xl border bg-white/80 p-0 text-sm font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-100 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto sm:px-4 sm:py-2 ${vm.selection.isSelecting ? 'border-palette-700 dark:border-palette-200' : 'border-slate-300 dark:border-white/15'}`}
                onClick={vm.selection.isSelecting ? vm.selection.stop : vm.selection.start}
                title={t('notes.select.start')}
                type="button"
              >
                <NoteActionIcon name="select" />
                <span className="hidden sm:inline">{t('notes.select.start')}</span>
              </button>
            )}
            <button aria-label={t('notes.list.trash')} className="inline-flex size-10 min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/80 p-0 text-sm font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto sm:px-4 sm:py-2" onClick={vm.openTrash} type="button">
              <NoteActionIcon name="trash" />
              <span className="hidden sm:inline">{t('notes.list.trash')}</span>
            </button>
            <button aria-label={t(isCreating ? 'notes.list.creatingAria' : 'notes.list.create')} className="inline-flex size-10 min-h-10 items-center justify-center gap-2 rounded-xl bg-palette-900 p-0 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 sm:w-auto sm:px-4 sm:py-2" disabled={isCreating || vm.isCreateBlocked} onClick={vm.createNote} title={vm.isReadOnlyFolder ? t('notes.folderShare.readOnlyFolder') : undefined} type="button">
              <Icon className="size-4 shrink-0" name="plus" />
              <span className="hidden sm:inline">{t(isCreating ? 'notes.list.creating' : 'notes.list.create')}</span>
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            {isSearchingKeyword
              ? <span aria-hidden="true" className="absolute left-3 top-1/2 size-4.5 -mt-2.25 animate-spin rounded-full border-2 border-palette-200 border-t-palette-900 dark:border-white/20 dark:border-t-palette-200" />
              : <NoteActionIcon className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-500 dark:text-slate-300" name="search" />}
            <span aria-live="polite" className="sr-only">{isSearchingKeyword ? t('notes.list.searching') : ''}</span>
            <input aria-label={t('notes.list.searchAria')} className="min-h-10 w-full rounded-xl border border-palette-200/80 bg-white/75 py-2 pl-10 pr-10 text-sm text-palette-900 outline-none transition focus:border-palette-700 dark:border-white/15 dark:bg-[#0b1424]/90 dark:text-white" maxLength={100} onChange={(event) => vm.updateSearchQuery(event.target.value)} placeholder={t('notes.list.searchPlaceholder')} value={vm.searchQuery} />
            {vm.searchQuery && <button aria-label={t('notes.list.clearSearchAria')} className="absolute right-0 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-slate-500" onClick={() => vm.updateSearchQuery('')} type="button"><NoteActionIcon name="close" /></button>}
          </div>
          <NoteTagFilterDropdown onClear={vm.clearTagFilters} onToggle={vm.toggleFilterTag} selectedTagIds={vm.filterTagIds} tags={vm.availableTags} />
          {!vm.isLoading && !vm.loadFailed && (
            <NoteViewMenu
              defaultView={vm.defaultView}
              isSavingDefault={vm.isSavingDefaultView}
              onSelect={vm.selectView}
              onSetDefault={() => void vm.saveDefaultView()}
              view={vm.view}
              views={vm.availableViews}
            />
          )}
        </div>

        {vm.isLoading ? (
          <div
            aria-label={t('notes.list.loadingAria')}
            aria-live="polite"
            className="mt-3.5 flex min-h-[16rem] flex-col items-center justify-center gap-3 rounded-2xl border border-palette-200/60 bg-white/50 px-4 py-12 text-center dark:border-white/10 dark:bg-white/[0.03]"
            role="status"
          >
            <span
              aria-hidden="true"
              className="size-9 animate-spin rounded-full border-3 border-palette-200 border-t-palette-900 dark:border-white/15 dark:border-t-palette-200"
            />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              {t('notes.list.loadingLabel')}
            </p>
          </div>
        ) : vm.loadFailed ? (
          <div className="mt-3.5 flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-4 py-8 text-center dark:border-red-400/20 dark:bg-red-950/20">
            <Icon className="size-9 text-red-600 dark:text-red-300" name="error" />
            <h3 className="mt-3 text-base font-extrabold text-palette-900 dark:text-white">{t('notes.list.loadFailedTitle')}</h3>
            <button className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10" onClick={() => void vm.retry()} type="button">{t('notes.editor.retry')}</button>
          </div>
        ) : vm.notes.length === 0 && !vm.isBrowsingFolders ? (
          <div className="mt-3.5 flex flex-col items-center justify-center px-4 py-10 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-palette-100 text-palette-700 dark:bg-white/10 dark:text-palette-200">
              <Icon className="size-7" name="notes" />
            </span>
            <h3 className="mt-3 text-base font-extrabold text-palette-900 dark:text-white">{t(vm.hasSearchFilters ? 'notes.list.emptyFiltered' : 'notes.list.emptyAll')}</h3>
          </div>
        ) : (
          <>
            {vm.isBrowsingFolders && (
              <NoteFolderBrowser currentFolderId={vm.currentFolderId} notes={vm.notes} onOpenFolder={vm.openFolder} onSortChange={vm.setFolderSort} organizer={vm.organizer} sort={vm.folderSort} />
            )}
            {vm.view === 'tags' ? (
              <NoteTagGroups cardHeights={vm.cardHeights} columnCount={vm.columnCount} renderCard={renderCard} state={vm.tagView} />
            ) : (
              <div className="mt-3.5 space-y-4">
                {vm.sections.map((section) => (
                  <section aria-label={section.title} key={section.key}>
                    {section.title && <h2 className="mb-2 text-xs font-extrabold tracking-wide text-slate-600 uppercase dark:text-slate-300">{section.title}</h2>}
                    <NoteMasonry cardHeights={vm.cardHeights} columnCount={vm.columnCount} notes={section.notes} renderCard={renderCard} />
                  </section>
                ))}
              </div>
            )}
            {vm.isBrowsingFolders && vm.isCurrentFolderEmpty && (
              <p className="px-4 py-10 text-center text-sm font-semibold text-slate-600 dark:text-slate-300">
                {t(vm.currentFolderId ? 'notes.folders.empty' : 'notes.folders.emptyRoot')}
              </p>
            )}
          </>
        )}
      </section>

      {vm.selection.isSelecting && (
        <NoteSelectionBar
          onMove={() => void vm.organizer.openMoveNotes(vm.selection.selectedNotes)}
          onTrash={vm.requestTrashSelected}
          selection={vm.selection}
        />
      )}

      {vm.noteToTrash && (
        <NoteConfirmDialog
          confirmLabel={t('notes.editor.deleteConfirm')}
          description={vm.noteToTrash.access.role === 'owner'
            ? t('notes.editor.deleteDescription')
            : t('notes.folderShare.trashDescription', { owner: vm.noteToTrash.owner?.fullName ?? t('notes.editor.roleOwner') })}
          icon={<NoteActionIcon name="trash" />}
          isBusy={vm.busyNoteId === vm.noteToTrash.id}
          onCancel={vm.cancelMoveToTrash}
          onConfirm={() => void vm.moveToTrash()}
          title={t('notes.editor.deleteTitle')}
        />
      )}

      {vm.bulkTrash && (
        <NoteConfirmDialog
          confirmLabel={t('notes.editor.deleteConfirm')}
          description={[
            t('notes.select.trashDescription'),
            vm.bulkTrash.skippedCount > 0 ? t('notes.select.trashSkipShared', { count: vm.bulkTrash.skippedCount }) : '',
          ].filter(Boolean).join(' ')}
          icon={<NoteActionIcon name="trash" />}
          isBusy={vm.isTrashingMany}
          onCancel={vm.cancelTrashSelected}
          onConfirm={() => void vm.trashSelected()}
          title={t('notes.select.trashTitle', { count: vm.bulkTrash.noteIds.length })}
        />
      )}
      <BlankNoteDialog guard={vm.blankNoteGuard} />

      {vm.activeTagNoteId && (
        <NoteTagDialog
          availableTags={vm.availableTags}
          color={vm.tagColor}
          fieldError={vm.tagFieldError}
          isCreating={vm.isCreatingTag}
          isDeleting={vm.isDeletingTag}
          isLoading={vm.isLoadingTags}
          isSaving={vm.isSavingTags}
          editingTagId={vm.editingTagId}
          tagPendingDelete={vm.tagPendingDelete}
          name={vm.tagName}
          onCancel={vm.closeTagDialog}
          onColorChange={vm.updateTagColor}
          onCreate={() => void vm.createTag()}
          onCancelEdit={vm.cancelEditTag}
          onStartEdit={vm.startEditTag}
          onRequestDelete={vm.requestDeleteTag}
          onCancelDelete={vm.cancelDeleteTag}
          onConfirmDelete={() => void vm.deletePersonalTag()}
          onNameChange={vm.updateTagName}
          onSave={() => void vm.saveTags()}
          onToggle={vm.toggleSelectedTag}
          selectedTagIds={vm.selectedTagIds}
        />
      )}
      <NoteOrganizerDialogs vm={vm.organizer} />
      <NoteShareDialog vm={shareVm} />
    </div>
  )
}
