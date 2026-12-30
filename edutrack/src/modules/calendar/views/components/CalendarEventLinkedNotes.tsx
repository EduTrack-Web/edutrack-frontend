import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'

import {
  useCalendarEventLinkedNotes,
  type CalendarEventLinkedNotesController,
  type DisplayLinkedNote,
} from '@/modules/calendar/viewmodels/useCalendarEventLinkedNotes'
import { coversOneDay, describeOccurrences, noteFromEventQuery, rangesOfScope } from '@/modules/calendar/models/linkedOccurrences'
import {
  useCalendarEventLinkedFolders,
  type CalendarEventLinkedFoldersController,
} from '@/modules/calendar/viewmodels/useCalendarEventLinkedFolders'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { CalendarEventLinkedFolders } from '@/modules/calendar/views/components/CalendarEventLinkedFolders'
import { EventLinkChoices, EventLinkPicker } from '@/modules/calendar/views/components/EventLinkPicker'
import { EventLinkRow } from '@/modules/calendar/views/components/EventLinkRow'
import { RecurrenceScopeModal } from '@/modules/calendar/views/components/RecurrenceScopeModal'
import { BlankNoteDialog } from '@/modules/notes/components/BlankNoteDialog'
import { resolveNoteDisplayTitle } from '@/modules/notes/config/notes.config'
import type { NoteEventSharePermission, NoteLinkScope } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { useBlankNoteGuard } from '@/modules/notes/viewmodels/useBlankNoteGuard'
import { ApiError } from '@/shared/api/httpClient'
import { Icon } from '@/shared/components/Icon'
import { useToast } from '@/shared/viewmodels/useToast'

type PendingLeaveTarget = { type: 'open'; path: string }

interface CalendarEventLinkedNotesBaseProps {
  eventId: string
  canCreateNote?: boolean
  compact?: boolean
  confirmBeforeLeave?: boolean
  onSaveAndCreateNote?: () => Promise<string | null>
}

interface CalendarEventLinkedNotesProps extends CalendarEventLinkedNotesBaseProps {
  controller?: CalendarEventLinkedNotesController
  folderController?: CalendarEventLinkedFoldersController
  occurrence?: string | undefined
  isFirstOccurrence?: boolean | undefined
}

interface ScopeQuestion {
  title: string
  remove: (scope?: NoteLinkScope) => void
}

