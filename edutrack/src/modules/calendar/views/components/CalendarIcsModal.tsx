import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '../../../../shared/components/Icon'
import type { CalendarCategory } from '../../models/calendar.types'
import { useCalendarIcsModalViewModel } from '../../viewmodels/useCalendarIcsModalViewModel'

interface CalendarIcsModalProps {
  isOpen: boolean
  category: CalendarCategory | null
  onClose: () => void
  onImported: () => void
}

export function CalendarIcsModal({
  isOpen,
  category,
  onClose,
  onImported,
}: CalendarIcsModalProps) {
  const { t } = useTranslation()
  const vm = useCalendarIcsModalViewModel({ category, onClose, onImported })

  if (!isOpen || !category) return null

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={vm.handleCancel}
      />

      <div
        aria-modal="true"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/10 dark:bg-[#021024]"
        role="dialog"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="grid size-9 shrink-0 place-items-center rounded-xl text-white shadow-xs"
              style={{ backgroundColor: category.color }}
            >
              <Icon className="size-4.5" name="calendar" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {t('calendar.ics.title', { name: category.name })}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('calendar.ics.subtitle')}
              </p>
            </div>
          </div>

          <button
            aria-label={t('calendar.common.close')}
            className="grid size-8 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
            onClick={vm.handleCancel}
            type="button"
          >
            <Icon className="size-4" name="close" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/5 space-y-2">
            <h3 className="text-xs font-bold text-slate-800 dark:text-white">
              {t('calendar.ics.exportTitle')}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('calendar.ics.exportDesc')}
            </p>
            <button
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 dark:hover:bg-white/15 disabled:opacity-60 dark:border-white/10 dark:bg-white/10 dark:text-white"
              disabled={vm.isExporting}
              onClick={() => void vm.handleExport()}
              type="button"
            >
              {vm.isExporting ? t('calendar.ics.exporting') : t('calendar.ics.exportButton')}
            </button>
          </div>

          {vm.canImportIcs ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/5 space-y-3">
              <div>
                <h3 className="text-xs font-bold text-slate-800 dark:text-white">
                  {t('calendar.ics.importTitle')}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('calendar.ics.importDesc')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/10 dark:text-white">
                  <span>{vm.pendingFile ? t('calendar.ics.chooseOtherFile') : t('calendar.ics.chooseFile')}</span>
                  <input
                    accept=".ics,text/calendar"
                    className="sr-only"
                    disabled={vm.isImporting}
                    onChange={(e) => void vm.handleSelectFile(e)}
                    type="file"
                  />
                </label>

                {vm.pendingFile && (
                  <button
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                    disabled={vm.isImporting}
                    onClick={vm.clearPendingFile}
                    type="button"
                  >
                    {t('calendar.ics.clearFile')}
                  </button>
                )}
              </div>

              {vm.pendingFile && (
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3 text-xs dark:border-blue-900/40 dark:bg-blue-950/30 space-y-1">
                  <p className="font-bold text-slate-800 dark:text-white">
                    {t('calendar.ics.selectedFile', { name: vm.pendingFile.name })}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    {t('calendar.ics.detectedPrefix')}{' '}
                    <span className="font-bold text-blue-600 dark:text-blue-400">
                      {vm.pendingFile.eventCount}
                    </span>{' '}
                    {vm.pendingFile.recurringCount > 0
                      ? t('calendar.ics.detectedRecurring', { count: vm.pendingFile.recurringCount })
                      : t('calendar.ics.detectedSingle')}{' '}
                    {t('calendar.ics.readyToImport', { name: category.name })}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
              {t('calendar.ics.readOnlyPrefix')} <strong>{t('calendar.ics.readOnlyRole')}</strong> {t('calendar.ics.readOnlySuffix')}
            </div>
          )}

          {vm.statusMessage && (
            <p
              className={`text-xs font-semibold ${vm.statusMessage.type === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
            >
              {vm.statusMessage.text}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5 dark:border-white/10 dark:bg-white/5 rounded-b-2xl">
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            disabled={vm.isImporting}
            onClick={vm.handleCancel}
            type="button"
          >
            {vm.pendingFile ? t('calendar.common.cancel') : t('calendar.common.close')}
          </button>

          {vm.canImportIcs && vm.pendingFile && (
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
              disabled={vm.isImporting}
              onClick={() => void vm.handleConfirmImport()}
              type="button"
            >
              {vm.isImporting ? t('calendar.ics.importing') : t('calendar.ics.confirmImport')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
