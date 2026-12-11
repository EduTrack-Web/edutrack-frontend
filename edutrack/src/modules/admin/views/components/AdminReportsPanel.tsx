import type {
  AdminReportListItem,
  AdminReportsSummary,
  AdminUsersPagination,
  ViolationReportReasonFilter,
  ViolationReportStatus,
  ViolationReportStatusFilter,
} from '@/modules/admin/models/admin.types'
import { AdminErrorBanner } from '@/modules/admin/views/components/AdminErrorBanner'
import { AdminPagination } from '@/modules/admin/views/components/AdminPagination'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface AdminReportsPanelProps {
  reports: AdminReportListItem[]
  summary: AdminReportsSummary
  pagination: AdminUsersPagination
  statusFilter: ViolationReportStatusFilter
  reasonFilter: ViolationReportReasonFilter
  isLoading: boolean
  error: string | null
  onStatusChange: (status: ViolationReportStatusFilter) => void
  onReasonChange: (reason: ViolationReportReasonFilter) => void
  onPageChange: (page: number) => void
  onRefresh: () => void
  onOpenDetail: (reportId: string) => void
}

const statusMeta: Readonly<
  Record<
    ViolationReportStatus,
    {
      labelKey: 'admin.reports.status.pending' | 'admin.reports.status.resolved' | 'admin.reports.status.dismissed'
      className: string
    }
  >
