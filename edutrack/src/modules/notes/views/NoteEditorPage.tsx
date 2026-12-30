import type { Editor } from '@tiptap/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import '@/modules/notes/styles/noteTypography.css'
import { linkedEventPath } from '@/modules/calendar/models/linkedOccurrences'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteAccessRequestBadge } from '@/modules/notes/components/NoteAccessRequestBadge'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteActionsMenu } from '@/modules/notes/components/NoteActionsMenu'
import { NoteCommentsPanel } from '@/modules/notes/components/NoteCommentsPanel'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import { NoteEditor } from '@/modules/notes/components/NoteEditor'
import { NoteEventLinks } from '@/modules/notes/components/NoteEventLinks'
import { NoteMessageAssist } from '@/modules/notes/components/NoteMessageAssist'
import { NoteOrganizerDialogs } from '@/modules/notes/components/NoteOrganizerDialogs'
import { NotePresenceAvatars } from '@/modules/notes/components/NotePresenceAvatars'
import { NoteShareDialog } from '@/modules/notes/components/NoteShareDialog'
import { NoteTagChips } from '@/modules/notes/components/NoteTagChips'
import { NoteTagDialog } from '@/modules/notes/components/NoteTagDialog'
import {
  getNoteBackgroundOption,
  NOTE_BACKGROUND_OPTIONS,
  NOTE_TITLE_MAX_LENGTH,
} from '@/modules/notes/config/notes.config'
import { shareButtonLabel } from '@/modules/notes/models/noteAccessRequests'
import { readNoteMessage } from '@/modules/notes/models/noteFromMessage'
import type { NotePermission } from '@/modules/notes/models/notes.types'
import { useNoteEditorViewModel, type NoteSaveStatus } from '@/modules/notes/viewmodels/useNoteEditorViewModel'
import { useNoteOrganizer } from '@/modules/notes/viewmodels/useNoteOrganizer'
import { useNoteShareViewModel } from '@/modules/notes/viewmodels/useNoteShareViewModel'
import { Icon } from '@/shared/components/Icon'
import { ThemeSelect } from '@/shared/components/ThemeSelect'

const ACCESS_REQUEST_MESSAGE_MAX_LENGTH = 300

