import { type FormEvent, useState } from 'react'

import type {
  AdminStatsOverview,
  StatsPreset,
  StatsTimeseriesPoint,
} from '@/modules/admin/models/admin.types'
import type { AdminStatsExportConfig } from '@/modules/admin/models/adminStatsExport'
import { AdminErrorBanner } from '@/modules/admin/views/components/AdminErrorBanner'
import { AdminStatsExportModal } from '@/modules/admin/views/components/AdminStatsExportModal'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface AdminStatsPanelProps {
  stats: AdminStatsOverview | null
  preset: StatsPreset
  fromDate: string
  toDate: string
  dateErrors: Readonly<Record<string, string>>
  isLoading: boolean
  isExporting: boolean
  error: string | null
  onSelectPreset: (preset: Exclude<StatsPreset, 'custom'>) => void
  onFromDateChange: (value: string) => void
  onToDateChange: (value: string) => void
  onApplyCustomRange: () => void
  onRefresh: () => void
  onExport: (config: AdminStatsExportConfig) => Promise<boolean>
}

type ChartMetric = 'total' | 'newUsers' | 'events' | 'tasks' | 'notes' | 'messages'

const presetButtons: ReadonlyArray<{ value: Exclude<StatsPreset, 'custom'>; label: string }> = [
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: '90d', label: '90 ngày' },
  { value: '365d', label: '1 năm' },
]

const metricOptions: ReadonlyArray<{ value: ChartMetric; label: string; colorClass: string }> = [
  { value: 'total', label: 'Tổng hoạt động', colorClass: 'bg-palette-900 dark:bg-palette-200' },
  { value: 'newUsers', label: 'Người dùng mới', colorClass: 'bg-emerald-500' },
  { value: 'events', label: 'Sự kiện', colorClass: 'bg-sky-500' },
  { value: 'tasks', label: 'Công việc', colorClass: 'bg-indigo-500' },
  { value: 'notes', label: 'Ghi chú', colorClass: 'bg-amber-500' },
  { value: 'messages', label: 'Tin nhắn', colorClass: 'bg-rose-500' },
]

const getPointValue = (point: StatsTimeseriesPoint, metric: ChartMetric): number => {
  if (metric === 'total') {
    return point.newUsers + point.events + point.tasks + point.notes + point.messages
  }
  return point[metric]
}

