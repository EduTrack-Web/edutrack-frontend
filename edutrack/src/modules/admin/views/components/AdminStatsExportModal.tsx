import { useState, type FormEvent } from 'react'

import type {
  AdminExportFormat,
  AdminPaperOrientation,
  AdminPaperSize,
  AdminStatsExportConfig,
} from '@/modules/admin/models/adminStatsExport'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { GlassSelect } from '@/shared/components/GlassSelect'
import { Icon } from '@/shared/components/Icon'

interface AdminStatsExportModalProps {
  isOpen: boolean
  isExporting: boolean
  onClose: () => void
  onExport: (config: AdminStatsExportConfig) => void
}

export function AdminStatsExportModal({
  isOpen,
  isExporting,
  onClose,
  onExport,
}: AdminStatsExportModalProps) {
  const { t } = useTranslation()
  const [format, setFormat] = useState<AdminExportFormat>('pdf')
  const [paperSize, setPaperSize] = useState<AdminPaperSize>('A4')
  const [orientation, setOrientation] = useState<AdminPaperOrientation>('portrait')
  const [includeHeaderFooter, setIncludeHeaderFooter] = useState(true)

  if (!isOpen) return null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onExport({
      format,
      action: 'download',
      paperSize,
      orientation,
      includeHeaderFooter,
    })
  }

  const handleDirectPrint = () => {
    onExport({
      format: 'pdf',
      action: 'print',
      paperSize,
      orientation,
      includeHeaderFooter,
    })
  }

  return (
    <div
      aria-labelledby="admin-stats-export-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
    >
      <form
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/10 dark:bg-palette-950"
        onClick={(event) => event.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-white/10">
          <div>
            <h2
              className="text-base font-bold text-palette-950 dark:text-white"
              id="admin-stats-export-title"
            >
              {t('admin.stats.exportModal.title')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t('admin.stats.exportModal.subtitle')}
            </p>
          </div>
          <button
            aria-label={t('admin.common.close')}
            className="grid size-9 shrink-0 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-200"
            onClick={onClose}
            type="button"
          >
            <Icon className="size-4" name="close" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t('admin.stats.exportModal.formatLabel')}
            </label>
            <GlassSelect<AdminExportFormat>
              ariaLabel={t('admin.stats.exportModal.formatLabel')}
              className="w-full !min-h-10 !rounded-xl !border-slate-200 !bg-white !px-3.5 !py-2 !text-sm !font-medium !shadow-none !backdrop-blur-none dark:!border-white/15 dark:!bg-slate-900 dark:!text-white"
              menuClassName="hover-scrollbar glass-select-menu--compact"
              onChange={setFormat}
              options={[
                { value: 'pdf', label: t('admin.stats.exportModal.formatPdf') },
                { value: 'xlsx', label: t('admin.stats.exportModal.formatExcel') },
                { value: 'csv', label: t('admin.stats.exportModal.formatCsv') },
              ]}
              value={format}
            />
          </div>

          {format === 'pdf' && (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('admin.stats.exportModal.paperSize')}
                  </label>
                  <GlassSelect<AdminPaperSize>
                    ariaLabel={t('admin.stats.exportModal.paperSize')}
                    className="w-full !min-h-10 !rounded-xl !border-slate-200 !bg-white !px-3.5 !py-2 !text-sm !font-medium !shadow-none !backdrop-blur-none dark:!border-white/15 dark:!bg-slate-900 dark:!text-white"
                    menuClassName="hover-scrollbar glass-select-menu--compact"
                    onChange={setPaperSize}
                    options={[
                      { value: 'A4', label: 'A4 (210 × 297 mm)' },
                      { value: 'A5', label: 'A5 (148 × 210 mm)' },
                      { value: 'Letter', label: 'Letter (216 × 279 mm)' },
                    ]}
                    value={paperSize}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('admin.stats.exportModal.orientation')}
                  </label>
                  <GlassSelect<AdminPaperOrientation>
                    ariaLabel={t('admin.stats.exportModal.orientation')}
                    className="w-full !min-h-10 !rounded-xl !border-slate-200 !bg-white !px-3.5 !py-2 !text-sm !font-medium !shadow-none !backdrop-blur-none dark:!border-white/15 dark:!bg-slate-900 dark:!text-white"
                    menuClassName="hover-scrollbar glass-select-menu--compact"
                    onChange={setOrientation}
                    options={[
                      { value: 'portrait', label: t('admin.stats.exportModal.portrait') },
                      { value: 'landscape', label: t('admin.stats.exportModal.landscape') },
                    ]}
                    value={orientation}
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                <input
                  checked={includeHeaderFooter}
                  className="size-4 rounded border-slate-300 text-palette-900 dark:text-palette-400"
                  onChange={(event) => setIncludeHeaderFooter(event.target.checked)}
                  type="checkbox"
                />
                <span>{t('admin.stats.exportModal.includeHeaderFooter')}</span>
              </label>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 px-5 py-3.5 dark:border-white/10">
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            disabled={isExporting}
            onClick={onClose}
            type="button"
          >
            {t('admin.common.close')}
          </button>
          {format === 'pdf' && (
            <button
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              disabled={isExporting}
              onClick={handleDirectPrint}
              type="button"
            >
              <svg
                aria-hidden="true"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect height="8" width="12" x="6" y="14" />
              </svg>
              <span>{t('admin.stats.exportModal.printAction')}</span>
            </button>
          )}
          <button
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-palette-950 disabled:opacity-60 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
            disabled={isExporting}
            type="submit"
          >
            <svg
              aria-hidden="true"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
            <span>
              {isExporting
                ? t('admin.stats.exportingCsv')
                : format === 'pdf'
                  ? t('admin.stats.exportModal.downloadPdf')
                  : format === 'xlsx'
                    ? t('admin.stats.exportModal.downloadExcel')
                    : t('admin.stats.exportModal.downloadCsv')}
            </span>
          </button>
        </div>
      </form>
    </div>
  )
}
