import { useRef, useState } from 'react'

import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NOTE_FOLDER_MAX_DEPTH } from '@/modules/notes/config/notes.config'
import {
  canAddFolderInside,
  childFolders,
  folderPath,
  isFolderShared,
  NOTE_FOLDER_SORTS,
  notesInFolder,
  type NoteFolderSort,
} from '@/modules/notes/models/noteOrganizer'
import type { NoteFolder, NoteListItem } from '@/modules/notes/models/notes.types'
import type { NoteOrganizer } from '@/modules/notes/viewmodels/useNoteOrganizer'
import { AnchoredPopover } from '@/shared/components/AnchoredPopover'
import { ThemeSelect } from '@/shared/components/ThemeSelect'

interface NoteFolderBrowserProps {
  currentFolderId: string | null
  notes: NoteListItem[]
  onOpenFolder: (folderId: string | null) => void
  organizer: NoteOrganizer
  sort: NoteFolderSort
  onSortChange: (sort: NoteFolderSort) => void
}

type Translate = ReturnType<typeof useTranslation>['t']

const PERMISSION_LABELS = { view: 'notes.editor.roleView', comment: 'notes.editor.roleComment', edit: 'notes.editor.roleEdit' } as const

const sharedByLabel = (folder: NoteFolder, t: Translate): string =>
  [folder.owner?.fullName, folder.permission && t(PERMISSION_LABELS[folder.permission])].filter(Boolean).join(' · ')

function FolderCard({ folder, notes, onOpenFolder, organizer }: Pick<NoteFolderBrowserProps, 'notes' | 'onOpenFolder' | 'organizer'> & { folder: NoteFolder }) {
  const { language, t } = useTranslation()
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const subfolderCount = childFolders(organizer.folders, folder.id, interfaceLocale(language)).length
  const noteCount = notesInFolder(notes, organizer.folders, folder.id).length
  const run = (action: () => void) => { setIsMenuOpen(false); action() }
  return (
    <li className="relative flex min-w-0 items-center rounded-2xl border border-palette-200/80 bg-white/75 shadow-xs transition hover:border-palette-500/50 hover:shadow-md dark:border-white/10 dark:bg-white/5">
      <button aria-label={t('notes.folders.openAria', { name: folder.name })} className="flex min-h-14 min-w-0 flex-1 items-center gap-2.5 rounded-2xl py-2 pl-3 text-left focus-visible:outline-2 focus-visible:outline-palette-700" onClick={() => onOpenFolder(folder.id)} type="button">
        <NoteActionIcon className="size-6 shrink-0 text-palette-700 dark:text-palette-200" name="folder" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold text-palette-900 dark:text-white" title={folder.name}>{folder.name}</span>
          {isFolderShared(organizer.folders, folder.id) && (
            <span className="flex min-w-0 items-center gap-1 text-[11px] font-semibold text-palette-700 dark:text-palette-200">
              <NoteActionIcon className="size-3.5 shrink-0" name="users" />
              <span className="truncate">{folder.permission ? sharedByLabel(folder, t) : t('notes.folderShare.sharedBadge')}</span>
            </span>
          )}
          <span className="block truncate text-[11px] font-semibold text-slate-500 dark:text-slate-300">
            {subfolderCount > 0
              ? t('notes.folders.counts', { folders: subfolderCount, notes: noteCount })
              : t('notes.folders.noteCount', { notes: noteCount })}
          </span>
        </span>
      </button>
      {!folder.permission && (
        <button aria-expanded={isMenuOpen} aria-haspopup="dialog" aria-label={t('notes.folders.menuAria', { name: folder.name })} className="note-more-button !size-10 shrink-0 !p-2.5" onClick={() => setIsMenuOpen((current) => !current)} ref={menuButtonRef} type="button">
          <NoteActionIcon name="moreVertical" />
        </button>
      )}
      {isMenuOpen && (
        <AnchoredPopover anchorRef={menuButtonRef} ariaLabel={t('notes.folders.menuAria', { name: folder.name })} onClose={() => setIsMenuOpen(false)} width={208}>
          {organizer.canShareFolders && <button className="account-menu-item w-full" onClick={() => run(() => void organizer.folderShare.open(folder))} type="button"><NoteActionIcon name="share" /><span>{t('notes.folderShare.share')}</span></button>}
          <button className="account-menu-item w-full" onClick={() => run(() => organizer.openRenameFolder(folder))} type="button"><NoteActionIcon name="edit" /><span>{t('notes.folders.rename')}</span></button>
          <button className="account-menu-item w-full" onClick={() => run(() => void organizer.openMoveFolder(folder))} type="button"><NoteActionIcon name="folderMove" /><span>{t('notes.folders.move')}</span></button>
          <button className="account-menu-item account-menu-item-danger w-full" onClick={() => run(() => organizer.requestDeleteFolder(folder))} type="button"><NoteActionIcon name="trash" /><span>{t('notes.folders.delete')}</span></button>
        </AnchoredPopover>
      )}
    </li>
  )
}

