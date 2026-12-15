import type {
  CleanupTarget,
  MaintenanceDetailResult,
  MaintenanceDetailTarget,
  MaintenanceSummary,
} from '@/modules/admin/models/admin.types'
import { AdminErrorBanner } from '@/modules/admin/views/components/AdminErrorBanner'
import { AdminInfoHint } from '@/modules/admin/views/components/AdminInfoHint'
import { AdminModalShell } from '@/modules/admin/views/components/AdminModalShell'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface AdminMaintenancePanelProps {
  summary: MaintenanceSummary | null
  detail: MaintenanceDetailResult | null
  pendingDays: number
  notificationDays: number
  isLoading: boolean
  isLoadingDetail: boolean
  isRunningCleanup: boolean
  error: string | null
  confirmTarget: CleanupTarget | null
  onPendingDaysChange: (days: number) => void
  onNotificationDaysChange: (days: number) => void
  onRefresh: () => void
  onViewDetail: (target: MaintenanceDetailTarget) => void
  onCloseDetail: () => void
  onRequestCleanup: (target: CleanupTarget) => void
  onCancelCleanup: () => void
  onConfirmCleanup: () => void
}

const targetTitleKeyMap: Readonly<
  Record<CleanupTarget, `admin.maintenance.target.${CleanupTarget}`>
> = {
  pending_users: 'admin.maintenance.target.pending_users',
  expired_sessions_otps: 'admin.maintenance.target.expired_sessions_otps',
  expired_notes: 'admin.maintenance.target.expired_notes',
  old_notifications: 'admin.maintenance.target.old_notifications',
  all: 'admin.maintenance.target.all',
}