function CalendarEventLinkedNotesView({
  vm,
  folders,
  eventId,
  canCreateNote = false,
  compact = false,
  confirmBeforeLeave = false,
  onSaveAndCreateNote,
}: CalendarEventLinkedNotesBaseProps & {
  vm: CalendarEventLinkedNotesController
  folders: CalendarEventLinkedFoldersController
}) {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [isCreating, setIsCreating] = useState(false)
  const blankNoteGuard = useBlankNoteGuard()
  const isPreparingNote = isCreating || blankNoteGuard.isBusy
  const [isExpanded, setIsExpanded] = useState(!compact || vm.rows.length > 0)
  const [isActionMenuOpen, setActionMenuOpen] = useState(false)
  const [pendingLeave, setPendingLeave] = useState<PendingLeaveTarget | null>(null)
  const [isCreatePromptOpen, setCreatePromptOpen] = useState(false)
  const [newNotePermission, setNewNotePermission] = useState<NoteEventSharePermission>('view')
  const [newNoteScope, setNewNoteScope] = useState<NoteLinkScope>('this')
  const [scopeQuestion, setScopeQuestion] = useState<ScopeQuestion | null>(null)
  const menuContainerRef = useRef<HTMLDivElement>(null)
  const { occurrence } = vm
  const returnQuery = noteFromEventQuery(eventId, occurrence)
  const mustSaveFirst = Boolean(onSaveAndCreateNote) && (!eventId || confirmBeforeLeave)

  const detailOf = (link: DisplayLinkedNote): string | undefined => {
    const ranges = link.scope && occurrence ? rangesOfScope(link.scope, occurrence) : link.occurrences
    return occurrence && ranges ? describeOccurrences(ranges, t, locale) : undefined
  }

  const askScope = (link: DisplayLinkedNote, remove: (scope?: NoteLinkScope) => void) => {
    if (!occurrence || coversOneDay(link.occurrences)) remove()
    else setScopeQuestion({ title: link.title, remove })
  }

  useEffect(() => {
    if (!isActionMenuOpen) return
    const handlePointerDown = (event: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target as Node)) {
        setActionMenuOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActionMenuOpen(false)
    }
    window.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isActionMenuOpen])

  useEffect(() => {
    if (!vm.picker.isOpen && !folders.picker.isOpen && !pendingLeave && !isCreatePromptOpen && !scopeQuestion) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (scopeQuestion) {
        setScopeQuestion(null)
        return
      }
      if (isCreatePromptOpen && !isCreating) {
        setCreatePromptOpen(false)
        return
      }
      if (pendingLeave) {
        setPendingLeave(null)
        return
      }
      if (vm.picker.isOpen) vm.picker.close()
      if (folders.picker.isOpen) folders.picker.close()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [folders, isCreatePromptOpen, isCreating, pendingLeave, scopeQuestion, vm])

  const executeCreateNote = async (permission: NoteEventSharePermission, blankNoteId?: string) => {
    if (isCreating) return
    setIsCreating(true)
    try {
      let targetEventId = eventId
      if (onSaveAndCreateNote && mustSaveFirst) {
        const savedId = await onSaveAndCreateNote()
        if (!savedId) {
          setCreatePromptOpen(false)
          setIsCreating(false)
          return
        }
        targetEventId = savedId
      }
      if (!targetEventId) {
        setIsCreating(false)
        return
      }
      const target = occurrence ? { scope: newNoteScope, occurrence } : undefined
      let noteId = blankNoteId
      if (noteId) {
        await notesApi.linkEvent(noteId, targetEventId, permission, target).catch((error: unknown) => {
          if (!(error instanceof ApiError && error.status === 409)) throw error
        })
      } else {
        noteId = (await notesApi.createLinkedNote(targetEventId, permission, target)).data.note.id
      }
      setCreatePromptOpen(false)
      navigate(`/notes/${noteId}${noteFromEventQuery(targetEventId, occurrence)}`)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.events.loadError'), 'error')
      setIsCreating(false)
    }
  }

  const requestCreateNote = (permission: NoteEventSharePermission) => blankNoteGuard.request({
    create: () => executeCreateNote(permission),
    reuse: (noteId) => executeCreateNote(permission, noteId),
  })

  const openPath = (path: string) => {
    if (!eventId || confirmBeforeLeave) {
      setPendingLeave({ type: 'open', path })
      return
    }
    navigate(path)
  }

  const handleOpenNote = (noteId: string) => openPath(`/notes/${noteId}${returnQuery}`)

  const handleCreateNoteClick = () => {
    setActionMenuOpen(false)
    setNewNotePermission('view')
    setNewNoteScope('this')
    if (mustSaveFirst || occurrence) {
      setCreatePromptOpen(true)
      return
    }
    void requestCreateNote('view')
  }

  const handleChooseExistingClick = () => {
    setActionMenuOpen(false)
    vm.picker.open()
  }

  const handleChooseFolderClick = () => {
    setActionMenuOpen(false)
    folders.picker.open()
  }

  const confirmLeaveNavigation = () => {
    const target = pendingLeave
    setPendingLeave(null)
    if (!target) return
    navigate(target.path)
  }

  const renderContent = () => {
    if (vm.isLoading) {
      return <p className="text-xs text-slate-500">…</p>
    }
    if (vm.hasError) {
      return (
        <div className="flex flex-wrap items-center gap-2 text-xs text-rose-600" role="alert">
          <span>{t('notes.events.loadError')}</span>
          <button
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
            onClick={() => vm.retry()}
            type="button"
          >
            {t('notes.events.retry')}
          </button>
        </div>
      )
    }
    if (vm.rows.length === 0) {
      return <p className="text-xs text-slate-400 dark:text-slate-400">{t('notes.events.notesEmpty')}</p>
    }
    return vm.rows.map((note) => {
      const displayTitle = resolveNoteDisplayTitle(note.title, t('notes.editor.titlePlaceholder'))
      return (
        <EventLinkRow
          canChangePermission={canCreateNote && Boolean(note.canManageEventPermission)}
          canRemove={vm.staged && canCreateNote}
          detail={detailOf(note)}
          key={note.id}
          link={note}
          onOpen={() => handleOpenNote(note.id)}
          onPermissionChange={(permission) => void vm.changePermission(note.id, permission)}
          onRemove={() => {
            if (note.isPendingAdd) vm.stageRemove(note.id)
            else askScope({ ...note, title: displayTitle }, (scope) => vm.stageRemove(note.id, scope))
          }}
          onUndo={() => vm.undoRemove(note.id)}
          openLabel={`${t('notes.events.openNote')}: ${displayTitle}`}
          removeLabel={`${t('notes.events.removeLink')}: ${displayTitle}`}
          roleLabel={t(note.canEdit ? 'notes.events.editNote' : 'notes.events.viewNote')}
          title={displayTitle}
        />
      )
    })
  }

  const createPromptTitle = t(mustSaveFirst ? 'notes.events.confirmSaveAndCreateTitle' : 'notes.events.createNewNote')
  const countBadge = vm.isLoading ? '…' : vm.hasError ? '!' : vm.rows.filter((note) => !note.isPendingRemoval).length

  const actionMenu = canCreateNote && (
    <div className="relative shrink-0" ref={menuContainerRef}>
      <button
        aria-expanded={isActionMenuOpen}
        aria-haspopup="menu"
        aria-label={t('notes.events.createNote')}
        className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
        disabled={isPreparingNote}
        onClick={() => setActionMenuOpen((open) => !open)}
        type="button"
      >
        <Icon className="size-3.5 shrink-0 text-slate-500 dark:text-slate-300" name="plus" />
        <span>{t('notes.events.createNote')}</span>
      </button>

      {isActionMenuOpen && (
        <div
          className="absolute right-0 bottom-full z-40 mb-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#021024]"
          role="menu"
        >
          <button
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
            onClick={handleCreateNoteClick}
            role="menuitem"
            type="button"
          >
            <Icon className="size-3.5 shrink-0 text-slate-400" name="plus" />
            <span>{t('notes.events.createNewNote')}</span>
          </button>
          <button
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
            onClick={handleChooseExistingClick}
            role="menuitem"
            type="button"
          >
            <Icon className="size-3.5 shrink-0 text-slate-400" name="link" />
            <span>{t('notes.events.chooseExistingNote')}</span>
          </button>
          <button
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
            onClick={handleChooseFolderClick}
            role="menuitem"
            type="button"
          >
            <Icon className="size-3.5 shrink-0 text-slate-400" name="book" />
            <span>{t('notes.events.chooseFolder')}</span>
          </button>
        </div>
      )}
    </div>
  )

  return (
    <section
      aria-label={t('notes.events.notesTitle')}
      className={compact ? 'flex items-start gap-3' : 'min-w-0 border-t border-slate-200 pt-3 dark:border-white/10'}
      data-note-link-section
    >
      {compact && (
        <span className="mt-1 grid size-8 shrink-0 place-items-center text-slate-400">
          <Icon className="size-4.5" name="notes" />
        </span>
      )}

      <div
        className={
          compact
            ? 'min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-white/10 dark:bg-white/5'
            : 'min-w-0'
        }
      >
        <div className="flex min-w-0 items-center justify-between gap-2">
          {compact ? (
            <button
              aria-expanded={isExpanded}
              className="flex min-h-8 min-w-0 flex-1 items-center gap-2 rounded-lg text-left text-xs font-medium text-slate-800 transition-colors hover:text-slate-950 dark:text-white"
              onClick={() => setIsExpanded((value) => !value)}
              type="button"
            >
              <span className="min-w-0 truncate">{t('notes.events.notesTitle')}</span>
              <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                {countBadge}
              </span>
              <Icon
                className={`size-3.5 shrink-0 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                name="chevronDown"
              />
            </button>
          ) : (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Icon className="size-4 shrink-0 text-slate-400" name="notes" />
              <h3 className="min-w-0 truncate text-xs font-semibold text-slate-800 dark:text-white">
                {t('notes.events.notesTitle')}
              </h3>
              <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                {countBadge}
              </span>
            </div>
          )}

          {actionMenu}
        </div>

        {isExpanded && (
          <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto pr-1">
            {renderContent()}
          </div>
        )}
        <CalendarEventLinkedFolders
          canManage={canCreateNote}
          detailOf={detailOf}
          onAskScope={askScope}
          onOpen={openPath}
          vm={folders}
        />
      </div>

      {vm.picker.isOpen && (
        <EventLinkPicker
          choices={{
            permission: vm.picker.permission,
            onPermissionChange: vm.picker.setPermission,
            scope: occurrence ? vm.picker.scope : undefined,
            onScopeChange: vm.picker.setScope,
            isFirstOccurrence: vm.isFirstOccurrence,
          }}
          confirmLabel={t('notes.events.confirmLinkNote')}
          emptyText={t('notes.events.noLinkableNotes')}
          isLoading={vm.picker.isLoading}
          items={vm.picker.candidates.map((note) => ({
            id: note.id,
            title: resolveNoteDisplayTitle(note.title, t('notes.editor.titlePlaceholder')),
            detail: note.preview,
          }))}
          onClose={vm.picker.close}
          onConfirm={() => {
            if (vm.picker.confirm()) setIsExpanded(true)
          }}
          onQueryChange={vm.picker.setQuery}
          onToggle={vm.picker.toggle}
          query={vm.picker.query}
          searchLabel={t('notes.events.searchNotes')}
          searchPlaceholder={t('notes.events.searchNotesPlaceholder')}
          selectedIds={vm.picker.selectedIds}
          title={t('notes.events.chooseExistingNote')}
        />
      )}

      {folders.picker.isOpen && (
        <EventLinkPicker
          choices={{
            permission: folders.picker.permission,
            onPermissionChange: folders.picker.setPermission,
            scope: folders.occurrence ? folders.picker.scope : undefined,
            onScopeChange: folders.picker.setScope,
            isFirstOccurrence: folders.isFirstOccurrence,
          }}
          confirmLabel={t('notes.events.confirmLinkFolder')}
          emptyText={t('notes.events.noLinkableFolders')}
          isLoading={folders.picker.isLoading}
          items={folders.picker.candidates.map(({ id, title, parents }) => ({ id, title, detail: parents }))}
          onClose={folders.picker.close}
          onConfirm={folders.picker.confirm}
          onQueryChange={folders.picker.setQuery}
          onToggle={folders.picker.toggle}
          query={folders.picker.query}
          searchLabel={t('notes.events.searchFolders')}
          searchPlaceholder={t('notes.events.searchFoldersPlaceholder')}
          selectedIds={folders.picker.selectedIds}
          title={t('notes.events.chooseFolder')}
        />
      )}

      {scopeQuestion && occurrence && createPortal(
        <RecurrenceScopeModal
          action="unlink"
          entryType="event"
          isFirstOccurrence={vm.isFirstOccurrence}
          isOpen
          onCancel={() => setScopeQuestion(null)}
          onConfirm={(scope) => {
            scopeQuestion.remove(scope)
            setScopeQuestion(null)
          }}
          targetDate={new Date(occurrence)}
          title={scopeQuestion.title}
        />,
        document.body,
      )}

      {isCreatePromptOpen && (
        <div
          className="fixed inset-0 z-60 grid place-items-center bg-slate-900/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isCreating) setCreatePromptOpen(false)
          }}
          role="presentation"
        >
          <section
            aria-label={createPromptTitle}
            aria-modal="true"
            className="w-full max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-[#021024]"
            role="dialog"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {createPromptTitle}
            </h3>
            {mustSaveFirst && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {t('notes.events.confirmSaveAndCreateDescription')}
              </p>
            )}
            <EventLinkChoices
              disabled={isPreparingNote}
              isFirstOccurrence={vm.isFirstOccurrence}
              onPermissionChange={setNewNotePermission}
              onScopeChange={setNewNoteScope}
              permission={newNotePermission}
              scope={occurrence ? newNoteScope : undefined}
            />
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                disabled={isPreparingNote}
                onClick={() => setCreatePromptOpen(false)}
                type="button"
              >
                {t('notes.events.cancel')}
              </button>
              <button
                className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50"
                disabled={isPreparingNote}
                onClick={() => void requestCreateNote(newNotePermission)}
                type="button"
              >
                {t(mustSaveFirst ? 'notes.events.saveAndCreateNote' : 'notes.events.createNewNote')}
              </button>
            </div>
          </section>
        </div>
      )}

      <BlankNoteDialog guard={blankNoteGuard} />

      {pendingLeave && (
        <div
          className="fixed inset-0 z-60 grid place-items-center bg-slate-900/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setPendingLeave(null)
          }}
          role="presentation"
        >
          <section
            aria-label={t('notes.events.confirmLeaveTitle')}
            aria-modal="true"
            className="w-full max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-[#021024]"
            role="dialog"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('notes.events.confirmLeaveTitle')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {t('notes.events.leaveEventForm')}
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                onClick={() => setPendingLeave(null)}
                type="button"
              >
                {t('notes.events.cancel')}
              </button>
              <button
                className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-700"
                onClick={confirmLeaveNavigation}
                type="button"
              >
                {t('notes.events.confirmUnlink')}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

function StandaloneCalendarEventLinkedNotes({
  occurrence,
  isFirstOccurrence,
  ...props
}: CalendarEventLinkedNotesProps) {
  const vm = useCalendarEventLinkedNotes(props.eventId, { occurrence, isFirstOccurrence })
  const folders = useCalendarEventLinkedFolders(props.eventId, { occurrence, isFirstOccurrence })
  return <CalendarEventLinkedNotesView {...props} folders={folders} vm={vm} />
}

export function CalendarEventLinkedNotes({ controller, folderController, ...rest }: CalendarEventLinkedNotesProps) {
  if (controller && folderController) {
    return <CalendarEventLinkedNotesView {...rest} folders={folderController} vm={controller} />
  }
  return <StandaloneCalendarEventLinkedNotes {...rest} />
}
