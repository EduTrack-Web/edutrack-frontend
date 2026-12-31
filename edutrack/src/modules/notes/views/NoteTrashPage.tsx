import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import { NotePreview } from '@/modules/notes/components/NotePreview'
import {
  getNoteBackgroundOption,
  NOTE_DEFAULT_TITLE,
  resolveNoteDisplayTitle,
} from '@/modules/notes/config/notes.config'
import { useNoteTrashViewModel } from '@/modules/notes/viewmodels/useNoteTrashViewModel'

const DAY_MS = 24 * 60 * 60 * 1000

const daysUntilPurge = (purgeAt: string): number =>
  Math.max(0, Math.ceil((new Date(purgeAt).getTime() - Date.now()) / DAY_MS))

const formatDeletedAt = (value: string, locale: string): string => new Intl.DateTimeFormat(locale, {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(new Date(value))

export function NoteTrashPage() {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const vm = useNoteTrashViewModel()

  return (
    <div className="w-full max-w-none space-y-3 sm:space-y-4">
      <section aria-labelledby="note-trash-title" className="space-y-3.5">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-palette-200/80 bg-white/70 px-3 py-2.5 shadow-2xs sm:px-4 dark:border-white/10 dark:bg-white/5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-label={t('notes.trash.backAria')}
              className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-300/80 bg-white/80 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-palette-900 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-palette-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              onClick={vm.goToNotes}
              type="button"
            >
              <Icon className="size-4 shrink-0 rotate-180" name="arrowRight" />
              <span className="hidden sm:inline">{t('notes.trash.backLabel')}</span>
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-black tracking-tight text-palette-900 sm:text-xl dark:text-white" id="note-trash-title">
                {t('notes.trash.title')}
              </h1>
              <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                {t('notes.trash.subtitle')}
              </p>
            </div>
          </div>
        </header>

        {vm.isLoading ? (
          <div aria-label={t('notes.trash.loadingAria')} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3, 4, 5].map((item) => <div className="h-44 animate-pulse rounded-2xl bg-palette-100/80 dark:bg-white/5" key={item} />)}
          </div>
        ) : vm.loadFailed ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 px-4 py-10 text-center dark:border-red-400/20 dark:bg-red-950/20">
            <Icon className="size-9 text-red-600 dark:text-red-300" name="error" />
            <h2 className="mt-3 text-base font-extrabold text-palette-900 dark:text-white">{t('notes.trash.loadFailedTitle')}</h2>
            <button className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10" onClick={() => void vm.retry()} type="button">{t('notes.editor.retry')}</button>
          </div>
        ) : vm.notes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-palette-200/90 bg-white/45 px-4 py-12 text-center dark:border-white/15 dark:bg-white/5">
            <span className="grid size-14 place-items-center rounded-2xl bg-palette-100 text-palette-900 dark:bg-white/10 dark:text-palette-200"><NoteActionIcon className="size-7" name="trash" /></span>
            <h2 className="mt-4 text-base font-extrabold text-palette-900 dark:text-white">{t('notes.trash.emptyTitle')}</h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{t('notes.trash.emptySubtitle')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {vm.notes.map((note) => {
              const isBusy = vm.busyNoteId === note.id
              const isUntitled = !note.title || note.title === NOTE_DEFAULT_TITLE
              const displayTitle = resolveNoteDisplayTitle(note.title, t('notes.editor.titlePlaceholder'))
              return (
                <article className={`min-w-0 rounded-2xl border border-palette-200/80 p-3 shadow-xs transition sm:p-3.5 dark:border-white/10 ${getNoteBackgroundOption(note.background).cardClass}`} key={note.id}>
                  <h2 className={`line-clamp-2 text-sm font-bold text-palette-900 sm:text-base dark:text-white ${isUntitled ? 'opacity-70' : ''}`}>{displayTitle}</h2>
                  <div className="mt-1.5 text-xs leading-5 text-slate-700 sm:text-sm dark:text-slate-200">{note.preview ? <NotePreview content={note.contentPreview} /> : <span className="italic opacity-60">{t('notes.list.noContent')}</span>}</div>
                  <div className="mt-3 space-y-1 text-[11px] font-semibold text-slate-500 dark:text-slate-300">
                    {note.access.role !== 'owner' && note.owner && <p className="break-words">{t('notes.trash.owner', { name: note.owner.fullName })}</p>}
                    {note.deletedBy && <p className="break-words">{t('notes.trash.deletedBy', { name: note.deletedBy.fullName })}</p>}
                    <p>{t('notes.trash.deletedAt', { date: formatDeletedAt(note.deletedAt, locale) })}</p>
                    <p>{t('notes.trash.daysRemaining', { days: daysUntilPurge(note.purgeAt) })}</p>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-palette-200/80 bg-white/90 px-3 py-1.5 text-xs font-semibold text-palette-900 shadow-xs transition hover:bg-palette-50 disabled:opacity-60 dark:border-white/15 dark:bg-white/10 dark:text-palette-200 dark:hover:bg-white/20" disabled={Boolean(vm.busyNoteId)} onClick={() => void vm.restoreNote(note.id)} type="button">
                      <NoteActionIcon name="restore" />
                      <span>{t(isBusy ? 'notes.confirm.processing' : 'notes.trash.restore')}</span>
                    </button>
                    {note.access.role === 'owner' && <button aria-label={t('notes.trash.deleteForeverAria', { title: displayTitle })} className="grid size-9 shrink-0 place-items-center rounded-xl border border-rose-200 bg-rose-50/80 text-rose-700 shadow-xs transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-400/20 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50" disabled={Boolean(vm.busyNoteId)} onClick={() => vm.requestPermanentDelete(note)} title={t('notes.trash.deleteForever')} type="button"><NoteActionIcon name="trash" /></button>}
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {vm.noteToDelete && (
        <NoteConfirmDialog
          confirmLabel={t('notes.trash.deleteForever')}
          description={t('notes.trash.deleteConfirmDesc', {
            title: resolveNoteDisplayTitle(vm.noteToDelete.title, t('notes.editor.titlePlaceholder')),
          })}
          icon={<NoteActionIcon name="trash" />}
          isBusy={vm.busyNoteId === vm.noteToDelete.id}
          onCancel={vm.cancelPermanentDelete}
          onConfirm={() => void vm.deletePermanently()}
          title={t('notes.trash.deleteConfirmTitle')}
        />
      )}
    </div>
  )
}
