import type {
  AdminReportListItem,
  AdminReportsSummary,
  AdminUsersPagination,
  ReportReasonCategory,
  ViolationReportReasonFilter,
  ViolationReportStatus,
  ViolationReportStatusFilter,
} from '@/modules/admin/models/admin.types'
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

const statusMeta: Readonly<Record<ViolationReportStatus, { label: string; className: string }>> = {
  pending: {
    label: 'Chờ xử lý',
    className: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  resolved: {
    label: 'Đã xử lý',
    className: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  dismissed: {
    label: 'Không vi phạm',
    className: 'bg-slate-500/15 text-slate-700 dark:bg-slate-400/20 dark:text-slate-300',
  },
}

const reasonLabelMap: Readonly<Record<ReportReasonCategory, string>> = {
  spam: 'Spam',
  harassment: 'Quấy rối',
  inappropriate: 'Phản cảm',
  other: 'Khác',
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
  return (
    <section aria-label="Xử lý nội dung vi phạm" className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[
          { label: 'Tổng báo cáo', value: summary.total, accent: 'text-palette-950 dark:text-white' },
          { label: 'Đang chờ xử lý', value: summary.pending, accent: 'text-amber-600 dark:text-amber-300' },
          { label: 'Đã xử lý', value: summary.resolved, accent: 'text-emerald-600 dark:text-emerald-300' },
          { label: 'Không vi phạm', value: summary.dismissed, accent: 'text-slate-600 dark:text-slate-300' },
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
            aria-label="Lọc theo trạng thái báo cáo"
            className="min-h-11 rounded-2xl border border-palette-950/15 bg-white/80 px-3.5 text-sm text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
            onChange={(event) => onStatusChange(event.target.value as ViolationReportStatusFilter)}
            value={statusFilter}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ xử lý</option>
            <option value="resolved">Đã xử lý</option>
            <option value="dismissed">Không vi phạm</option>
          </select>

          <select
            aria-label="Lọc theo nhóm lý do"
            className="min-h-11 rounded-2xl border border-palette-950/15 bg-white/80 px-3.5 text-sm text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
            onChange={(event) => onReasonChange(event.target.value as ViolationReportReasonFilter)}
            value={reasonFilter}
          >
            <option value="all">Tất cả lý do</option>
            <option value="spam">Spam</option>
            <option value="harassment">Quấy rối / Xúc phạm</option>
            <option value="inappropriate">Nội dung không phù hợp</option>
            <option value="other">Lý do khác</option>
          </select>
        </div>

        <button
          aria-label="Làm mới danh sách báo cáo"
          className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
          disabled={isLoading}
          onClick={onRefresh}
          type="button"
        >
          <Icon className={`size-4 ${isLoading ? 'animate-spin' : ''}`} name="refresh" />
          <span>Làm mới</span>
        </button>
      </div>

      {error && (
        <div className="glass-panel flex flex-col gap-3 rounded-3xl border border-rose-500/30 p-4 text-sm text-rose-700 dark:text-rose-300 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Icon className="size-5 shrink-0" name="error" />
            <span>{error}</span>
          </div>
          <button
            className="min-h-11 rounded-xl bg-rose-500/15 px-4 py-2 text-xs font-bold hover:bg-rose-500/25"
            onClick={onRefresh}
            type="button"
          >
            Thử lại
          </button>
        </div>
      )}

      <div className="glass-panel overflow-hidden rounded-3xl">
        {isLoading && reports.length === 0 ? (
          <div className="p-6 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
            Đang tải danh sách báo cáo vi phạm...
          </div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center text-sm text-palette-950/75 dark:text-palette-100/80">
            Hiện không có báo cáo vi phạm nào phù hợp với bộ lọc.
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
                          {report.targetType === 'group_message' ? 'Nhóm' : 'Trực tiếp'}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.className}`}>
                        {meta.label}
                      </span>
                    </div>
                    <p className="line-clamp-2 rounded-xl bg-palette-950/5 p-2.5 text-xs text-palette-950/85 dark:bg-white/5 dark:text-palette-100/85">
                      {report.contentSnapshot}
                    </p>
                    <div className="flex items-center justify-between text-xs text-palette-950/70 dark:text-palette-100/75">
                      <span>
                        {reasonLabelMap[report.primaryReasonCategory]} · {report.reportCount} lượt
                      </span>
                      <button
                        className="min-h-11 rounded-2xl bg-palette-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-palette-400 dark:text-palette-950"
                        onClick={() => onOpenDetail(report.id)}
                        type="button"
                      >
                        Xem & xử lý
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
                    <th className="px-5 py-3.5 font-semibold">Người bị báo cáo</th>
                    <th className="px-4 py-3.5 font-semibold">Nội dung</th>
                    <th className="px-4 py-3.5 font-semibold">Lý do / Lượt</th>
                    <th className="px-4 py-3.5 font-semibold">Trạng thái</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Thao tác</th>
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
                            {report.targetType === 'group_message' ? 'Chat nhóm' : 'Chat 1-1'}
                          </p>
                        </td>
                        <td className="max-w-xs px-4 py-3.5">
                          <p className="line-clamp-2 text-xs text-palette-950/85 dark:text-palette-100/85">
                            {report.contentSnapshot}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <span className="font-semibold text-palette-950 dark:text-white">
                            {reasonLabelMap[report.primaryReasonCategory]}
                          </span>
                          <p className="text-palette-950/65 dark:text-palette-100/65">
                            {report.reportCount} lượt báo cáo
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${meta.className}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            className="min-h-8 rounded-lg bg-palette-900 px-3 py-1 text-xs font-semibold text-white hover:bg-palette-950 dark:bg-palette-400 dark:text-palette-950 dark:hover:bg-palette-100"
                            onClick={() => onOpenDetail(report.id)}
                            type="button"
                          >
                            {report.status === 'pending' ? 'Xem & xử lý' : 'Xem chi tiết'}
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

        {pagination.totalPages > 1 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-palette-950/10 px-4 py-3 text-xs dark:border-white/10 sm:flex-row sm:px-5">
            <p className="text-palette-950/70 dark:text-palette-100/75">
              Trang <span className="font-bold">{pagination.page}</span> / {pagination.totalPages} (
              {pagination.totalItems} báo cáo)
            </p>
            <div className="flex items-center gap-2">
              <button
                className="min-h-11 rounded-xl border border-palette-950/15 px-3.5 py-2 font-semibold text-palette-950 disabled:opacity-40 dark:border-white/15 dark:text-white"
                disabled={pagination.page <= 1 || isLoading}
                onClick={() => onPageChange(pagination.page - 1)}
                type="button"
              >
                Trước
              </button>
              <button
                className="min-h-11 rounded-xl border border-palette-950/15 px-3.5 py-2 font-semibold text-palette-950 disabled:opacity-40 dark:border-white/15 dark:text-white"
                disabled={pagination.page >= pagination.totalPages || isLoading}
                onClick={() => onPageChange(pagination.page + 1)}
                type="button"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
