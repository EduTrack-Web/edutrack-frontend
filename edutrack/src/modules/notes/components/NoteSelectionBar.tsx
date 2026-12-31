import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import type { NoteSelection } from '@/modules/notes/viewmodels/useNoteSelection'

interface NoteSelectionBarProps {
  selection: NoteSelection
  onMove: () => void
  onTrash: () => void
}

export function NoteSelectionBar({ selection, onMove, onTrash }: NoteSelectionBarProps) {
  const { t } = useTranslation()
  const count = selection.selectedNotes.length
  return (
    <div aria-label={t('notes.select.barAria')} className="sticky bottom-3 z-40 mx-auto mt-auto flex w-fit max-w-full items-center gap-0.5 rounded-2xl border border-palette-200 bg-white p-1.5 pl-2.5 shadow-xl sm:gap-1.5 sm:pl-3.5 dark:border-white/15 dark:bg-[#111d33]" role="toolbar">
      <span aria-live="polite" className="text-sm font-bold whitespace-nowrap text-palette-900 dark:text-white">{t('notes.select.count', { count })}</span>
      <span className="hidden px-1.5 text-xs text-slate-500 lg:inline dark:text-slate-300">{t('notes.select.hint')}</span>
      <button className="min-h-10 rounded-xl px-1.5 text-sm sm:px-2.5 font-semibold whitespace-nowrap text-palette-700 transition hover:bg-palette-100/70 dark:text-palette-200 dark:hover:bg-white/10" onClick={selection.toggleAll} type="button">
        {t(selection.isAllSelected ? 'notes.select.none' : 'notes.select.all')}
      </button>
      <button
        aria-label={t('notes.select.move')}
        className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-palette-900 px-2.5 text-sm sm:px-3 font-semibold whitespace-nowrap text-white transition enabled:hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:enabled:hover:bg-palette-100"
        disabled={count === 0}
        onClick={onMove}
        type="button"
      >
        <NoteActionIcon name="folderMove" />
        <span className="hidden sm:inline">{t('notes.select.move')}</span>
      </button>
      <button
        aria-label={t('notes.select.trash')}
        className="grid size-10 shrink-0 place-items-center rounded-xl text-rose-600 transition enabled:hover:bg-rose-50 disabled:opacity-40 dark:text-rose-300 dark:enabled:hover:bg-rose-400/10"
        disabled={count === 0}
        onClick={onTrash}
        title={t('notes.select.trash')}
        type="button"
      >
        <NoteActionIcon name="trash" />
      </button>
      <button aria-label={t('notes.select.stop')} className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10" onClick={selection.stop} title={t('notes.select.stop')} type="button">
        <NoteActionIcon name="close" />
      </button>
    </div>
  )
}