export function AdminStatsPanel({
  stats,
  preset,
  fromDate,
  toDate,
  dateErrors,
  isLoading,
  isExporting,
  error,
  onSelectPreset,
  onFromDateChange,
  onToDateChange,
  onApplyCustomRange,
  onRefresh,
  onExport,
}: AdminStatsPanelProps) {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const [selectedMetric, setSelectedMetric] = useState<ChartMetric>('total')
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  const handleExportSubmit = async (config: AdminStatsExportConfig) => {
    const succeeded = await onExport(config)
    if (succeeded) {
      setIsExportModalOpen(false)
    }
  }

  const handleCustomSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApplyCustomRange()
  }

  const activeMetricMeta =
    metricOptions.find((item) => item.value === selectedMetric) ?? {
      value: 'total' as const,
      label: 'Tổng hoạt động',
      colorClass: 'bg-palette-900 dark:bg-palette-200',
    }
  const points = stats?.timeseries ?? []
  const maxVal = Math.max(1, ...points.map((point) => getPointValue(point, selectedMetric)))
  const totalInChart = points.reduce((sum, point) => sum + getPointValue(point, selectedMetric), 0)

  return (
    <section aria-label="Thống kê hệ thống" className="space-y-4 sm:space-y-6">
      {/* Bộ lọc thời gian & Xuất báo cáo */}
      <div className="space-y-4 rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs sm:p-5 print:hidden dark:border-white/10 dark:bg-white/[0.04]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {presetButtons.map((item) => (
              <button
                key={item.value}
                className={`min-h-10 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  preset === item.value
                    ? 'bg-palette-900 text-white shadow-sm dark:bg-palette-200 dark:text-palette-950'
                    : 'border border-palette-950/15 text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10'
                }`}
                onClick={() => onSelectPreset(item.value)}
                type="button"
              >
                {t(`admin.stats.preset.${item.value}`)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-60 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30"
              disabled={isExporting || isLoading || !stats}
              onClick={() => setIsExportModalOpen(true)}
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
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
              <span>{isExporting ? t('admin.stats.exportingCsv') : t('admin.stats.exportButton')}</span>
            </button>
            <button
              aria-label={t('admin.common.refresh')}
              className="flex size-10 items-center justify-center rounded-xl border border-palette-950/15 text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              disabled={isLoading}
              onClick={onRefresh}
              type="button"
            >
              <Icon className={`size-4 ${isLoading ? 'animate-spin' : ''}`} name="refresh" />
            </button>
          </div>
        </div>

        <form
          className="grid grid-cols-1 gap-3 border-t border-palette-950/10 pt-4 dark:border-white/10 sm:grid-cols-3 sm:items-start"
          noValidate
          onSubmit={handleCustomSubmit}
        >
          <div className="space-y-1">
            <label
              className="block text-xs font-semibold text-palette-950/75 dark:text-palette-100/80"
              htmlFor="stats-from-date"
            >
              {t('admin.stats.fromDate')}
            </label>
            <input
              aria-describedby={dateErrors.from ? 'stats-from-error' : undefined}
              aria-invalid={Boolean(dateErrors.from)}
              className={`min-h-10 w-full rounded-xl border bg-white/80 px-3.5 text-sm font-medium text-palette-950 outline-none dark:bg-palette-950/60 dark:text-white ${
                dateErrors.from
                  ? 'border-rose-500 focus:border-rose-500'
                  : 'border-palette-950/15 focus:border-palette-600 dark:border-white/15'
              }`}
              id="stats-from-date"
              onChange={(event) => onFromDateChange(event.target.value)}
              type="date"
              value={fromDate}
            />
            {dateErrors.from && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400" id="stats-from-error">
                {dateErrors.from}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label
              className="block text-xs font-semibold text-palette-950/75 dark:text-palette-100/80"
              htmlFor="stats-to-date"
            >
              {t('admin.stats.toDate')}
            </label>
            <input
              aria-describedby={dateErrors.to ? 'stats-to-error' : undefined}
              aria-invalid={Boolean(dateErrors.to)}
              className={`min-h-10 w-full rounded-xl border bg-white/80 px-3.5 text-sm font-medium text-palette-950 outline-none dark:bg-palette-950/60 dark:text-white ${
                dateErrors.to
                  ? 'border-rose-500 focus:border-rose-500'
                  : 'border-palette-950/15 focus:border-palette-600 dark:border-white/15'
              }`}
              id="stats-to-date"
              onChange={(event) => onToDateChange(event.target.value)}
              type="date"
              value={toDate}
            />
            {dateErrors.to && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400" id="stats-to-error">
                {dateErrors.to}
              </p>
            )}
          </div>

          <div className="sm:pt-5">
            <button
              className="min-h-10 w-full rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 sm:w-auto"
              disabled={isLoading}
              type="submit"
            >
              {t('admin.stats.applyRange')}
            </button>
          </div>
        </form>
      </div>

      {error && (
        <AdminErrorBanner message={error} onRetry={onRefresh} retryLabel={t('admin.common.retry')} />
      )}

      {isLoading && !stats ? (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-28 animate-pulse rounded-2xl border border-palette-200/70 bg-white/60 p-5 dark:border-white/10 dark:bg-white/5" />
          ))}
        </div>
      ) : (
        stats && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
              <article className="rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs dark:border-white/10 dark:bg-white/[0.04]">
                <p className="text-xs font-semibold text-palette-950/70 dark:text-palette-100/75">
                  {t('admin.stats.kpi.usersTitle')}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-palette-950 dark:text-white">
                  {stats.users.total.toLocaleString(locale)}
                </p>
                <p className="mt-1.5 text-xs text-palette-950/70 dark:text-palette-100/75">
                  {t('admin.stats.kpi.newInPeriod')}{' '}
                  <span className="font-bold text-emerald-600 dark:text-emerald-300">+{stats.users.newInPeriod}</span> ·{' '}
                  {t('admin.stats.kpi.activeInPeriod')}{' '}
                  <span className="font-bold">{stats.users.activeInPeriod}</span>
                </p>
              </article>

              <article className="rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs dark:border-white/10 dark:bg-white/[0.04]">
                <p className="text-xs font-semibold text-palette-950/70 dark:text-palette-100/75">
                  {t('admin.stats.kpi.calendarTitle')}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-palette-950 dark:text-white">
                  {(stats.features.eventsCreated + stats.features.tasksCreated).toLocaleString(locale)}
                </p>
                <p className="mt-1.5 text-xs text-palette-950/70 dark:text-palette-100/75">
                  {t('admin.stats.kpi.calendarSub', {
                    events: stats.features.eventsCreated,
                    tasks: stats.features.tasksCreated,
                    rate: stats.features.taskCompletionRate,
                  })}
                </p>
              </article>

              <article className="rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs dark:border-white/10 dark:bg-white/[0.04]">
                <p className="text-xs font-semibold text-palette-950/70 dark:text-palette-100/75">
                  {t('admin.stats.kpi.notesChatTitle')}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-palette-950 dark:text-white">
                  {(stats.features.notesCreated + stats.features.messagesSent).toLocaleString(locale)}
                </p>
                <p className="mt-1.5 text-xs text-palette-950/70 dark:text-palette-100/75">
                  {t('admin.stats.kpi.notesChatSub', {
                    notes: stats.features.notesCreated,
                    messages: stats.features.messagesSent,
                  })}
                </p>
              </article>

              <article className="rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs dark:border-white/10 dark:bg-white/[0.04]">
                <p className="text-xs font-semibold text-palette-950/70 dark:text-palette-100/75">
                  {t('admin.stats.kpi.reportsTitle')}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-amber-600 dark:text-amber-300">
                  {stats.moderation.pendingReportsTotal.toLocaleString(locale)}
                </p>
                <p className="mt-1.5 text-xs text-palette-950/70 dark:text-palette-100/75">
                  {t('admin.stats.kpi.reportsSub', { count: stats.moderation.totalReportsInPeriod })}
                </p>
              </article>
            </div>

            {/* Biểu đồ xu hướng */}
            <div className="space-y-4 rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs sm:p-5 dark:border-white/10 dark:bg-white/[0.04]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-palette-950 dark:text-white sm:text-lg">
                    {stats.range.granularity === 'day'
                      ? t('admin.stats.chart.byDay')
                      : t('admin.stats.chart.byMonth')}
                  </h2>
                  <p className="text-xs text-palette-950/70 dark:text-palette-100/75">
                    {t(`admin.stats.metric.${selectedMetric}`)}:{' '}
                    <span className="font-bold">{totalInChart.toLocaleString(locale)}</span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 print:hidden">
                  {metricOptions.map((option) => (
                    <button
                      key={option.value}
                      className={`min-h-9 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                        selectedMetric === option.value
                          ? 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
                          : 'bg-palette-950/5 text-palette-950/80 hover:bg-palette-950/10 dark:bg-white/10 dark:text-palette-100'
                      }`}
                      onClick={() => setSelectedMetric(option.value)}
                      type="button"
                    >
                      {t(`admin.stats.metric.${option.value}`)}
                    </button>
                  ))}
                </div>
              </div>

              {totalInChart === 0 ? (
                <div className="rounded-2xl border border-dashed border-palette-950/15 py-10 text-center text-sm text-palette-950/65 dark:border-white/15 dark:text-palette-100/65">
                  {t('admin.stats.chart.empty')}
                </div>
              ) : (
                <div className="overflow-x-auto pb-2">
                  <div className="flex h-52 min-w-[460px] items-end gap-1.5 rounded-2xl bg-palette-950/[0.03] px-3 pt-6 pb-2 dark:bg-white/[0.03]">
                    {points.map((point) => {
                      const val = getPointValue(point, selectedMetric)
                      const heightPercent = val > 0 ? Math.max(6, Math.round((val / maxVal) * 100)) : 2
                      return (
                        <div
                          key={point.key}
                          className="group flex h-full min-w-5 flex-1 flex-col items-center justify-end gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-palette-600"
                          tabIndex={0}
                          title={`${point.key}: ${val}`}
                        >
                          <span className="text-[10px] font-bold text-palette-950/75 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 dark:text-palette-100">
                            {val}
                          </span>
                          <div
                            className={`w-full max-w-8 rounded-t-lg transition-all ${
                              val > 0
                                ? activeMetricMeta.colorClass
                                : 'bg-palette-950/10 dark:bg-white/10'
                            }`}
                            style={{ height: `${heightPercent}%` }}
                          />
                          <span className="truncate text-[10px] text-palette-950/65 dark:text-palette-100/65">
                            {point.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )
      )}

      <AdminStatsExportModal
        isExporting={isExporting}
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onExport={(config) => void handleExportSubmit(config)}
      />
    </section>
  )
}
