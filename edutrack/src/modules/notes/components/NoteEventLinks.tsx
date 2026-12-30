import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import { describeOccurrences, linkedEventPath } from '@/modules/calendar/models/linkedOccurrences'
import '@/modules/calendar/styles/calendarScrollbar.css'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { LinkedCalendarEvent, NoteEventSharePermission } from '@/modules/notes/models/notes.types'
import { useNoteEventLinksViewModel } from '@/modules/notes/viewmodels/useNoteEventLinksViewModel'
import { Icon } from '@/shared/components/Icon'
import { ThemeSelect } from '@/shared/components/ThemeSelect'
import { LocalizedDateInput } from '@/shared/components/LocalizedDateInput'

const PERMISSION_OPTIONS = [
  { value: 'none', labelKey: 'notes.events.permNone' },
  { value: 'view', labelKey: 'notes.events.permView' },
  { value: 'comment', labelKey: 'notes.events.permComment' },
  { value: 'edit', labelKey: 'notes.events.permEdit' },
] as const

interface Props {
  noteId: string
  canEdit: boolean
  canManageAccess: boolean
  onEntityMissing: () => void
}

const formatEventRange = (event: LinkedCalendarEvent, locale: string): string => {
  const startLabel = new Date(event.startDate).toLocaleString(locale)
  const endLabel = new Date(event.endDate).toLocaleString(locale)
  return `${startLabel} – ${endLabel}`
}

