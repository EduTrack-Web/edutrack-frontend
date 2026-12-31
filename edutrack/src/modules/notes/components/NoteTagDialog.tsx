import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NOTE_TAG_COLOR_OPTIONS, NOTE_TAG_MAX_PER_NOTE, NOTE_TAG_NAME_MAX_LENGTH } from '@/modules/notes/config/notes.config'
import type { NoteTag } from '@/modules/notes/models/notes.types'
import { getTagTextColor } from '@/modules/notes/models/tagColor'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import { ColorPickerButton } from '@/shared/components/ColorPickerButton'
import { DialogCloseButton } from '@/shared/components/DialogCloseButton'

interface NoteTagDialogProps {
  availableTags: NoteTag[]
  fieldError: string | null
  isCreating: boolean
  isLoading: boolean
  isSaving: boolean
  isDeleting: boolean
  editingTagId: string | null
  tagPendingDelete: NoteTag | null
  name: string
  color: string
  onCancel: () => void
  onColorChange: (value: string) => void
  onCreate: () => void
  onCancelEdit: () => void
  onStartEdit: (tag: NoteTag) => void
  onRequestDelete: (tag: NoteTag) => void
  onCancelDelete: () => void
  onConfirmDelete: () => void
  onNameChange: (value: string) => void
  onSave: () => void
  onToggle: (tagId: string) => void
  selectedTagIds: string[]
}