export function AdminMaintenancePanel({
  summary,
  detail,
  pendingDays,
  notificationDays,
  isLoading,
  isLoadingDetail,
  isRunningCleanup,
  error,
  confirmTarget,
  onPendingDaysChange,
  onNotificationDaysChange,
  onRefresh,
  onViewDetail,
  onCloseDetail,
  onRequestCleanup,
  onCancelCleanup,
  onConfirmCleanup,
}: AdminMaintenancePanelProps) {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const sessionsAndOtpsCount = summary
    ? summary.counts.expiredSessions + summary.counts.expiredOtps
    : 0

  return (
    <section aria-label={t('admin.maintenance.title')} className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h2 className="text-base font-bold text-palette-950 sm:text-lg dark:text-white">
            {t('admin.maintenance.title')}
          </h2>
          <p className="text-xs text-palette-950/70 dark:text-palette-100/75 sm:text-sm">
            {t('admin.maintenance.subtitle')}{' '}
            <span className="font-bold text-palette-950 dark:text-white">
              {summary ? summary.totalCleanableItems.toLocaleString(locale) : '—'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-50/90 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-400/40 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/25"
            disabled={!summary || summary.totalCleanableItems === 0 || isRunningCleanup || isLoading}
            onClick={() => onRequestCleanup('all')}
            type="button"
          >
            <Icon className="size-3.5" name="trash" />
            <span>{t('admin.maintenance.cleanAll')}</span>
          </button>
          <button
            aria-label={t('admin.common.refresh')}
            className="flex size-9 items-center justify-center rounded-xl border border-palette-200/80 bg-white/80 text-palette-950 hover:bg-palette-50 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
            disabled={isLoading}
            onClick={onRefresh}
            type="button"
          >
            <Icon className={`size-4 ${isLoading ? 'animate-spin' : ''}`} name="refresh" />
          </button>
        </div>
      </div>

      {error && (
        <AdminErrorBanner message={error} onRetry={onRefresh} retryLabel={t('admin.common.retry')} />
      )}

      {isLoading && !summary ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="h-36 animate-pulse rounded-2xl border border-palette-200/70 bg-white/60 p-4 dark:border-white/10 dark:bg-white/5"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {/* 1. Tài khoản pending quá hạn */}
          <article className="flex flex-col justify-between gap-4 rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs sm:p-5 dark:border-white/10 dark:bg-white/[0.04]">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-palette-950 dark:text-white">
                {t(targetTitleKeyMap.pending_users)}
                <AdminInfoHint text={t('admin.maintenance.hint.pendingUsers')} />
              </h3>
              <span className="shrink-0 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                {t('admin.maintenance.count.users', { count: summary?.counts.pendingUsers ?? 0 })}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-palette-950/10 pt-3 dark:border-white/10">
              <label className="flex items-center gap-2 text-xs font-semibold text-palette-950/80 dark:text-palette-100/80">
                <span>{t('admin.maintenance.overdueLabel')}</span>
                <select
                  aria-label={t(targetTitleKeyMap.pending_users)}
                  className="min-h-9 rounded-xl border border-palette-950/15 bg-white/80 px-2.5 text-xs font-medium text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
                  onChange={(event) => onPendingDaysChange(Number(event.target.value))}
                  value={pendingDays}
                >
                  <option value={7}>{t('admin.maintenance.daysOption', { days: 7 })}</option>
                  <option value={14}>{t('admin.maintenance.daysOption', { days: 14 })}</option>
                  <option value={30}>{t('admin.maintenance.daysOption', { days: 30 })}</option>
                </select>
              </label>
              <div className="flex items-center gap-2">
                <button
                  className="min-h-9 rounded-xl border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                  disabled={!summary || summary.counts.pendingUsers === 0}
                  onClick={() => onViewDetail('pending_users')}
                  type="button"
                >
                  {t('admin.common.detail')}
                </button>
                <button
                  className="min-h-9 rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-palette-950 disabled:opacity-40 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                  disabled={!summary || summary.counts.pendingUsers === 0 || isRunningCleanup}
                  onClick={() => onRequestCleanup('pending_users')}
                  type="button"
                >
                  {t('admin.maintenance.cleanThis')}
                </button>
              </div>
            </div>
          </article>

          {/* 2. Phiên & OTP đã thu hồi / hết hạn */}
          <article className="flex flex-col justify-between gap-4 rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs sm:p-5 dark:border-white/10 dark:bg-white/[0.04]">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-palette-950 dark:text-white">
                {t(targetTitleKeyMap.expired_sessions_otps)}
                <AdminInfoHint
                  text={t('admin.maintenance.hint.sessionsOtps', {
                    sessions: summary?.counts.expiredSessions ?? 0,
                    otps: summary?.counts.expiredOtps ?? 0,
                  })}
                />
              </h3>
              <span className="shrink-0 rounded-full bg-palette-950/10 px-3 py-1 text-xs font-bold text-palette-950 dark:bg-white/10 dark:text-white">
                {t('admin.maintenance.count.items', { count: sessionsAndOtpsCount })}
              </span>
            </div>

            <div className="flex justify-end gap-2 border-t border-palette-950/10 pt-3 dark:border-white/10">
              <button
                className="min-h-9 rounded-xl border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={sessionsAndOtpsCount === 0}
                onClick={() => onViewDetail('expired_sessions_otps')}
                type="button"
              >
                {t('admin.common.detail')}
              </button>
              <button
                className="min-h-9 rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-palette-950 disabled:opacity-40 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                disabled={sessionsAndOtpsCount === 0 || isRunningCleanup}
                onClick={() => onRequestCleanup('expired_sessions_otps')}
                type="button"
              >
                {t('admin.maintenance.cleanThis')}
              </button>
            </div>
          </article>

          {/* 3. Ghi chú quá hạn thùng rác */}
          <article className="flex flex-col justify-between gap-4 rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs sm:p-5 dark:border-white/10 dark:bg-white/[0.04]">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-palette-950 dark:text-white">
                {t(targetTitleKeyMap.expired_notes)}
                <AdminInfoHint text={t('admin.maintenance.hint.expiredNotes')} />
              </h3>
              <span className="shrink-0 rounded-full bg-palette-950/10 px-3 py-1 text-xs font-bold text-palette-950 dark:bg-white/10 dark:text-white">
                {t('admin.maintenance.count.notes', {
                  count: summary?.counts.expiredTrashedNotes ?? 0,
                })}
              </span>
            </div>

            <div className="flex justify-end gap-2 border-t border-palette-950/10 pt-3 dark:border-white/10">
              <button
                className="min-h-9 rounded-xl border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={!summary || summary.counts.expiredTrashedNotes === 0}
                onClick={() => onViewDetail('expired_notes')}
                type="button"
              >
                {t('admin.common.detail')}
              </button>
              <button
                className="min-h-9 rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-palette-950 disabled:opacity-40 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                disabled={!summary || summary.counts.expiredTrashedNotes === 0 || isRunningCleanup}
                onClick={() => onRequestCleanup('expired_notes')}
                type="button"
              >
                {t('admin.maintenance.cleanThis')}
              </button>
            </div>
          </article>

          {/* 4. Thông báo đã đọc cũ */}
          <article className="flex flex-col justify-between gap-4 rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs sm:p-5 dark:border-white/10 dark:bg-white/[0.04]">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-palette-950 dark:text-white">
                {t(targetTitleKeyMap.old_notifications)}
                <AdminInfoHint text={t('admin.maintenance.hint.oldNotifications')} />
              </h3>
              <span className="shrink-0 rounded-full bg-palette-950/10 px-3 py-1 text-xs font-bold text-palette-950 dark:bg-white/10 dark:text-white">
                {t('admin.maintenance.count.notifications', {
                  count: summary?.counts.oldReadNotifications ?? 0,
                })}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-palette-950/10 pt-3 dark:border-white/10">
              <label className="flex items-center gap-2 text-xs font-semibold text-palette-950/80 dark:text-palette-100/80">
                <span>{t('admin.maintenance.olderThanLabel')}</span>
                <select
                  aria-label={t(targetTitleKeyMap.old_notifications)}
                  className="min-h-9 rounded-xl border border-palette-950/15 bg-white/80 px-2.5 text-xs font-medium text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
                  onChange={(event) => onNotificationDaysChange(Number(event.target.value))}
                  value={notificationDays}
                >
                  <option value={30}>{t('admin.maintenance.daysOption', { days: 30 })}</option>
                  <option value={60}>{t('admin.maintenance.daysOption', { days: 60 })}</option>
                  <option value={90}>{t('admin.maintenance.daysOption', { days: 90 })}</option>
                </select>
              </label>
              <div className="flex items-center gap-2">
                <button
                  className="min-h-9 rounded-xl border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                  disabled={!summary || summary.counts.oldReadNotifications === 0}
                  onClick={() => onViewDetail('old_notifications')}
                  type="button"
                >
                  {t('admin.common.detail')}
                </button>
                <button
                  className="min-h-9 rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-palette-950 disabled:opacity-40 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                  disabled={!summary || summary.counts.oldReadNotifications === 0 || isRunningCleanup}
                  onClick={() => onRequestCleanup('old_notifications')}
                  type="button"
                >
                  {t('admin.maintenance.cleanThis')}
                </button>
              </div>
            </div>
          </article>
        </div>
      )}

      <AdminModalShell
        closeLabel={t('admin.common.close')}
        isOpen={Boolean(detail || isLoadingDetail)}
        maxWidthClass="max-w-2xl"
        onClose={onCloseDetail}
        subtitle={
          detail
            ? t('admin.maintenance.detailSummary', {
              shown: detail.items.length,
              total: detail.totalCount.toLocaleString(locale),
            })
            : undefined
        }
        title={detail ? t(targetTitleKeyMap[detail.target]) : t('admin.maintenance.detailLoading')}
        titleId="admin-cleanup-detail-title"
      >
        {isLoadingDetail && !detail ? (
          <div className="py-10 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
            {t('admin.maintenance.detailLoading')}
          </div>
        ) : detail && detail.items.length === 0 ? (
          <div className="py-10 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
            {t('admin.maintenance.detailEmpty')}
          </div>
        ) : (
          detail && (
            <ul className="mt-4 divide-y divide-palette-950/10 rounded-2xl border border-palette-950/10 dark:divide-white/10 dark:border-white/10">
              {detail.items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-palette-950 dark:text-white">
                      {item.primaryText}
                    </p>
                    <p className="truncate text-palette-950/70 dark:text-palette-100/75">
                      {item.secondaryText}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-palette-950/10 px-2.5 py-0.5 font-semibold text-palette-950 dark:bg-white/10 dark:text-white">
                      {item.badgeText}
                    </span>
                    <span className="text-palette-950/65 dark:text-palette-100/65">
                      {new Date(item.timestamp).toLocaleDateString(locale)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )
        )}

        <div className="mt-5 flex justify-end border-t border-palette-950/10 pt-4 dark:border-white/10">
          <button
            className="min-h-10 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            onClick={onCloseDetail}
            type="button"
          >
            {t('admin.common.close')}
          </button>
        </div>
      </AdminModalShell>

      <AdminModalShell
        closeLabel={t('admin.common.close')}
        isBusy={isRunningCleanup}
        isOpen={Boolean(confirmTarget)}
        maxWidthClass="max-w-md"
        onClose={onCancelCleanup}
        title={t('admin.maintenance.confirmTitle')}
        titleId="admin-cleanup-confirm-title"
      >
        {confirmTarget && (
          <>
            <p className="mt-2 text-sm text-palette-950/80 dark:text-palette-100/80">
              {t('admin.maintenance.confirmDesc', {
                target: t(targetTitleKeyMap[confirmTarget]),
              })}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                className="min-h-10 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isRunningCleanup}
                onClick={onCancelCleanup}
                type="button"
              >
                {t('admin.common.cancel')}
              </button>
              <button
                className="min-h-10 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                disabled={isRunningCleanup}
                onClick={onConfirmCleanup}
                type="button"
              >
                {isRunningCleanup
                  ? t('admin.maintenance.cleaning')
                  : t('admin.maintenance.confirmBtn')}
              </button>
            </div>
          </>
        )}
      </AdminModalShell>
    </section>
  )
}
