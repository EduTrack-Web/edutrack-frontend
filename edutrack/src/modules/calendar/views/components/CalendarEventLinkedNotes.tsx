import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  useCalendarEventLinkedNotes,
  type CalendarEventLinkedNotesController,
} from '@/modules/calendar/viewmodels/useCalendarEventLinkedNotes'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { CalendarEventLinkedFolders } from '@/modules/calendar/views/components/CalendarEventLinkedFolders'
import { BlankNoteDialog } from '@/modules/notes/components/BlankNoteDialog'
import { resolveNoteDisplayTitle } from '@/modules/notes/config/notes.config'
import type { NoteEventSharePermission } from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { useBlankNoteGuard } from '@/modules/notes/viewmodels/useBlankNoteGuard'
import { ApiError } from '@/shared/api/httpClient'
import { Icon } from '@/shared/components/Icon'
import { ThemeSelect } from '@/shared/components/ThemeSelect'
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
}

const PERMISSION_OPTIONS = [
  { value: 'none', labelKey: 'notes.events.permNone' },
  { value: 'view', labelKey: 'notes.events.permView' },
  { value: 'comment', labelKey: 'notes.events.permComment' },
  { value: 'edit', labelKey: 'notes.events.permEdit' },
] as const

function CalendarEventLinkedNotesView({
  vm,
  eventId,
  canCreateNote = false,
  compact = false,
  confirmBeforeLeave = false,
  onSaveAndCreateNote,
}: CalendarEventLinkedNotesBaseProps & { vm: CalendarEventLinkedNotesController }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [isCreating, setIsCreating] = useState(false)
  const blankNoteGuard = useBlankNoteGuard()
  const isPreparingNote = isCreating || blankNoteGuard.isBusy
  const [isExpanded, setIsExpanded] = useState(!compact || vm.notes.length > 0)
  const [isActionMenuOpen, setActionMenuOpen] = useState(false)
  const [pendingLeave, setPendingLeave] = useState<PendingLeaveTarget | null>(null)
  const [isCreatePromptOpen, setCreatePromptOpen] = useState(false)
  const [newNotePermission, setNewNotePermission] = useState<NoteEventSharePermission>('view')
  const menuContainerRef = useRef<HTMLDivElement>(null)
  const returnQuery = eventId ? `?returnEventId=${encodeURIComponent(eventId)}` : ''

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
    if (!vm.isPickerOpen && !pendingLeave && !isCreatePromptOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (isCreatePromptOpen && !isCreating) {
        setCreatePromptOpen(false)
        return
      }
      if (pendingLeave) {
        setPendingLeave(null)
        return
      }
      if (vm.isPickerOpen) vm.closePicker()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isCreatePromptOpen, isCreating, pendingLeave, vm])

  const executeCreateNote = async (permission: NoteEventSharePermission, blankNoteId?: string) => {
    if (isCreating) return
    setIsCreating(true)
    try {
      let targetEventId = eventId
      if (onSaveAndCreateNote && (!targetEventId || confirmBeforeLeave)) {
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
      let noteId = blankNoteId
      if (noteId) {
        await notesApi.linkEvent(noteId, targetEventId, permission).catch((error: unknown) => {
          if (!(error instanceof ApiError && error.status === 409)) throw error
        })
      } else {
        noteId = (await notesApi.createLinkedNote(targetEventId, permission)).data.note.id
      }
      setCreatePromptOpen(false)
      navigate(`/notes/${noteId}?returnEventId=${encodeURIComponent(targetEventId)}`)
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
    if (onSaveAndCreateNote && (!eventId || confirmBeforeLeave)) {
      setCreatePromptOpen(true)
      return
    }
    void requestCreateNote('view')
  }

  const handleChooseExistingClick = () => {
    setActionMenuOpen(false)
    vm.openPicker()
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
    if (vm.notes.length === 0) {
      return <p className="text-xs text-slate-400 dark:text-slate-400">{t('notes.events.notesEmpty')}</p>
    }
    return vm.notes.map((note) => {
      const displayTitle = resolveNoteDisplayTitle(note.title, t('notes.editor.titlePlaceholder'))
      return (
      <div
        className={`flex min-h-9 w-full items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-xs transition-colors ${
          note.isPendingRemoval
            ? 'border-rose-200/80 bg-rose-50/60 opacity-75 dark:border-rose-900/40 dark:bg-rose-950/20'
            : 'border-slate-200/80 bg-white dark:border-white/10 dark:bg-white/5'
        }`}
        key={note.id}
      >
        <button
          aria-label={`${t('notes.events.openNote')}: ${displayTitle}`}
          className="flex min-w-0 flex-1 items-center gap-2 text-left hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-blue-300"
          onClick={() => handleOpenNote(note.id)}
          type="button"
        >
          <span
            className={`min-w-0 truncate font-medium ${
              note.isPendingRemoval
                ? 'text-slate-500 line-through dark:text-slate-400'
                : 'text-slate-800 dark:text-white'
            }`}
          >
            {displayTitle}
          </span>
          {note.isPendingAdd && (
            <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              {t('notes.events.pendingAddBadge')}
            </span>
          )}
          {note.isPendingRemoval && (
            <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              {t('notes.events.pendingRemoveBadge')}
            </span>
          )}
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {!note.isPendingRemoval && note.canManageEventPermission && canCreateNote ? (
            <ThemeSelect
              align="right"
              ariaLabel={`${t('notes.events.sharePermissionLabel')}: ${displayTitle}`}
              className="rounded-lg px-2 py-1 text-[11px] font-medium"
              onChange={(value) =>
                void vm.changePermission(note.id, value as NoteEventSharePermission)
              }
              options={PERMISSION_OPTIONS.map((option) => ({
                value: option.value,
                label: t(option.labelKey),
              }))}
              size="compact"
              value={note.effectivePermission}
            />
          ) : (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {note.canEdit ? t('notes.events.editNote') : t('notes.events.viewNote')}
            </span>
          )}

          {vm.staged && canCreateNote && (
            note.isPendingRemoval ? (
              <button
                className="rounded-lg px-2 py-1 text-[11px] font-semibold text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                onClick={() => vm.undoRemoveNote(note.id)}
                type="button"
              >
                {t('notes.events.undoRemove')}
              </button>
            ) : (
              <button
                aria-label={`${t('notes.events.removeLink')}: ${displayTitle}`}
                className="grid size-6 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                onClick={() => vm.stageRemoveNote(note.id)}
                title={t('notes.events.removeLink')}
                type="button"
              >
                <Icon className="size-3.5" name="close" />
              </button>
            )
          )}
        </div>
      </div>
      )
    })
  }

  const countBadge = vm.isLoading ? '…' : vm.hasError ? '!' : vm.activeCount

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
        <CalendarEventLinkedFolders canUnlink={canCreateNote} eventId={eventId} onOpen={openPath} />
      </div>

      {vm.isPickerOpen && (
        <div
          className="fixed inset-0 z-60 grid place-items-center bg-slate-900/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) vm.closePicker()
          }}
          role="presentation"
        >
          <section
            aria-label={t('notes.events.chooseExistingNote')}
            aria-modal="true"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-[#021024]"
            role="dialog"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t('notes.events.chooseExistingNote')}
              </h3>
              <button
                aria-label={t('notes.events.cancel')}
                className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
                disabled={vm.isLinking}
                onClick={vm.closePicker}
                type="button"
              >
                <Icon className="size-4" name="close" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('notes.events.searchNotes')}
                <input
                  className="mt-1 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-hidden transition-all focus:border-blue-600 focus:bg-white dark:focus:bg-[#071c3d] dark:border-white/10 dark:bg-white/5 dark:text-white"
                  onChange={(event) => vm.setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                    }
                  }}
                  placeholder={t('notes.events.searchNotesPlaceholder')}
                  type="text"
                  value={vm.query}
                />
              </label>

              <div className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span>{t('notes.events.sharePermissionLabel')}</span>
                <ThemeSelect
                  align="left"
                  ariaLabel={t('notes.events.sharePermissionLabel')}
                  className="mt-1 min-h-10 w-full px-3 py-2 font-medium"
                  onChange={(value) =>
                    vm.setPickerPermission(value as NoteEventSharePermission)
                  }
                  options={PERMISSION_OPTIONS.map((option) => ({
                    value: option.value,
                    label: t(option.labelKey),
                  }))}
                  size="compact"
                  value={vm.pickerPermission}
                />
              </div>

              <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                {vm.isSearching ? (
                  <p className="py-4 text-center text-xs text-slate-500">…</p>
                ) : vm.candidates.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    {t('notes.events.noLinkableNotes')}
                  </p>
                ) : (
                  vm.candidates.map((note) => {
                    const isSelected = vm.selectedNoteIds.includes(note.id)
                    return (
                      <button
                        aria-pressed={isSelected}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/80 dark:border-blue-400 dark:bg-blue-950/40'
                            : 'border-slate-200/80 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10'
                        }`}
                        key={note.id}
                        onClick={() => vm.toggleNoteSelection(note.id)}
                        type="button"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold text-slate-900 dark:text-white">
                            {resolveNoteDisplayTitle(note.title, t('notes.editor.titlePlaceholder'))}
                          </span>
                          {note.preview && (
                            <span className="line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">
                              {note.preview}
                            </span>
                          )}
                        </div>
                        <span
                          className={`grid size-5 shrink-0 place-items-center rounded-md border text-[11px] transition-colors ${
                            isSelected
                              ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                              : 'border-slate-300 bg-white text-transparent dark:border-white/20 dark:bg-white/5'
                          }`}
                        >
                          <Icon className="size-3" name="check" />
                        </span>
                      </button>
                    )
                  })
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
                  disabled={vm.isLinking}
                  onClick={vm.closePicker}
                  type="button"
                >
                  {t('notes.events.cancel')}
                </button>
                <button
                  className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50"
                  disabled={vm.selectedNoteIds.length === 0 || vm.isLinking || vm.isSearching}
                  onClick={() => {
                    void vm.confirmPickerSelection().then((ok) => {
                      if (ok) setIsExpanded(true)
                    })
                  }}
                  type="button"
                >
                  {vm.selectedNoteIds.length > 0
                    ? `${t('notes.events.confirmLinkNote')} (${vm.selectedNoteIds.length})`
                    : t('notes.events.confirmLinkNote')}
                </button>
              </div>
            </div>
          </section>
        </div>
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
            aria-label={t('notes.events.confirmSaveAndCreateTitle')}
            aria-modal="true"
            className="w-full max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-[#021024]"
            role="dialog"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {t('notes.events.confirmSaveAndCreateTitle')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {t('notes.events.confirmSaveAndCreateDescription')}
            </p>
            <div className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>{t('notes.events.sharePermissionLabel')}</span>
              <ThemeSelect
                align="left"
                ariaLabel={t('notes.events.sharePermissionLabel')}
                className="mt-1 min-h-9 w-full px-3 py-1.5 font-medium"
                disabled={isPreparingNote}
                onChange={(value) =>
                  setNewNotePermission(value as NoteEventSharePermission)
                }
                options={PERMISSION_OPTIONS.map((option) => ({
                  value: option.value,
                  label: t(option.labelKey),
                }))}
                size="compact"
                value={newNotePermission}
              />
            </div>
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
                {t('notes.events.saveAndCreateNote')}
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

function StandaloneCalendarEventLinkedNotes(props: CalendarEventLinkedNotesBaseProps) {
  const vm = useCalendarEventLinkedNotes(props.eventId)
  return <CalendarEventLinkedNotesView {...props} vm={vm} />
}

export function CalendarEventLinkedNotes({
  controller,
  ...rest
}: CalendarEventLinkedNotesProps) {
  if (controller) {
    return <CalendarEventLinkedNotesView {...rest} vm={controller} />
  }
  return <StandaloneCalendarEventLinkedNotes {...rest} />
}