export function NoteTagDialog(props: NoteTagDialogProps) {
  const { t } = useTranslation()
  const busy = props.isCreating || props.isSaving || props.isDeleting
  const selectedColor = props.color.toLowerCase()
  const isCustomColor = !NOTE_TAG_COLOR_OPTIONS.includes(selectedColor as (typeof NOTE_TAG_COLOR_OPTIONS)[number])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-sm" role="presentation" onMouseDown={() => { if (!busy && !props.tagPendingDelete) props.onCancel() }}>
      <section aria-labelledby="note-tag-dialog-title" aria-modal="true" className="dialog-panel relative auto-hide-scrollbar max-h-[min(720px,calc(100dvh-32px))] w-full max-w-lg overflow-y-auto p-5 sm:p-6" onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <div className="flex items-center gap-3 pr-9">
          <span className="grid size-10 place-items-center rounded-2xl bg-palette-100 text-palette-800 dark:bg-white/10 dark:text-palette-100"><NoteActionIcon name="tag" /></span>
          <div>
            <h2 className="text-lg font-bold text-palette-900 dark:text-white" id="note-tag-dialog-title">{t('notes.tags.dialogTitle')}</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-300">{t('notes.tags.selectedCount', { count: props.selectedTagIds.length, max: NOTE_TAG_MAX_PER_NOTE })}</p>
          </div>
        </div>
        <DialogCloseButton disabled={busy} onClick={props.onCancel} />

        <div className="mt-5 rounded-2xl border border-palette-200/70 bg-white/45 p-3 dark:border-white/10 dark:bg-white/5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-extrabold text-palette-900 dark:text-white" htmlFor="new-note-tag">{t(props.editingTagId ? 'notes.tags.editTagLabel' : 'notes.tags.createTagLabel')}</label>
            {props.editingTagId && <button className="min-h-9 rounded-xl px-3 py-1.5 text-xs font-semibold text-palette-700 hover:bg-palette-100/70 dark:text-palette-200 dark:hover:bg-white/10" disabled={busy} onClick={props.onCancelEdit} type="button">{t('notes.tags.cancelEdit')}</button>}
          </div>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <div className="min-w-0 flex-1">
              <input aria-describedby={props.fieldError ? 'new-note-tag-error' : undefined} aria-invalid={Boolean(props.fieldError)} className={`min-h-10 w-full rounded-xl border bg-white/80 px-3.5 py-2 text-sm text-palette-900 outline-none dark:bg-[#111d33] dark:text-white ${props.fieldError ? 'border-rose-500' : 'border-palette-200/80 focus:border-palette-700 dark:border-white/15'}`} id="new-note-tag" maxLength={NOTE_TAG_NAME_MAX_LENGTH} onChange={(event) => props.onNameChange(event.target.value)} placeholder={t('notes.tags.namePlaceholder')} value={props.name} />
              {props.fieldError && <p className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-300" id="new-note-tag-error">{props.fieldError}</p>}
            </div>
            <button className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100" disabled={busy} onClick={props.onCreate} type="button">{t(props.isCreating ? 'notes.tags.saving' : props.editingTagId ? 'notes.tags.saveEdit' : 'notes.tags.createBtn')}</button>
          </div>
          <div aria-label={t('notes.tags.colorPickerAria')} className="mt-3 flex flex-wrap items-center gap-2" role="group">
            {NOTE_TAG_COLOR_OPTIONS.map((color) => (
              <button aria-label={t('notes.tags.colorOptionAria', { color })} aria-pressed={selectedColor === color} className={`size-11 rounded-full border-0 shadow-sm transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 ${selectedColor === color ? 'ring-2 ring-palette-900 ring-offset-2 ring-offset-white dark:ring-palette-100 dark:ring-offset-[#0b1526]' : ''}`} key={color} onClick={() => props.onColorChange(color)} style={{ backgroundColor: color }} type="button" />
            ))}
            <ColorPickerButton
              ariaLabel={t('notes.tags.customColorTitle')}
              className={`size-11 rounded-full border-0 bg-[conic-gradient(from_90deg,#ff004c,#ff8a00,#ffe600,#54e346,#00d4ff,#315efb,#8b3dff,#ff00ae,#ff004c)] shadow-sm transition hover:scale-105 ${isCustomColor ? 'ring-2 ring-palette-900 ring-offset-2 ring-offset-white dark:ring-palette-100 dark:ring-offset-[#0b1526]' : ''}`}
              onChange={props.onColorChange}
              value={props.color}
            />
          </div>
        </div>

        <div className="mt-4">
          <p className="text-xs font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-300">{t('notes.tags.yourTags')}</p>
          {props.isLoading ? (
            <div className="mt-2 h-28 animate-pulse rounded-2xl bg-palette-100/80 dark:bg-white/5" />
          ) : props.availableTags.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-palette-300 p-4 text-center text-sm text-slate-500 dark:border-white/15 dark:text-slate-300">{t('notes.tags.emptyTags')}</p>
          ) : (
            <div className="auto-hide-scrollbar mt-2 flex max-h-60 flex-wrap content-start gap-2 overflow-y-auto p-1">
              {props.availableTags.map((tag) => {
                const selected = props.selectedTagIds.includes(tag.id)
                const textColor = getTagTextColor(tag.color)
                return (
                  <div className={`inline-flex max-w-full items-center overflow-hidden rounded-full border-0 shadow-sm transition hover:-translate-y-0.5 hover:brightness-105 ${selected ? 'ring-2 ring-palette-900 ring-offset-2 ring-offset-white dark:ring-palette-100 dark:ring-offset-[#0b1526]' : ''}`} key={tag.id} style={{ backgroundColor: tag.color, color: textColor }}>
                    <button aria-pressed={selected} className="inline-flex min-h-11 min-w-0 items-center gap-2 py-2 pl-3 pr-2 text-left text-sm font-extrabold focus-visible:outline-2 focus-visible:outline-inset" onClick={() => props.onToggle(tag.id)} type="button">
                      <span className="max-w-40 truncate">{tag.name}</span>
                      {selected && <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full text-xs font-black" style={{ backgroundColor: textColor, color: tag.color }}>✓</span>}
                    </button>
                    <button aria-label={t('notes.tags.editTagAria', { name: tag.name })} className="grid size-11 shrink-0 place-items-center transition hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-inset" disabled={busy} onClick={() => props.onStartEdit(tag)} title={t('notes.tags.editTagTitle')} type="button"><NoteActionIcon className="size-4" name="edit" /></button>
                    <button aria-label={t('notes.tags.deleteTagAria', { name: tag.name })} className="grid size-11 shrink-0 place-items-center transition hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-inset" disabled={busy} onClick={() => props.onRequestDelete(tag)} title={t('notes.tags.deleteTagTitle')} type="button"><NoteActionIcon className="size-4" name="trash" /></button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10" disabled={busy} onClick={props.onCancel} type="button">{t('notes.confirm.cancel')}</button>
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100" disabled={busy || props.isLoading} onClick={props.onSave} type="button">{t(props.isSaving ? 'notes.tags.saving' : 'notes.tags.saveBtn')}</button>
        </div>
      </section>
      {props.tagPendingDelete && (
        <NoteConfirmDialog
          confirmLabel={t('notes.tags.deleteTagTitle')}
          description={t('notes.tags.deleteConfirmDesc', { name: props.tagPendingDelete.name })}
          icon={<NoteActionIcon name="trash" />}
          isBusy={props.isDeleting}
          onCancel={props.onCancelDelete}
          onConfirm={props.onConfirmDelete}
          title={t('notes.tags.deleteConfirmTitle')}
        />
      )}
    </div>
  )
}