export function NoteEventLinks({ noteId, canEdit, canManageAccess, onEntityMissing }: Props) {
  const vm = useNoteEventLinksViewModel(noteId, onEntityMissing)
  const { t, language } = useTranslation()
  const navigate = useNavigate()
  const selected = vm.candidates.find((event) => event.id === vm.selectedId)
  const locale = language === 'VI' ? 'vi-VN' : 'en-US'
  const permissionOptions = PERMISSION_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))
  const dateRangeErrorId = 'note-event-date-range-error'

  useEffect(() => {
    if (!vm.isPickerOpen && !vm.pendingUnlink) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (vm.pendingUnlink) {
        vm.closeUnlinkDialog()
        return
      }
      if (vm.isPickerOpen) {
        vm.closePicker()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [vm])

  return (
    <section className="space-y-2.5 rounded-2xl border border-palette-200/80 bg-white/70 p-3.5 text-sm shadow-2xs dark:border-white/10 dark:bg-white/5" aria-label={t('notes.events.title')}>
      <h2 className="text-sm font-semibold text-palette-900 dark:text-white">
        {t('notes.events.title')}
        {vm.linked.length > 0 ? ` (${vm.linked.length})` : ''}
      </h2>

      {vm.linked.length > 0 && (
        <div className="auto-hide-scrollbar max-h-48 space-y-2 overflow-y-auto">
          {vm.linked.map((event) => (
            <div
              className="space-y-2 rounded-xl border border-palette-200/70 bg-white/75 p-2.5 dark:border-white/10 dark:bg-white/[0.04]"
              key={event.id}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-xs font-bold text-palette-900 dark:text-white">{event.title}</p>
                  {event.entryType === 'task' && (
                    <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                      {t('notes.events.taskLabel')}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">{formatEventRange(event, locale)}</p>
                {Boolean(event.occurrences?.length) && (
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-300">
                    {t('calendar.linkScope.label')}: {describeOccurrences(event.occurrences ?? [], t, locale)}
                  </p>
                )}
              </div>
              {canEdit && event.canManageEventPermission && (
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="mb-1 block font-medium">{t('notes.events.sharePermissionLabel')}</span>
                  <ThemeSelect<NoteEventSharePermission>
                    align="left"
                    ariaLabel={t('notes.events.sharePermissionLabel')}
                    className="w-full"
                    disabled={vm.isBusy}
                    onChange={(permission) => void vm.updateEventPermission(event.id, permission)}
                    options={permissionOptions}
                    value={event.eventPermission ?? 'none'}
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  className="inline-flex min-h-8 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-3 py-1 text-xs font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                  type="button"
                  onClick={() => navigate(linkedEventPath(event.id, event.occurrenceDate))}
                >
                  {t('notes.events.details')}
                </button>
                {canEdit && (
                  <button
                    className="inline-flex min-h-8 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-3 py-1 text-xs font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                    type="button"
                    onClick={() => vm.setPendingUnlink(event)}
                  >
                    {t('notes.events.unlink')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {canEdit && (
        <button
          className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300/80 bg-white/80 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-palette-900 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-palette-200 dark:hover:bg-white/10"
          type="button"
          onClick={vm.openPicker}
        >
          <Icon className="size-4 shrink-0" name="plus" />
          <span>{t('notes.events.add')}</span>
        </button>
      )}

      {vm.isPickerOpen && (
        <div
          className="fixed inset-0 z-60 grid place-items-center bg-palette-900/50 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) vm.closePicker()
          }}
        >
          <section
            className="auto-hide-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#213352] dark:bg-[#0b1424]"
            role="dialog"
            aria-modal="true"
            aria-label={t('notes.events.add')}
          >
            <h3 className="text-lg font-bold text-palette-900 dark:text-white">{t('notes.events.add')}</h3>

            <form className="space-y-3" noValidate onSubmit={(event) => { event.preventDefault(); void vm.link() }}>
              <label className="block text-xs font-semibold text-palette-900 dark:text-slate-200">
                {t('notes.events.search')}
                <input
                  className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-palette-900 outline-none focus:border-palette-700 dark:border-white/15 dark:bg-white/5 dark:text-white dark:focus:border-palette-200"
                  value={vm.query}
                  onChange={(event) => vm.changeFilter('query', event.target.value)}
                />
              </label>

              <div className="grid gap-2 sm:grid-cols-2">
                <label className="text-xs font-semibold text-palette-900 dark:text-slate-200">
                  {t('notes.events.from')}
                  <LocalizedDateInput
                    allowEmpty
                    aria-describedby={vm.dateRangeError ? dateRangeErrorId : undefined}
                    aria-invalid={Boolean(vm.dateRangeError)}
                    aria-label={t('notes.events.from')}
                    className={`mt-1 min-h-10 w-full rounded-xl border px-3 py-2 text-sm dark:bg-white/5 ${vm.dateRangeError ? 'border-rose-500' : 'border-slate-300 focus-within:border-palette-700 dark:border-white/15 dark:focus-within:border-palette-200'
                      }`}
                    onChange={(date) => vm.changeFilter('from', date)}
                    value={vm.from}
                  />
                </label>
                <label className="text-xs font-semibold text-palette-900 dark:text-slate-200">
                  {t('notes.events.to')}
                  <LocalizedDateInput
                    allowEmpty
                    aria-describedby={vm.dateRangeError ? dateRangeErrorId : undefined}
                    aria-invalid={Boolean(vm.dateRangeError)}
                    aria-label={t('notes.events.to')}
                    className={`mt-1 min-h-10 w-full rounded-xl border px-3 py-2 text-sm dark:bg-white/5 ${vm.dateRangeError ? 'border-rose-500' : 'border-slate-300 focus-within:border-palette-700 dark:border-white/15 dark:focus-within:border-palette-200'
                      }`}
                    onChange={(date) => vm.changeFilter('to', date)}
                    value={vm.to}
                  />
                </label>
              </div>

              {vm.dateRangeError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400" id={dateRangeErrorId} role="alert">
                  {vm.dateRangeError}
                </p>
              )}

              <div className="gcal-scrollbar max-h-52 space-y-1 overflow-y-auto" role="radiogroup" aria-label={t('notes.events.search')}>
                {vm.isLoading ? (
                  <p className="py-2 text-sm text-slate-500">…</p>
                ) : vm.candidates.length === 0 ? (
                  <p className="py-2 text-sm text-slate-500">{t('notes.events.noResults')}</p>
                ) : (
                  vm.candidates.map((event) => (
                    <label
                      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-white/10"
                      key={event.id}
                    >
                      <input
                        className="size-4 accent-palette-900 dark:accent-palette-200"
                        type="radio"
                        name="linked-event"
                        checked={vm.selectedId === event.id}
                        onChange={() => vm.setSelectedId(event.id)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate font-medium">{event.title}</span>
                          {event.entryType === 'task' && (
                            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                              {t('notes.events.taskLabel')}
                            </span>
                          )}
                        </span>
                        <span className="block text-xs text-slate-500">{formatEventRange(event, locale)}</span>
                      </span>
                    </label>
                  ))
                )}
              </div>

              {selected && (
                <div className="space-y-2 rounded-lg bg-slate-100 p-3 text-sm dark:bg-white/10">
                  <p className="break-words font-semibold">{selected.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{formatEventRange(selected, locale)}</p>
                  {canManageAccess && (
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      {t('notes.events.sharePermissionLabel')}
                      <ThemeSelect<NoteEventSharePermission>
                        align="left"
                        ariaLabel={t('notes.events.sharePermissionLabel')}
                        className="mt-1 min-h-9 w-full"
                        onChange={vm.setSelectedPermission}
                        options={permissionOptions}
                        value={vm.selectedPermission}
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                  type="button"
                  disabled={vm.isBusy}
                  onClick={vm.closePicker}
                >
                  {t('notes.events.cancel')}
                </button>
                <button
                  className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                  type="submit"
                  disabled={!selected || vm.isBusy || Boolean(vm.dateRangeError)}
                >
                  {t('notes.events.confirm')}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {vm.pendingUnlink && (
        <div
          className="fixed inset-0 z-70 grid place-items-center bg-palette-900/50 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) vm.closeUnlinkDialog()
          }}
        >
          <section
            className="auto-hide-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-sm space-y-4 overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#213352] dark:bg-[#0b1424]"
            role="dialog"
            aria-modal="true"
            aria-label={t('notes.events.unlinkTitle')}
          >
            <h3 className="text-lg font-bold text-palette-900 dark:text-white">{t('notes.events.unlinkTitle')}</h3>
            <p className="break-words text-sm font-semibold text-palette-900 dark:text-slate-100">{vm.pendingUnlink.title}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">{t('notes.events.unlinkDescription')}</p>
            <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:justify-end">
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                type="button"
                disabled={vm.isBusy}
                onClick={vm.closeUnlinkDialog}
              >
                {t('notes.events.cancel')}
              </button>
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50"
                type="button"
                disabled={vm.isBusy}
                onClick={() => void vm.unlink()}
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
