import { useCallback, useEffect, useRef } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import {
  getNoteBackgroundOption,
  NOTE_DEFAULT_TITLE,
  resolveNoteDisplayTitle,
} from '@/modules/notes/config/notes.config'
import { shareButtonLabel } from '@/modules/notes/models/noteAccessRequests'
import { formatNoteCardTimestamp } from '@/modules/notes/models/noteLayout'
import { NotePreview } from '@/modules/notes/components/NotePreview'
import { NoteAccessRequestBadge } from '@/modules/notes/components/NoteAccessRequestBadge'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteActionsMenu } from '@/modules/notes/components/NoteActionsMenu'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import { NoteTagChips } from '@/modules/notes/components/NoteTagChips'
import { NoteTagDialog } from '@/modules/notes/components/NoteTagDialog'
import { NoteTagFilterDropdown } from '@/modules/notes/components/NoteTagFilterDropdown'
import { NoteShareDialog } from '@/modules/notes/components/NoteShareDialog'
import { useNoteShareViewModel } from '@/modules/notes/viewmodels/useNoteShareViewModel'
import { useNotesViewModel } from '@/modules/notes/viewmodels/useNotesViewModel'

export function NotesPage() {
  const { language, t } = useTranslation()
  const vm = useNotesViewModel()
  const { updateContainerWidth, reportCardHeights } = vm
  const shareVm = useNoteShareViewModel(vm.setPendingAccessRequestCount)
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

  return (
    <div className="w-full max-w-none space-y-3">
      <section aria-labelledby="notes-page-title" ref={sectionRef}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="min-w-0 truncate text-xl font-black tracking-tight text-palette-900 sm:text-2xl dark:text-white" id="notes-page-title">{t('notes.list.title')}</h1>
          <div className="flex shrink-0 items-center gap-2">
            <button aria-label={t('notes.list.trash')} className="inline-flex size-10 min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/80 p-0 text-sm font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto sm:px-4 sm:py-2" onClick={vm.openTrash} type="button">
              <NoteActionIcon name="trash" />
              <span className="hidden sm:inline">{t('notes.list.trash')}</span>
            </button>
            <button aria-label={t(vm.isCreating ? 'notes.list.creatingAria' : 'notes.list.create')} className="inline-flex size-10 min-h-10 items-center justify-center gap-2 rounded-xl bg-palette-900 p-0 text-sm font-semibold whitespace-nowrap text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 sm:w-auto sm:px-4 sm:py-2" disabled={vm.isCreating} onClick={() => void vm.createNote()} type="button">
              <Icon className="size-4 shrink-0" name="plus" />
              <span className="hidden sm:inline">{t(vm.isCreating ? 'notes.list.creating' : 'notes.list.create')}</span>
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
        ) : vm.notes.length === 0 ? (
          <div className="mt-3.5 flex flex-col items-center justify-center px-4 py-10 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-palette-100 text-palette-700 dark:bg-white/10 dark:text-palette-200">
              <Icon className="size-7" name="notes" />
            </span>
            <h3 className="mt-3 text-base font-extrabold text-palette-900 dark:text-white">{t(vm.hasSearchFilters ? 'notes.list.emptyFiltered' : 'notes.list.emptyAll')}</h3>
          </div>
        ) : (
          <div
            className="mt-3.5 grid items-start gap-2.5"
            style={{ gridTemplateColumns: `repeat(${vm.columnCount}, minmax(0, 1fr))` }}
          >
            {vm.noteColumns.map((column, columnIndex) => (
              <div className="flex min-w-0 flex-col gap-2.5" key={`note-column-${columnIndex}`}>
                {column.map((note) => {
                  const timestamp = formatNoteCardTimestamp(note.updatedAt, undefined, language)
                  const isUntitled = !note.title || note.title === NOTE_DEFAULT_TITLE
                  const displayTitle = resolveNoteDisplayTitle(note.title, t('notes.editor.titlePlaceholder'))
                  return (
                    <article
                      aria-label={t('notes.list.openNoteAria', { title: displayTitle })}
                      className={`relative w-full rounded-2xl border border-palette-200/80 p-2.5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-palette-500/50 hover:shadow-md focus-within:z-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 sm:p-3 dark:border-white/10 ${getNoteBackgroundOption(note.background).cardClass}`}
                      data-note-id={note.id}
                      key={note.id}
                      onClick={() => vm.openNote(note.id)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          vm.openNote(note.id)
                        }
                      }}
                      ref={(element) => registerNoteCardRef(note.id, element)}
                      role="button"
                      tabIndex={0}
                    >
                      <span className={`line-clamp-2 text-sm font-bold text-palette-900 dark:text-white ${isUntitled ? 'opacity-70' : ''}`}>{displayTitle}</span>
                      <div className="mt-1.5 text-xs leading-5 text-slate-700 sm:text-sm dark:text-slate-200">
                        {note.preview ? <NotePreview content={note.contentPreview} /> : <span className="italic opacity-60">{t('notes.list.noContent')}</span>}
                      </div>
                      {note.tags.length > 0 && (
                        <div className="mt-2.5">
                          <NoteTagChips compact tags={note.tags} />
                        </div>
                      )}
                      <div className="mt-2 flex min-w-0 items-center justify-between gap-1">
                        <time
                          className="min-w-0 truncate text-[11px] font-semibold text-slate-500 dark:text-slate-300"
                          dateTime={note.updatedAt}
                          title={timestamp.tooltip}
                        >
                          <span className="sm:hidden">{timestamp.compact}</span>
                          <span className="hidden sm:inline">{timestamp.full}</span>
                        </time>
                        <div className="flex shrink-0 items-center gap-0.5">
                          {note.access.isSharedWithMe && (
                            <button
                              aria-label={
                                note.owner
                                  ? t('notes.list.ownerShort', { name: note.owner.fullName })
                                  : t('notes.list.sharedWithYou')
                              }
                              className="note-more-button !size-7 !p-1 text-palette-700 dark:text-palette-200"
                              onClick={(event) => { event.stopPropagation(); void shareVm.open(note) }}
                              title={
                                note.owner
                                  ? t('notes.list.ownerWithUser', { name: note.owner.fullName, username: note.owner.username })
                                  : t('notes.list.sharedWithYou')
                              }
                              type="button"
                            >
                              <NoteActionIcon className="size-4" name="users" />
                            </button>
                          )}
                          <button
                            aria-label={shareButtonLabel(note.pendingAccessRequestCount, t)}
                            className="note-more-button relative !size-7 !p-1"
                            onClick={(event) => { event.stopPropagation(); void shareVm.open(note) }}
                            title={t('notes.editor.shareAria')}
                            type="button"
                          >
                            <NoteActionIcon className="size-4" name="share" />
                            <NoteAccessRequestBadge count={note.pendingAccessRequestCount} />
                          </button>
                          <NoteActionsMenu
                            compact
                            isDuplicating={vm.busyNoteId === note.id}
                            onDelete={note.access.role === 'owner' ? () => vm.requestMoveToTrash(note) : undefined}
                            onDuplicate={() => void vm.duplicateNote(note.id)}
                            onTags={() => void vm.openTagDialog(note.id)}
                          />
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </section>

      {vm.noteToTrash && (
        <NoteConfirmDialog
          confirmLabel={t('notes.editor.deleteConfirm')}
          description={t('notes.editor.deleteDescription')}
          icon={<NoteActionIcon name="trash" />}
          isBusy={vm.busyNoteId === vm.noteToTrash.id}
          onCancel={vm.cancelMoveToTrash}
          onConfirm={() => void vm.moveToTrash()}
          title={t('notes.editor.deleteTitle')}
        />
      )}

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
      <NoteShareDialog vm={shareVm} />
    </div>
  )
}