export function NoteEditorPage() {
  const vm = useNoteEditorViewModel()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { noteId } = useParams()
  const sourceMessage = readNoteMessage((useLocation() as { state: unknown }).state)
  const titleRef = useRef<HTMLInputElement>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const shareVm = useNoteShareViewModel(vm.setPendingAccessRequestCount)
  const { open: openShareDialog } = shareVm
  const organizer = useNoteOrganizer({ onPlacementChange: vm.applyPlacement })
  const organizedNote = vm.note?.isPinned === undefined ? null : vm.note
  const handledShareLinkRef = useRef(false)
  const [requestedPermission, setRequestedPermission] = useState<NotePermission>('view')
  const [requestMessage, setRequestMessage] = useState('')
  const [noteEditor, setNoteEditor] = useState<Editor | null>(null)
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    vm.hasUnsavedChanges && !vm.isReturningToEvent && currentLocation.pathname !== nextLocation.pathname)
  const leaveAttemptRef = useRef(0)
  const [isLeaveSaving, setIsLeaveSaving] = useState(false)
  const [hasLeaveSaveFailed, setHasLeaveSaveFailed] = useState(false)
  const backgroundOption = getNoteBackgroundOption(vm.background)
  const shouldOpenShare = searchParams.get('share') === '1'

  useEffect(() => {
    if (!shouldOpenShare) {
      handledShareLinkRef.current = false
      return
    }
    if (vm.isLoading || vm.note?.id !== noteId || handledShareLinkRef.current) return
    handledShareLinkRef.current = true
    if (vm.note?.access.canManageAccess) void openShareDialog(vm.note)
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.delete('share')
      return next
    }, { replace: true })
  }, [noteId, openShareDialog, setSearchParams, shouldOpenShare, vm.isLoading, vm.note])

  useEffect(() => {
    if (!vm.isReturningToEvent || !vm.returnEventId) return
    navigate(linkedEventPath(vm.returnEventId, vm.returnOccurrence))
  }, [navigate, vm.isReturningToEvent, vm.returnEventId, vm.returnOccurrence])

  const stayOnNote = useCallback(() => {
    leaveAttemptRef.current += 1
    setIsLeaveSaving(false)
    setHasLeaveSaveFailed(false)
    blocker.reset?.()
  }, [blocker])

  const saveAndLeave = async () => {
    if (hasLeaveSaveFailed) {
      setHasLeaveSaveFailed(false)
      blocker.proceed?.()
      return
    }
    const attempt = ++leaveAttemptRef.current
    setIsLeaveSaving(true)
    const isSaved = await vm.saveBeforeLeave()
    if (leaveAttemptRef.current !== attempt) return
    setIsLeaveSaving(false)
    if (isSaved) blocker.proceed?.()
    else setHasLeaveSaveFailed(true)
  }

  useEffect(() => {
    if (blocker.state !== 'blocked') return undefined
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stayOnNote()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [blocker.state, stayOnNote])

  const isTitleFromMessage = Boolean(sourceMessage && vm.note?.id === noteId && vm.title === sourceMessage.title)
  const hasSelectedTitleRef = useRef(false)
  useEffect(() => {
    if (!isTitleFromMessage || !noteEditor || hasSelectedTitleRef.current) return
    hasSelectedTitleRef.current = true
    titleRef.current?.focus()
    titleRef.current?.select()
  }, [isTitleFromMessage, noteEditor])

  const statusText: Record<NoteSaveStatus, string> = {
    idle: '',
    unsaved: t('notes.editor.statusUnsaved'),
    saving: t('notes.editor.statusSaving'),
    saved: t('notes.editor.statusSaved'),
    offline: t('notes.editor.statusOffline'),
    error: t('notes.editor.statusError'),
  }

  const readOnlyRoleLabel = vm.note?.access.role === 'comment'
    ? t('notes.editor.roleComment')
    : t('notes.editor.roleView')

  if (vm.isLoading) {
    return (
      <div className="w-full max-w-none">
        <div className="content-card h-96 animate-pulse" aria-label={t('notes.editor.loadingAria')} />
      </div>
    )
  }

  if (vm.isAccessDenied) {
    return (
      <section className="content-card mx-auto max-w-2xl p-6 text-center sm:p-8">
        <Icon className="mx-auto size-10 text-amber-600 dark:text-amber-300" name="error" />
        <h1 className="mt-4 text-xl font-extrabold text-palette-900 dark:text-white">
          {vm.hasRequestedAccess ? t('notes.access.pendingTitle') : t('notes.access.deniedTitle')}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {vm.hasRequestedAccess ? t('notes.access.pendingDescription') : t('notes.access.deniedDescription')}
        </p>
        {!vm.hasRequestedAccess && (
          <div className="mx-auto mt-5 max-w-md space-y-3 text-left">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {t('notes.access.permissionLabel')}
              <ThemeSelect<NotePermission>
                ariaLabel={t('notes.access.permissionLabel')}
                className="!mt-1 min-h-10 !rounded-xl !px-3 !py-2"
                disabled={vm.isRequestingAccess}
                onChange={setRequestedPermission}
                options={[
                  { value: 'view', label: t('notes.editor.roleView') },
                  { value: 'comment', label: t('notes.editor.roleComment') },
                  { value: 'edit', label: t('notes.editor.roleEdit') },
                ]}
                size="default"
                value={requestedPermission}
              />
            </div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              <span className="flex items-center justify-between gap-2">
                <span>{t('notes.access.messageLabel')}</span>
                <span className="font-normal text-slate-400">
                  {requestMessage.length}/{ACCESS_REQUEST_MESSAGE_MAX_LENGTH}
                </span>
              </span>
              <textarea
                className="mt-1 min-h-20 w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-palette-700 dark:border-white/15 dark:bg-slate-900 dark:text-white dark:focus:border-palette-200"
                disabled={vm.isRequestingAccess}
                maxLength={ACCESS_REQUEST_MESSAGE_MAX_LENGTH}
                onChange={(event) => setRequestMessage(event.target.value)}
                placeholder={t('notes.access.messagePlaceholder')}
                value={requestMessage}
              />
            </label>
          </div>
        )}
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
            disabled={vm.isRequestingAccess || vm.hasRequestedAccess}
            onClick={() => void vm.requestAccess(requestedPermission, requestMessage)}
            type="button"
          >
            {vm.isRequestingAccess
              ? t('notes.access.requesting')
              : vm.hasRequestedAccess
                ? t('notes.access.requestedDone')
                : t('notes.access.requestAccess')}
          </button>
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10" onClick={vm.goToNotesList} type="button">
            {t('notes.editor.goToList')}
          </button>
        </div>
      </section>
    )
  }

  if (vm.loadError || !vm.content) {
    return (
      <section className="content-card mx-auto max-w-2xl p-6 text-center sm:p-8">
        <Icon className="mx-auto size-10 text-red-600" name="error" />
        <h1 className="mt-4 text-xl font-extrabold text-palette-900 dark:text-white">
          {t('notes.editor.cannotOpenTitle')}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{vm.loadError}</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100" onClick={() => void vm.retry()} type="button">
            {t('notes.editor.retry')}
          </button>
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10" onClick={vm.goToNotesList} type="button">
            {t('notes.editor.goToList')}
          </button>
        </div>
      </section>
    )
  }

  const canEdit = Boolean(vm.note?.access.canEdit)
  const canComment = Boolean(vm.note?.access.canComment)
  const returnLabel = t(canEdit ? 'notes.events.saveAndReturn' : 'notes.events.returnEvent')
  const otherViewers = vm.activeViewers.filter((viewer) => viewer.id !== vm.currentUserId)

  return (
    <div className="w-full max-w-none space-y-2.5">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-palette-200/80 bg-white/70 px-3 py-2 shadow-2xs dark:border-white/10 dark:bg-white/5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            aria-label={vm.returnEventId ? returnLabel : t('notes.editor.backToListAria')}
            className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300/80 bg-white/80 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-palette-900 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-palette-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            onClick={vm.returnEventId && canEdit ? () => void vm.saveAndReturnToEvent() : vm.goToNotes}
            type="button"
          >
            <Icon className="size-4 shrink-0 rotate-180" name="arrowRight" />
            <span className={`whitespace-nowrap ${vm.returnEventId ? '' : 'hidden sm:inline'}`}>
              {vm.returnEventId ? returnLabel : t('notes.editor.backToList')}
            </span>
          </button>
          <span
            aria-live="polite"
            className={`min-w-0 truncate whitespace-nowrap text-xs font-bold ${
              vm.saveStatus === 'error'
                ? 'text-red-600 dark:text-red-300'
                : vm.saveStatus === 'offline'
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-200'
            }`}
          >
            {canEdit ? statusText[vm.saveStatus] : readOnlyRoleLabel}
          </span>
          {canEdit && vm.saveStatus === 'error' && (
            <button
              className="shrink-0 text-xs font-bold text-palette-900 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-palette-200"
              onClick={() => void vm.saveNow()}
              type="button"
            >
              {t('notes.editor.retry')}
            </button>
          )}
          {otherViewers.length > 0 && vm.saveStatus === 'saved' && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>
                {vm.collabSyncedBy
                  ? t('notes.editor.collabSyncedFrom', { name: vm.collabSyncedBy })
                  : t('notes.editor.collabSynced')}
              </span>
            </span>
          )}
        </div>

        <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5">
          <NotePresenceAvatars viewers={otherViewers} />

          {vm.note?.access.isSharedWithMe && (
            <button
              aria-label={
                vm.note.owner
                  ? `${t('notes.editor.ownerPrefix')}: ${vm.note.owner.fullName}`
                  : t('notes.editor.sharedWithYou')
              }
              className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-palette-200/80 bg-white/80 px-2.5 py-1.5 text-xs font-semibold text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-palette-700 dark:border-white/15 dark:bg-white/5 dark:text-palette-200 dark:hover:bg-white/10"
              onClick={() => { if (vm.note) void shareVm.open(vm.note) }}
              title={
                vm.note.owner
                  ? `${t('notes.editor.ownerPrefix')}: ${vm.note.owner.fullName} (@${vm.note.owner.username})`
                  : t('notes.editor.sharedWithYou')
              }
              type="button"
            >
              <NoteActionIcon className="size-4 shrink-0" name="users" />
              {vm.note.owner && (
                <span className="hidden max-w-36 truncate sm:inline">
                  {vm.note.owner.fullName}
                </span>
              )}
            </button>
          )}

          {!canEdit && vm.note && (
            <button
              className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              disabled={vm.isRequestingAccess || vm.hasRequestedAccess}
              onClick={() => void vm.requestAccess('edit')}
              type="button"
            >
              {vm.isRequestingAccess
                ? t('notes.access.requesting')
                : vm.hasRequestedAccess
                  ? t('notes.access.requestedDone')
                  : t('notes.access.requestEdit')}
            </button>
          )}

          {vm.note && (
            <button
              aria-label={shareButtonLabel(vm.note.pendingAccessRequestCount, t)}
              className="relative grid size-9 shrink-0 place-items-center rounded-xl border border-slate-300/80 bg-white/80 text-palette-900 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-palette-700 dark:border-white/15 dark:bg-white/5 dark:text-palette-200 dark:hover:bg-white/10"
              onClick={() => { if (vm.note) void shareVm.open(vm.note) }}
              title={t('notes.editor.shareAria')}
              type="button"
            >
              <NoteActionIcon name="share" />
              <NoteAccessRequestBadge count={vm.note.pendingAccessRequestCount} />
            </button>
          )}

          <NoteActionsMenu
            isDuplicating={vm.isDuplicating}
            isPinned={Boolean(vm.note?.isPinned)}
            onDelete={vm.note?.access.role === 'owner' ? vm.openDeleteDialog : undefined}
            onDuplicate={() => void vm.duplicateNote()}
            onMoveToFolder={organizedNote ? () => void organizer.openMoveNote(organizedNote) : undefined}
            onTags={() => void vm.openTagDialog()}
            onTogglePin={organizedNote ? () => void organizer.togglePin(organizedNote) : undefined}
          />
        </div>
      </header>

      <div className="grid min-w-0 gap-2.5 lg:grid-cols-[minmax(0,1fr)_18.5rem] xl:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <section
          aria-label={t('notes.editor.contentAria')}
          className={`min-w-0 rounded-2xl border border-palette-200/80 p-3 shadow-lg transition-colors sm:p-4 dark:border-white/10 ${backgroundOption.editorClass}`}
        >
          <label className="block" htmlFor="note-title">
            <span className="sr-only">{t('notes.editor.titleLabel')}</span>
            <input
              autoComplete="off"
              className="w-full border-0 border-b border-palette-900/15 bg-transparent px-1 pb-2 text-lg font-bold text-palette-900 outline-none transition-opacity placeholder:text-palette-900/70 sm:text-xl dark:border-white/15 dark:text-white dark:placeholder:text-white/70"
              id="note-title"
              maxLength={NOTE_TITLE_MAX_LENGTH}
              onChange={(event) => vm.updateTitle(event.target.value)}
              placeholder={t('notes.editor.titlePlaceholder')}
              readOnly={!canEdit}
              ref={titleRef}
              value={vm.title}
            />
          </label>
          {sourceMessage && canEdit && (
            <NoteMessageAssist editor={noteEditor} key={noteId} onUseTitle={vm.updateTitle} source={sourceMessage} title={vm.title} />
          )}
          {vm.noteTags.length > 0 && (
            <div className="mt-2.5">
              <NoteTagChips onRemove={(tagId) => void vm.removeTag(tagId)} tags={vm.noteTags} />
            </div>
          )}
          <div className="mt-3">
            <NoteEditor
              key={`${vm.note?.id}:${vm.isRichContent}`}
              noteId={vm.note?.id ?? ''}
              isRich={vm.isRichContent}
              initialContent={vm.content}
              syncedContent={vm.syncedContent}
              syncedVersion={vm.syncedVersion}
              remoteCursors={vm.remoteCursors}
              editable={canEdit}
              canComment={canComment}
              comments={vm.comments}
              hasCommentDraft={Boolean(vm.commentQuote)}
              onEditorChange={setNoteEditor}
              isUploadingImage={vm.isUploadingImage}
              onChange={vm.updateContent}
              onCommentSelection={vm.selectCommentQuote}
              onCursorChange={vm.emitCursorSelection}
              onReady={vm.initializeEditorContent}
              onUploadFile={vm.uploadFile}
              onUploadImage={vm.uploadImage}
            />
          </div>
        </section>

        <aside aria-label={t('notes.editor.sidebarAria')} className="min-w-0 space-y-2.5">
          {vm.note && (
            <NoteEventLinks
              key={vm.note.id}
              noteId={vm.note.id}
              canEdit={canEdit}
              canManageAccess={Boolean(vm.note.access.canManageAccess)}
              onEntityMissing={() => void vm.retry()}
            />
          )}

          {canEdit && (
            <section
              className="rounded-2xl border border-palette-200/80 bg-white/70 p-3.5 shadow-2xs dark:border-white/10 dark:bg-white/5"
              aria-labelledby="note-background-title"
            >
              <h2 className="text-sm font-semibold text-palette-900 dark:text-white" id="note-background-title">
                {t('notes.editor.backgroundTitle')}
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2 lg:gap-1.5" aria-label={t('notes.editor.backgroundAria')} role="group">
                {NOTE_BACKGROUND_OPTIONS.map((option) => (
                  <button
                    aria-label={t(option.labelKey)}
                    aria-pressed={vm.background === option.value}
                    className={`size-9 rounded-full border-2 lg:size-7 [background-origin:border-box] shadow-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 ${option.swatchClass} ${vm.background === option.value ? 'border-palette-900 ring-2 ring-palette-200 dark:border-palette-200 dark:ring-palette-500/40' : 'border-slate-300/80 dark:border-white/20'}`}
                    key={option.value}
                    onClick={() => vm.updateBackground(option.value)}
                    title={t(option.labelKey)}
                    type="button"
                  />
                ))}
              </div>
            </section>
          )}

          <NoteCommentsPanel
            canComment={canComment}
            comments={vm.comments}
            deletingCommentId={vm.deletingCommentId}
            editor={noteEditor}
            fieldError={vm.commentFieldError}
            focusToken={vm.commentFocusToken}
            input={vm.commentInput}
            isSubmitting={vm.isSubmittingComment}
            onChangeInput={vm.updateCommentInput}
            onClearQuote={vm.clearCommentQuote}
            onDelete={(commentId) => void vm.removeComment(commentId)}
            onSelectQuote={vm.selectCommentQuote}
            onSubmit={vm.submitComment}
            pendingQuote={vm.commentQuote}
          />
        </aside>
      </div>

      {vm.isDeleteDialogOpen && (
        <NoteConfirmDialog
          confirmLabel={t('notes.editor.deleteConfirm')}
          description={t('notes.editor.deleteDescription')}
          icon={<NoteActionIcon name="trash" />}
          isBusy={vm.isDeleting}
          onCancel={vm.closeDeleteDialog}
          onConfirm={() => void vm.moveToTrash()}
          title={t('notes.editor.deleteTitle')}
        />
      )}

      {vm.isTagDialogOpen && (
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

      <NoteOrganizerDialogs vm={organizer} />
      <NoteShareDialog vm={shareVm} />

      {blocker.state === 'blocked' && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-palette-900/50 p-4 backdrop-blur-sm" role="presentation" onMouseDown={stayOnNote}>
          <section aria-describedby="unsaved-note-description" aria-labelledby="unsaved-note-title" aria-modal="true" className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#213352] dark:bg-[#0b1424]" onMouseDown={(event) => event.stopPropagation()} role="dialog">
            <h2 className="text-lg font-bold text-palette-900 dark:text-white" id="unsaved-note-title">
              {t('notes.editor.unsavedTitle')}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300" id="unsaved-note-description">
              {t(hasLeaveSaveFailed ? 'notes.editor.leaveSaveFailed' : 'notes.editor.unsavedDescription')}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10" onClick={stayOnNote} type="button">
                {t('notes.editor.stay')}
              </button>
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 disabled:cursor-wait disabled:opacity-60"
                disabled={isLeaveSaving}
                onClick={() => void saveAndLeave()}
                type="button"
              >
                {isLeaveSaving
                  ? t('notes.editor.statusSaving')
                  : t(hasLeaveSaveFailed ? 'notes.editor.leave' : 'notes.editor.save')}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