> = {
  pending: {
    labelKey: 'admin.reports.status.pending',
    className: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  resolved: {
    labelKey: 'admin.reports.status.resolved',
    className: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  dismissed: {
    labelKey: 'admin.reports.status.dismissed',
    className: 'bg-slate-500/15 text-slate-700 dark:bg-slate-400/20 dark:text-slate-300',
  },
}

export function AdminReportsPanel({
  reports,
  summary,
  pagination,
  statusFilter,
  reasonFilter,
  isLoading,
  error,
  onStatusChange,
  onReasonChange,
  onPageChange,
  onRefresh,
  onOpenDetail,
}: AdminReportsPanelProps) {
  const { t } = useTranslation()
  return (
    <section aria-label="Xử lý nội dung vi phạm" className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[
          { label: t('admin.reports.summary.total'), value: summary.total, accent: 'text-palette-950 dark:text-white' },
          { label: t('admin.reports.summary.pending'), value: summary.pending, accent: 'text-amber-600 dark:text-amber-300' },
          { label: t('admin.reports.summary.resolved'), value: summary.resolved, accent: 'text-emerald-600 dark:text-emerald-300' },
          { label: t('admin.reports.summary.dismissed'), value: summary.dismissed, accent: 'text-slate-600 dark:text-slate-300' },
        ].map((card) => (
          <div key={card.label} className="glass-panel rounded-3xl p-4 sm:p-5">
            <p className="text-xs font-medium text-palette-950/70 dark:text-palette-100/75">
              {card.label}
            </p>
            <p className={`mt-1 text-2xl font-extrabold ${card.accent}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="glass-panel flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:flex sm:items-center">
          <select
            aria-label={t('admin.reports.filter.statusAll')}
            className="min-h-11 rounded-2xl border border-palette-950/15 bg-white/80 px-3.5 text-sm text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
            onChange={(event) => onStatusChange(event.target.value as ViolationReportStatusFilter)}
            value={statusFilter}
          >
            <option value="all">{t('admin.reports.filter.statusAll')}</option>
            <option value="pending">{t('admin.reports.status.pending')}</option>
            <option value="resolved">{t('admin.reports.status.resolved')}</option>
            <option value="dismissed">{t('admin.reports.status.dismissed')}</option>
          </select>

          <select
            aria-label={t('admin.reports.filter.reasonAll')}
            className="min-h-11 rounded-2xl border border-palette-950/15 bg-white/80 px-3.5 text-sm text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
            onChange={(event) => onReasonChange(event.target.value as ViolationReportReasonFilter)}
            value={reasonFilter}
          >
            <option value="all">{t('admin.reports.filter.reasonAll')}</option>
            <option value="spam">{t('admin.reports.reason.spam')}</option>
            <option value="harassment">{t('admin.reports.reason.harassment')}</option>
            <option value="inappropriate">{t('admin.reports.reason.inappropriate')}</option>
            <option value="other">{t('admin.reports.reason.other')}</option>
          </select>
        </div>

        <button
          aria-label={t('admin.common.refresh')}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-palette-950/15 px-4 py-2 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
          disabled={isLoading}
          onClick={onRefresh}
          type="button"
        >
          <Icon className={`size-4 ${isLoading ? 'animate-spin' : ''}`} name="refresh" />
          <span>{t('admin.common.refresh')}</span>
        </button>
      </div>

      {error && (
        <AdminErrorBanner message={error} onRetry={onRefresh} retryLabel={t('admin.common.retry')} />
      )}

      <div className="glass-panel overflow-hidden rounded-3xl">
        {isLoading && reports.length === 0 ? (
          <div className="p-6 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
            {t('admin.reports.loading')}
          </div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center text-sm text-palette-950/75 dark:text-palette-100/80">
            {t('admin.reports.empty')}
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-palette-950/10 dark:divide-white/10 md:hidden">
              {reports.map((report) => {
                const meta = statusMeta[report.status]
                return (
                  <article key={report.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-palette-950 dark:text-white">
                          {report.reportedUser.fullName}
                        </p>
                        <p className="text-xs text-palette-950/70 dark:text-palette-100/75">
                          @{report.reportedUser.username} ·{' '}
                          {report.targetType === 'group_message'
                            ? t('admin.reports.modal.groupMsg')
                            : t('admin.reports.modal.directMsg')}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.className}`}>
                        {t(meta.labelKey)}
                      </span>
                    </div>
                    <p className="line-clamp-2 rounded-xl bg-palette-950/5 p-2.5 text-xs text-palette-950/85 dark:bg-white/5 dark:text-palette-100/85">
                      {report.contentSnapshot}
                    </p>
                    <div className="flex items-center justify-between text-xs text-palette-950/70 dark:text-palette-100/75">
                      <span>
                        {t(`admin.reports.reason.${report.primaryReasonCategory}`)} ·{' '}
                        {t('admin.reports.reportCountText', { count: report.reportCount })}
                      </span>
                      <button
                        className="min-h-11 rounded-2xl bg-palette-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-palette-400 dark:text-palette-950"
                        onClick={() => onOpenDetail(report.id)}
                        type="button"
                      >
                        {report.status === 'pending'
                          ? t('admin.reports.actionReview')
                          : t('admin.common.detail')}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-palette-950/10 bg-palette-950/5 text-xs uppercase tracking-wider text-palette-950/70 dark:border-white/10 dark:bg-white/5 dark:text-palette-100/75">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">{t('admin.reports.table.reportedUser')}</th>
                    <th className="px-4 py-3.5 font-semibold">{t('admin.reports.table.content')}</th>
                    <th className="px-4 py-3.5 font-semibold">
                      {t('admin.reports.table.reason')} / {t('admin.reports.table.count')}
                    </th>
                    <th className="px-4 py-3.5 font-semibold">{t('admin.reports.table.status')}</th>
                    <th className="px-5 py-3.5 text-right font-semibold">{t('admin.reports.table.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-palette-950/10 dark:divide-white/10">
                  {reports.map((report) => {
                    const meta = statusMeta[report.status]
                    return (
                      <tr
                        key={report.id}
                        className="transition-colors hover:bg-palette-950/[0.03] dark:hover:bg-white/[0.04]"
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-palette-950 dark:text-white">
                            {report.reportedUser.fullName}
                          </p>
                          <p className="text-xs text-palette-950/70 dark:text-palette-100/75">
                            @{report.reportedUser.username} ·{' '}
                            {report.targetType === 'group_message'
                              ? t('admin.reports.modal.groupMsg')
                              : t('admin.reports.modal.directMsg')}
                          </p>
                        </td>
                        <td className="max-w-xs px-4 py-3.5">
                          <p className="line-clamp-2 text-xs text-palette-950/85 dark:text-palette-100/85">
                            {report.contentSnapshot}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span className="font-semibold text-palette-950 dark:text-white">
                            {t(`admin.reports.reason.${report.primaryReasonCategory}`)}
                          </span>
                          <p className="text-palette-950/65 dark:text-palette-100/65">
                            {t('admin.reports.reportCountText', { count: report.reportCount })}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${meta.className}`}>
                            {t(meta.labelKey)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            className="min-h-11 rounded-lg bg-palette-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-palette-950 dark:bg-palette-400 dark:text-palette-950 dark:hover:bg-palette-100"
                            onClick={() => onOpenDetail(report.id)}
                            type="button"
                          >
                            {report.status === 'pending'
                              ? t('admin.reports.actionReview')
                              : t('admin.common.detail')}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <AdminPagination
          isLoading={isLoading}
          nextLabel={t('admin.common.next')}
          onPageChange={onPageChange}
          page={pagination.page}
          prevLabel={t('admin.common.prev')}
          summaryText={t('admin.common.pagination', {
            page: pagination.page,
            totalPages: pagination.totalPages,
            totalItems: pagination.totalItems,
            unit: t('admin.reports.unit'),
          })}
          totalPages={pagination.totalPages}
        />
      </div>
    </section>
  )
}
