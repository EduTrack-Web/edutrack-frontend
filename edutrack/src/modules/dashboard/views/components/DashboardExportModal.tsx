import { useState } from 'react'

import type {
  DashboardExportConfig,
  ExportFormat,
  MarginPreset,
  PaperOrientation,
  PaperSize,
} from '@/modules/dashboard/models/dashboardExport'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { GlassSelect } from '@/shared/components/GlassSelect'
import { Icon } from '@/shared/components/Icon'

interface DashboardExportModalProps {
  isOpen: boolean
  onClose: () => void
  onExport: (config: DashboardExportConfig) => void | Promise<void>
}

export function DashboardExportModal({ isOpen, onClose, onExport }: DashboardExportModalProps) {
  const { t } = useTranslation()

  const [format, setFormat] = useState<ExportFormat>('pdf')
  const [paperSize, setPaperSize] = useState<PaperSize>('A4')
  const [orientation, setOrientation] = useState<PaperOrientation>('portrait')
  const [marginPreset, setMarginPreset] = useState<MarginPreset>('normal')
  const [customMargins, setCustomMargins] = useState({ top: 20, right: 20, bottom: 20, left: 20 })
  const [includeHeaderFooter, setIncludeHeaderFooter] = useState(true)

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onExport({
      format,
      action: 'download',
      paperSize,
      orientation,
      marginPreset,
      customMargins,
      includeHeaderFooter,
    })
    onClose()
  }

  const handleDirectPrint = () => {
    onExport({
      format: 'pdf',
      action: 'print',
      paperSize,
      orientation,
      marginPreset,
      customMargins,
      includeHeaderFooter,
    })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-2xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dashboard-export-title"
      onClick={onClose}
    >
      <form
        noValidate
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/10 dark:bg-palette-950"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-white/10">
          <div>
            <h2
              id="dashboard-export-title"
              className="text-base font-bold text-palette-950 dark:text-white"
            >
              {t('dashboard.export.modalTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t('dashboard.export.modalSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('dashboard.export.cancel')}
            className="grid size-9 shrink-0 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
          >
            <Icon className="size-4" name="close" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {t('dashboard.export.formatLabel')}
            </label>
            <GlassSelect<ExportFormat>
              ariaLabel={t('dashboard.export.formatLabel')}
              className="w-full !min-h-10 !rounded-xl !border-slate-200 !bg-white !px-3.5 !py-2 !text-sm !font-medium !shadow-none !backdrop-blur-none dark:!border-white/15 dark:!bg-slate-900 dark:!text-white"
              menuClassName="hover-scrollbar glass-select-menu--compact"
              value={format}
              onChange={setFormat}
              options={[
                { value: 'pdf', label: t('dashboard.export.formatPdf') },
                { value: 'xlsx', label: t('dashboard.export.formatExcel') },
                { value: 'csv', label: t('dashboard.export.formatCsv') },
              ]}
            />
          </div>

          {format === 'pdf' && (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('dashboard.export.paperSize')}
                  </label>
                  <GlassSelect<PaperSize>
                    ariaLabel={t('dashboard.export.paperSize')}
                    className="w-full !min-h-10 !rounded-xl !border-slate-200 !bg-white !px-3.5 !py-2 !text-sm !font-medium !shadow-none !backdrop-blur-none dark:!border-white/15 dark:!bg-slate-900 dark:!text-white"
                    menuClassName="hover-scrollbar glass-select-menu--compact"
                    value={paperSize}
                    onChange={setPaperSize}
                    options={[
                      { value: 'A4', label: 'A4 (210 × 297 mm)' },
                      { value: 'A5', label: 'A5 (148 × 210 mm)' },
                      { value: 'Letter', label: 'Letter (216 × 279 mm)' },
                    ]}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {t('dashboard.export.orientation')}
                  </label>
                  <GlassSelect<PaperOrientation>
                    ariaLabel={t('dashboard.export.orientation')}
                    className="w-full !min-h-10 !rounded-xl !border-slate-200 !bg-white !px-3.5 !py-2 !text-sm !font-medium !shadow-none !backdrop-blur-none dark:!border-white/15 dark:!bg-slate-900 dark:!text-white"
                    menuClassName="hover-scrollbar glass-select-menu--compact"
                    value={orientation}
                    onChange={setOrientation}
                    options={[
                      { value: 'portrait', label: t('dashboard.export.portrait') },
                      { value: 'landscape', label: t('dashboard.export.landscape') },
                    ]}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {t('dashboard.export.marginPreset')}
                </label>
                <GlassSelect<MarginPreset>
                  ariaLabel={t('dashboard.export.marginPreset')}
                  className="w-full !min-h-10 !rounded-xl !border-slate-200 !bg-white !px-3.5 !py-2 !text-sm !font-medium !shadow-none !backdrop-blur-none dark:!border-white/15 dark:!bg-slate-900 dark:!text-white"
                  menuClassName="hover-scrollbar glass-select-menu--compact"
                  value={marginPreset}
                  onChange={setMarginPreset}
                  options={[
                    { value: 'normal', label: t('dashboard.export.marginNormal') },
                    { value: 'narrow', label: t('dashboard.export.marginNarrow') },
                    { value: 'wide', label: t('dashboard.export.marginWide') },
                    { value: 'custom', label: t('dashboard.export.marginCustom') },
                  ]}
                />
              </div>

              {marginPreset === 'custom' && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(['top', 'right', 'bottom', 'left'] as const).map((side) => {
                    const labelKey =
                      side === 'top'
                        ? 'dashboard.export.marginTop'
                        : side === 'right'
                          ? 'dashboard.export.marginRight'
                          : side === 'bottom'
                            ? 'dashboard.export.marginBottom'
                            : 'dashboard.export.marginLeft'
                    return (
                      <label key={side} className="space-y-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <span>{t(labelKey)}</span>
                        <input
                          type="number"
                          min={5}
                          max={50}
                          value={customMargins[side]}
                          onChange={(e) =>
                            setCustomMargins((prev) => ({
                              ...prev,
                              [side]: Number(e.target.value),
                            }))
                          }
                          className="h-8.5 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                        />
                      </label>
                    )
                  })}
                </div>
              )}

              <label className="flex cursor-pointer items-center gap-2 pt-0.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={includeHeaderFooter}
                  onChange={(e) => setIncludeHeaderFooter(e.target.checked)}
                  className="size-4 rounded border-slate-300 text-palette-900 dark:text-palette-400"
                />
                <span>{t('dashboard.export.includeHeaderFooter')}</span>
              </label>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 px-5 py-3.5 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            {t('dashboard.export.cancel')}
          </button>
          {format === 'pdf' && (
            <button
              type="button"
              onClick={handleDirectPrint}
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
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
                <rect width="12" height="8" x="6" y="14" />
              </svg>
              <span>{t('dashboard.export.printAction')}</span>
            </button>
          )}
          <button
            type="submit"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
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
              {format === 'pdf'
                ? t('dashboard.export.submitPdf')
                : format === 'xlsx'
                  ? t('dashboard.export.submitExcel')
                  : t('dashboard.export.submitCsv')}
            </span>
          </button>
        </div>
      </form>
    </div>
  )
}
