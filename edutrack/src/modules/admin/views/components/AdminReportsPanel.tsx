import { type FormEvent, useState } from 'react'

import type {
  AdminReportListItem,
  AdminReportsSummary,
  AdminUsersPagination,
  BulkResolveReportsPayload,
  BulkViolationResolutionAction,
  ViolationReportReasonFilter,
  ViolationReportStatus,
  ViolationReportStatusFilter,
} from '@/modules/admin/models/admin.types'
import { AdminErrorBanner } from '@/modules/admin/views/components/AdminErrorBanner'
import { AdminModalShell } from '@/modules/admin/views/components/AdminModalShell'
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
  isBulkResolving: boolean
  selectedReportIds: string[]
  error: string | null
  onStatusChange: (status: ViolationReportStatusFilter) => void
  onReasonChange: (reason: ViolationReportReasonFilter) => void
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
  onRefresh: () => void
  onOpenDetail: (reportId: string) => void
  onToggleSelect: (reportId: string) => void
  onToggleSelectAllPending: () => void
  onClearSelection: () => void
  onBulkResolve: (payload: BulkResolveReportsPayload) => Promise<boolean>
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
  isBulkResolving,
  selectedReportIds,
  error,
  onStatusChange,
  onReasonChange,
  onPageChange,
  onLimitChange,
  onRefresh,
  onOpenDetail,
  onToggleSelect,
  onToggleSelectAllPending,
  onClearSelection,
  onBulkResolve,
}: AdminReportsPanelProps) {
  const { t } = useTranslation()
  const [bulkActionModal, setBulkActionModal] = useState<BulkViolationResolutionAction | null>(null)
  const [bulkNote, setBulkNote] = useState('')
  const [bulkDeleteContent, setBulkDeleteContent] = useState(true)
  const [bulkNoteError, setBulkNoteError] = useState<string | null>(null)

  const pendingOnPage = reports.filter((item) => item.status === 'pending')
  const allPendingSelected =
    pendingOnPage.length > 0 && pendingOnPage.every((item) => selectedReportIds.includes(item.id))

  const openBulkModal = (action: BulkViolationResolutionAction) => {
    setBulkActionModal(action)
    setBulkNote('')
    setBulkDeleteContent(action === 'delete_content')
    setBulkNoteError(null)
  }

  const closeBulkModal = () => {
    if (isBulkResolving) return
    setBulkActionModal(null)
    setBulkNoteError(null)
  }

  const handleBulkSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!bulkActionModal || selectedReportIds.length === 0) return

    const trimmedNote = bulkNote.trim()
    if (bulkActionModal === 'warn_user' && trimmedNote.length < 5) {
      setBulkNoteError(t('admin.reports.bulk.warnNoteRequired'))
      return
    }

    const succeeded = await onBulkResolve({
      reportIds: selectedReportIds,
      action: bulkActionModal,
      ...(trimmedNote ? { resolutionNote: trimmedNote } : {}),
      deleteContent:
        bulkActionModal === 'delete_content' ||
        (bulkActionModal === 'warn_user' && bulkDeleteContent),
    })
    if (succeeded) {
      setBulkActionModal(null)
    }
  }
  return (
    <section aria-label={t('admin.reports.sectionAria')} className="space-y-4 sm:space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[
          { label: t('admin.reports.summary.total'), value: summary.total, accent: 'text-palette-950 dark:text-white' },
          { label: t('admin.reports.summary.pending'), value: summary.pending, accent: 'text-amber-600 dark:text-amber-300' },
          { label: t('admin.reports.summary.resolved'), value: summary.resolved, accent: 'text-emerald-600 dark:text-emerald-300' },
          { label: t('admin.reports.summary.dismissed'), value: summary.dismissed, accent: 'text-slate-600 dark:text-slate-300' },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs dark:border-white/10 dark:bg-white/[0.04]">
            <p className="text-xs font-medium text-palette-950/70 dark:text-palette-100/75">
              {card.label}
            </p>
            <p className={`mt-1 text-2xl font-extrabold ${card.accent}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-white/[0.04]">
        <div className="grid grid-cols-1 gap-3 sm:flex sm:items-center">
          <select
            aria-label={t('admin.reports.filter.statusAll')}
            className="min-h-10 rounded-xl border border-palette-950/15 bg-white/80 px-3.5 text-sm font-medium text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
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
            className="min-h-10 rounded-xl border border-palette-950/15 bg-white/80 px-3.5 text-sm font-medium text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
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
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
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

      {selectedReportIds.length > 0 && (
        <div className="flex flex-col gap-3 rounded-2xl border border-palette-500/40 bg-palette-100/60 px-4 py-3 shadow-2xs dark:border-palette-200/30 dark:bg-palette-200/10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-bold text-palette-950 dark:text-white">
              {t('admin.reports.bulk.selectedCount', { count: selectedReportIds.length })}
            </span>
            <button
              className="text-xs font-semibold text-palette-700 underline-offset-2 hover:underline dark:text-palette-200"
              disabled={isBulkResolving}
              onClick={onClearSelection}
              type="button"
            >
              {t('admin.reports.bulk.clear')}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="min-h-9 rounded-xl border border-palette-950/15 bg-white/80 px-3 py-1.5 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:bg-palette-950/60 dark:text-white dark:hover:bg-white/10"
              disabled={isBulkResolving}
              onClick={() => openBulkModal('dismiss')}
              type="button"
            >
              {t('admin.reports.bulk.dismiss')}
            </button>
            <button
              className="min-h-9 rounded-xl border border-amber-500/40 bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-500/20 disabled:opacity-50 dark:text-amber-200"
              disabled={isBulkResolving}
              onClick={() => openBulkModal('delete_content')}
              type="button"
            >
              {t('admin.reports.bulk.deleteContent')}
            </button>
            <button
              className="min-h-9 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              disabled={isBulkResolving}
              onClick={() => openBulkModal('warn_user')}
              type="button"
            >
              {t('admin.reports.bulk.warnUser')}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-palette-200/80 bg-white/85 shadow-2xs dark:border-white/10 dark:bg-white/[0.04]">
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
                      <div className="flex min-w-0 items-start gap-2.5">
                        {report.status === 'pending' && (
                          <input
                            aria-label={t('admin.reports.bulk.selectItem', {
                              username: report.reportedUser.username,
                            })}
                            checked={selectedReportIds.includes(report.id)}
                            className="mt-1 size-4 shrink-0 rounded accent-palette-900 dark:accent-palette-200"
                            onChange={() => onToggleSelect(report.id)}
                            type="checkbox"
                          />
                        )}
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
                        className="min-h-9 rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white dark:bg-palette-200 dark:text-palette-950"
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
                    <th className="w-10 px-4 py-3.5">
                      <input
                        aria-label={t('admin.reports.bulk.selectAll')}
                        checked={allPendingSelected}
                        className="size-4 rounded accent-palette-900 dark:accent-palette-200 disabled:opacity-40"
                        disabled={pendingOnPage.length === 0 || isBulkResolving}
                        onChange={onToggleSelectAllPending}
                        type="checkbox"
                      />
                    </th>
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
                        <td className="w-10 px-4 py-3.5">
                          {report.status === 'pending' && (
                            <input
                              aria-label={t('admin.reports.bulk.selectItem', {
                                username: report.reportedUser.username,
                              })}
                              checked={selectedReportIds.includes(report.id)}
                              className="size-4 rounded accent-palette-900 dark:accent-palette-200"
                              onChange={() => onToggleSelect(report.id)}
                              type="checkbox"
                            />
                          )}
                        </td>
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
                            className="min-h-9 rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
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
          limit={pagination.limit}
          onLimitChange={onLimitChange}
          onPageChange={onPageChange}
          page={pagination.page}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
          unitLabel={t('admin.reports.unit')}
        />
      </div>

      <AdminModalShell
        closeLabel={t('admin.common.close')}
        isBusy={isBulkResolving}
        isOpen={Boolean(bulkActionModal)}
        maxWidthClass="max-w-md"
        onClose={closeBulkModal}
        title={t('admin.reports.bulk.modalTitle')}
        titleId="admin-bulk-resolve-title"
      >
        {bulkActionModal && (
          <form className="mt-3 space-y-4" noValidate onSubmit={(event) => void handleBulkSubmit(event)}>
            <p className="text-sm text-palette-950/80 dark:text-palette-100/80">
              {t('admin.reports.bulk.modalDesc', { count: selectedReportIds.length })}
            </p>
            <p className="rounded-xl bg-palette-950/5 px-3 py-2 text-xs font-semibold text-palette-950 dark:bg-white/5 dark:text-white">
              {t(`admin.reports.modal.action.${bulkActionModal}`)}
            </p>

            {bulkActionModal === 'warn_user' && (
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-palette-950 dark:text-white">
                <input
                  checked={bulkDeleteContent}
                  className="size-4 rounded accent-palette-900 dark:accent-palette-200"
                  onChange={(event) => setBulkDeleteContent(event.target.checked)}
                  type="checkbox"
                />
                <span>{t('admin.reports.modal.alsoDeleteContent')}</span>
              </label>
            )}

            <div className="space-y-1.5">
              <label
                className="block text-sm font-semibold text-palette-950 dark:text-white"
                htmlFor="bulk-resolution-note"
              >
                {bulkActionModal === 'warn_user' ? (
                  <>
                    {t('admin.reports.modal.warnNoteLabel')}{' '}
                    <span className="text-rose-500">*</span>
                  </>
                ) : (
                  t('admin.reports.modal.optionalNoteLabel')
                )}
              </label>
              <textarea
                aria-describedby={bulkNoteError ? 'bulk-resolution-note-error' : undefined}
                aria-invalid={Boolean(bulkNoteError)}
                className={`min-h-20 w-full rounded-2xl border bg-white/80 px-3.5 py-2 text-sm text-palette-950 outline-none dark:bg-palette-950/60 dark:text-white ${
                  bulkNoteError
                    ? 'border-rose-500 focus:border-rose-500'
                    : 'border-palette-950/15 focus:border-palette-600 dark:border-white/15'
                }`}
                id="bulk-resolution-note"
                maxLength={500}
                onChange={(event) => {
                  setBulkNote(event.target.value)
                  if (bulkNoteError) setBulkNoteError(null)
                }}
                placeholder={
                  bulkActionModal === 'warn_user'
                    ? t('admin.reports.modal.warnNotePlaceholder')
                    : t('admin.reports.modal.optionalNotePlaceholder')
                }
                value={bulkNote}
              />
              {bulkNoteError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400" id="bulk-resolution-note-error">
                  {bulkNoteError}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                className="min-h-10 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isBulkResolving}
                onClick={closeBulkModal}
                type="button"
              >
                {t('admin.common.cancel')}
              </button>
              <button
                className="min-h-10 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white hover:bg-palette-950 disabled:opacity-60 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                disabled={isBulkResolving}
                type="submit"
              >
                {isBulkResolving
                  ? t('admin.common.processing')
                  : t('admin.reports.bulk.confirmBtn', { count: selectedReportIds.length })}
              </button>
            </div>
          </form>
        )}
      </AdminModalShell>
    </section>
  )
}
