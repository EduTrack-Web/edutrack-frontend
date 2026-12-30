import type { Ref } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteAccessRequestBadge } from '@/modules/notes/components/NoteAccessRequestBadge'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteActionsMenu } from '@/modules/notes/components/NoteActionsMenu'
import { NotePreview } from '@/modules/notes/components/NotePreview'
import { NoteTagChips } from '@/modules/notes/components/NoteTagChips'
import {
  getNoteBackgroundOption,
  NOTE_DEFAULT_TITLE,
  resolveNoteDisplayTitle,
} from '@/modules/notes/config/notes.config'
import { shareButtonLabel } from '@/modules/notes/models/noteAccessRequests'
import { formatNoteCardTimestamp } from '@/modules/notes/models/noteLayout'
import type { NoteListItem } from '@/modules/notes/models/notes.types'

export interface NoteCardActions {
  onOpen: (noteId: string) => void
  onShare: (note: NoteListItem) => void
  onDelete: (note: NoteListItem) => void
  onDuplicate: (noteId: string) => void
  onTags: (noteId: string) => void
  onTogglePin?: ((note: NoteListItem) => void) | undefined
  onMoveToFolder?: ((note: NoteListItem) => void) | undefined
}

interface NoteCardProps extends NoteCardActions {
  note: NoteListItem
  isDuplicating: boolean
  showTags?: boolean
  folderName?: string | undefined
  cardRef?: Ref<HTMLElement>
}

export function NoteCard({
  note,
  isDuplicating,
  showTags = true,
  folderName,
  cardRef,
  onOpen,
  onShare,
  onDelete,
  onDuplicate,
  onTags,
  onTogglePin,
  onMoveToFolder,
}: NoteCardProps) {
  const { language, t } = useTranslation()
  const timestamp = formatNoteCardTimestamp(note.updatedAt, undefined, language)
  const isUntitled = !note.title || note.title === NOTE_DEFAULT_TITLE
  const displayTitle = resolveNoteDisplayTitle(note.title, t('notes.editor.titlePlaceholder'))
  return (
    <article
      aria-label={t('notes.list.openNoteAria', { title: displayTitle })}
      className={`relative flex w-full min-w-0 flex-col rounded-2xl border border-palette-200/80 p-2.5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-palette-500/50 hover:shadow-md focus-within:z-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 sm:p-3 dark:border-white/10 ${getNoteBackgroundOption(note.background).cardClass}`}
      data-note-id={note.id}
      onClick={() => onOpen(note.id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen(note.id)
        }
      }}
      ref={cardRef}
      role="button"
      tabIndex={0}
    >
      <div className="flex items-start gap-1.5">
        <span className={`line-clamp-2 min-w-0 flex-1 text-sm font-bold text-palette-900 dark:text-white ${isUntitled ? 'opacity-70' : ''}`}>{displayTitle}</span>
        {note.isPinned && (
          <span className="shrink-0 text-palette-700 dark:text-palette-200" title={t('notes.pin.pinned')}>
            <NoteActionIcon className="size-4 fill-current" name="pin" />
            <span className="sr-only">{t('notes.pin.pinned')}</span>
          </span>
        )}
      </div>
      <div className="mt-1.5 text-xs leading-5 text-slate-700 sm:text-sm dark:text-slate-200">
        {note.preview ? <NotePreview content={note.contentPreview} /> : <span className="italic opacity-60">{t('notes.list.noContent')}</span>}
      </div>
      {folderName && (
        <p className="mt-2 flex min-w-0 items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <NoteActionIcon className="size-3.5 shrink-0" name="folder" />
          <span className="truncate">{folderName}</span>
        </p>
      )}
      {showTags && note.tags.length > 0 && (
        <div className="mt-2.5">
          <NoteTagChips compact tags={note.tags} />
        </div>
      )}
      <div className="mt-auto flex min-w-0 items-center justify-between gap-1 pt-2">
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
              onClick={(event) => { event.stopPropagation(); onShare(note) }}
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
            onClick={(event) => { event.stopPropagation(); onShare(note) }}
            title={t('notes.editor.shareAria')}
            type="button"
          >
            <NoteActionIcon className="size-4" name="share" />
            <NoteAccessRequestBadge count={note.pendingAccessRequestCount} />
          </button>
          <NoteActionsMenu
            compact
            isDuplicating={isDuplicating}
            isPinned={Boolean(note.isPinned)}
            onDelete={note.access.role === 'owner' ? () => onDelete(note) : undefined}
            onDuplicate={() => onDuplicate(note.id)}
            onMoveToFolder={onMoveToFolder ? () => onMoveToFolder(note) : undefined}
            onTags={() => onTags(note.id)}
            onTogglePin={onTogglePin ? () => onTogglePin(note) : undefined}
          />
        </div>
      </div>
    </article>
  )
}
