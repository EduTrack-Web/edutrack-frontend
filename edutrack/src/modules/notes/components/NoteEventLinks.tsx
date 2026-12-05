import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

import '@/modules/calendar/styles/calendarScrollbar.css'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { LinkedCalendarEvent, NoteEventSharePermission } from '@/modules/notes/models/notes.types'
import { useNoteEventLinksViewModel } from '@/modules/notes/viewmodels/useNoteEventLinksViewModel'
import { Icon } from '@/shared/components/Icon'

const PERMISSION_OPTIONS = [
  { value: 'none', labelKey: 'notes.events.permNone' },
  { value: 'view', labelKey: 'notes.events.permView' },
  { value: 'comment', labelKey: 'notes.events.permComment' },
  { value: 'edit', labelKey: 'notes.events.permEdit' },
] as const

interface Props {
  noteId: string
  canEdit: boolean
  onEntityMissing: () => void
}

const formatEventRange = (event: LinkedCalendarEvent, locale: string): string => {
  const startLabel = new Date(event.startDate).toLocaleString(locale)
  const endLabel = new Date(event.endDate).toLocaleString(locale)
  return `${startLabel} – ${endLabel}`
}

export function NoteEventLinks({ noteId, canEdit, onEntityMissing }: Props) {
  const vm = useNoteEventLinksViewModel(noteId, onEntityMissing)
  const { t, language } = useTranslation()
  const navigate = useNavigate()
  const selected = vm.candidates.find((event) => event.id === vm.selectedId)
  const locale = language === 'VI' ? 'vi-VN' : 'en-US'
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
    <section className="space-y-2.5 rounded-2xl border border-palette-900/10 bg-white/55 p-3 text-sm dark:border-white/10 dark:bg-white/5" aria-label={t('notes.events.title')}>
      <h2 className="text-sm font-semibold text-palette-900 dark:text-white">
        {t('notes.events.title')}
        {vm.linked.length > 0 ? ` (${vm.linked.length})` : ''}
      </h2>

      {vm.linked.length > 0 && (
        <div className="auto-hide-scrollbar max-h-48 space-y-2 overflow-y-auto">
          {vm.linked.map((event) => (
            <div
              className="space-y-2 rounded-xl border border-palette-200/70 bg-white/75 p-2.5 dark:border-white/10 dark:bg-palette-900/40"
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
              </div>
              {canEdit && event.canManageEventPermission && (
                <label className="block text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="mb-1 block font-medium">{t('notes.events.sharePermissionLabel')}</span>
                  <select
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 outline-hidden focus:border-blue-600 dark:border-white/15 dark:bg-white/5 dark:text-white"
                    disabled={vm.isBusy}
                    onChange={(e) =>
                      void vm.updateEventPermission(event.id, e.target.value as NoteEventSharePermission)
                    }
                    value={event.eventPermission ?? 'none'}
                  >
                    {PERMISSION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {t(option.labelKey)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  className="secondary-button !min-h-8 !rounded-lg !px-2.5 !py-1 text-xs whitespace-nowrap"
                  type="button"
                  onClick={() => navigate(`/calendar?linkedEventId=${encodeURIComponent(event.id)}`)}
                >
                  {t('notes.events.details')}
                </button>
                {canEdit && (
                  <button
                    className="secondary-button !min-h-8 !rounded-lg !px-2.5 !py-1 text-xs whitespace-nowrap"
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
          className="secondary-button !min-h-9 w-full !rounded-xl !px-3 !py-1.5 text-xs whitespace-nowrap"
          type="button"
          onClick={vm.openPicker}
        >
          <Icon className="size-4 shrink-0" name="plus" />
          <span>{t('notes.events.add')}</span>
        </button>
      )}

      {vm.isPickerOpen && (
        <div
          className="fixed inset-0 z-60 grid place-items-center bg-slate-900/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) vm.closePicker()
          }}
        >
          <section
            className="auto-hide-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-[#021024]"
            role="dialog"
            aria-modal="true"
            aria-label={t('notes.events.add')}
          >
            <h3 className="text-lg font-bold">{t('notes.events.add')}</h3>

            <form className="space-y-3" noValidate onSubmit={(event) => { event.preventDefault(); void vm.link() }}>
              <label className="block text-sm">
                {t('notes.events.search')}
                <input
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2 dark:border-white/15 dark:bg-white/5"
                  value={vm.query}
                  onChange={(event) => vm.changeFilter('query', event.target.value)}
                />
              </label>

              <div className="grid gap-2 sm:grid-cols-2">
                <label className="text-sm">
                  {t('notes.events.from')}
                  <input
                    aria-describedby={vm.dateRangeError ? dateRangeErrorId : undefined}
                    aria-invalid={Boolean(vm.dateRangeError)}
                    className={`mt-1 min-h-11 w-full rounded-lg border px-3 py-2 dark:bg-white/5 ${vm.dateRangeError ? 'border-rose-500' : 'border-slate-300 dark:border-white/15'
                      }`}
                    type="date"
                    value={vm.from}
                    onChange={(event) => vm.changeFilter('from', event.target.value)}
                  />
                </label>
                <label className="text-sm">
                  {t('notes.events.to')}
                  <input
                    aria-describedby={vm.dateRangeError ? dateRangeErrorId : undefined}
                    aria-invalid={Boolean(vm.dateRangeError)}
                    className={`mt-1 min-h-11 w-full rounded-lg border px-3 py-2 dark:bg-white/5 ${vm.dateRangeError ? 'border-rose-500' : 'border-slate-300 dark:border-white/15'
                      }`}
                    type="date"
                    value={vm.to}
                    onChange={(event) => vm.changeFilter('to', event.target.value)}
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
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                    {t('notes.events.sharePermissionLabel')}
                    <select
                      className="mt-1 min-h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                      onChange={(e) =>
                        vm.setSelectedPermission(e.target.value as NoteEventSharePermission)
                      }
                      value={vm.selectedPermission}
                    >
                      {PERMISSION_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {t(option.labelKey)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  className="secondary-button min-h-11"
                  type="button"
                  disabled={vm.isBusy}
                  onClick={vm.closePicker}
                >
                  {t('notes.events.cancel')}
                </button>
                <button
                  className="primary-button min-h-11"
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
          className="fixed inset-0 z-70 grid place-items-center bg-slate-900/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) vm.closeUnlinkDialog()
          }}
        >
          <section
            className="auto-hide-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-sm space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl dark:bg-[#021024]"
            role="dialog"
            aria-modal="true"
            aria-label={t('notes.events.unlinkTitle')}
          >
            <h3 className="text-lg font-bold">{t('notes.events.unlinkTitle')}</h3>
            <p className="break-words font-medium">{vm.pendingUnlink.title}</p>
            <p className="text-sm text-slate-500">{t('notes.events.unlinkDescription')}</p>
            <div className="flex justify-end gap-2">
              <button
                className="secondary-button min-h-11"
                type="button"
                disabled={vm.isBusy}
                onClick={vm.closeUnlinkDialog}
              >
                {t('notes.events.cancel')}
              </button>
              <button
                className="primary-button min-h-11"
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