export function NoteFolderBrowser({ currentFolderId, notes, onOpenFolder, organizer, sort, onSortChange }: NoteFolderBrowserProps) {
  const { language, t } = useTranslation()
  const path = folderPath(organizer.folders, currentFolderId)
  const sortedByName = childFolders(organizer.folders, currentFolderId, interfaceLocale(language))
  const children = sort === 'za' ? sortedByName.reverse() : sortedByName
  const current = path.at(-1)
  const groups = [
    { label: t('notes.folders.listAria'), folders: current ? children : children.filter((folder) => !folder.permission) },
    { label: t('notes.folderShare.sharedWithMe'), folders: current ? [] : children.filter((folder) => folder.permission) },
  ]
  const canAdd = canAddFolderInside(organizer.folders, currentFolderId)
  const crumb = 'min-h-9 max-w-44 truncate rounded-lg px-1.5 text-sm font-bold'
  return (
    <div className="mt-3">
      <div className="flex items-start justify-between gap-2">
        <nav aria-label={t('notes.folders.pathAria')} className="flex min-w-0 flex-wrap items-center">
          {[null, ...path].map((folder, index) => {
            const name = folder?.name ?? t('notes.folders.root')
            return (
              <span className="inline-flex min-w-0 items-center" key={folder?.id ?? 'root'}>
                {index > 0 && <NoteActionIcon className="size-4 shrink-0 text-slate-400" name="chevronRight" />}
                {index === path.length
                  ? <span aria-current="page" className={`${crumb} leading-9 text-palette-900 dark:text-white`} title={name}>{name}</span>
                  : <button className={`${crumb} text-palette-700 transition hover:bg-palette-100/70 dark:text-palette-200 dark:hover:bg-white/10`} onClick={() => onOpenFolder(folder?.id ?? null)} title={name} type="button">{name}</button>}
              </span>
            )
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeSelect<NoteFolderSort>
            ariaLabel={t('notes.folders.sortAria')}
            className="min-h-9 !rounded-xl"
            onChange={onSortChange}
            options={NOTE_FOLDER_SORTS.map((value) => ({ value, label: t(`notes.folders.sort.${value}`) }))}
            value={sort}
          />
          <button
            aria-label={t('notes.folders.create')}
            className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-3 text-sm font-semibold text-slate-700 transition enabled:hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:enabled:hover:bg-white/10"
            disabled={!canAdd}
            onClick={() => organizer.openCreateFolder(currentFolderId)}
            title={canAdd ? undefined : current?.permission ? t('notes.folderShare.ownerOnlyFolders') : t('notes.folders.depthLimit', { max: NOTE_FOLDER_MAX_DEPTH })}
            type="button"
          >
            <NoteActionIcon name="folderPlus" />
            <span className="hidden sm:inline">{t('notes.folders.create')}</span>
          </button>
        </div>
      </div>
      {current && isFolderShared(organizer.folders, current.id) && (
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 px-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <NoteActionIcon className="size-4 shrink-0" name="users" />
          {current.permission
            ? t('notes.folderShare.sharedByLine', { info: sharedByLabel(current, t) })
            : t('notes.folderShare.sharedBadge')}
        </p>
      )}
      {groups.map((group) => group.folders.length > 0 && (
        <section aria-label={group.label} key={group.label}>
          {group.folders[0]?.permission && !current && <h2 className="mt-3 text-xs font-extrabold tracking-wide text-slate-600 uppercase dark:text-slate-300">{group.label}</h2>}
          <ul aria-label={group.label} className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-2.5">
            {group.folders.map((folder) => <FolderCard folder={folder} key={folder.id} notes={notes} onOpenFolder={onOpenFolder} organizer={organizer} />)}
          </ul>
        </section>
      ))}
    </div>
  )
}
