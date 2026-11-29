import type {
  CleanupTarget,
  MaintenanceDetailResult,
  MaintenanceDetailTarget,
  MaintenanceSummary,
} from '@/modules/admin/models/admin.types'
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

const targetTitleMap: Readonly<Record<CleanupTarget, string>> = {
  pending_users: 'Tài khoản chưa kích hoạt',
  expired_sessions_otps: 'Phiên & mã xác nhận cũ',
  expired_notes: 'Ghi chú hết hạn trong thùng rác',
  old_notifications: 'Thông báo đã đọc cũ',
  all: 'Tất cả dữ liệu thừa',
}

function InfoHint({ text }: { text: string }) {
  return (
    <span
      aria-label={text}
      className="ml-1 inline-flex size-4 cursor-help items-center justify-center rounded-full bg-palette-950/10 text-[10px] font-bold text-palette-950/70 dark:bg-white/15 dark:text-palette-100"
      title={text}
    >
      *
    </span>
  )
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
  const sessionsAndOtpsCount = summary
    ? summary.counts.expiredSessions + summary.counts.expiredOtps
    : 0

  return (
    <section aria-label="Dọn dẹp dữ liệu thừa" className="space-y-4 sm:space-y-6">
      <div className="glass-panel flex flex-col gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-palette-950 dark:text-white">
            Dọn dẹp dữ liệu thừa hệ thống
          </h2>
          <p className="text-xs text-palette-950/70 dark:text-palette-100/75 sm:text-sm">
            Tổng bản ghi có thể dọn an toàn:{' '}
            <span className="font-bold text-palette-950 dark:text-white">
              {summary ? summary.totalCleanableItems.toLocaleString('vi-VN') : '—'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/20 disabled:opacity-50 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300"
            disabled={!summary || summary.totalCleanableItems === 0 || isRunningCleanup || isLoading}
            onClick={() => onRequestCleanup('all')}
            type="button"
          >
            <Icon className="size-3.5" name="trash" />
            <span>Dọn tất cả</span>
          </button>
          <button
            aria-label="Quét lại dữ liệu thừa"
            className="flex size-9 items-center justify-center rounded-xl border border-palette-950/15 text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            disabled={isLoading}
            onClick={onRefresh}
            type="button"
          >
            <Icon className={`size-4 ${isLoading ? 'animate-spin' : ''}`} name="refresh" />
          </button>
        </div>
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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* 1. Tài khoản pending quá hạn */}
        <article className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-bold text-palette-950 dark:text-white">
              {targetTitleMap.pending_users}
              <InfoHint text="Xóa các tài khoản đăng ký nhưng chưa xác nhận email quá ngưỡng ngày đã chọn. Không ảnh hưởng tài khoản đang hoạt động hoặc bị khóa." />
            </h3>
            <span className="shrink-0 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
              {summary?.counts.pendingUsers ?? 0} tài khoản
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-palette-950/10 pt-3 dark:border-white/10">
            <label className="flex items-center gap-2 text-xs font-semibold text-palette-950/80 dark:text-palette-100/80">
              <span>Quá hạn:</span>
              <select
                aria-label="Ngưỡng ngày tài khoản chờ xác minh"
                className="min-h-10 rounded-xl border border-palette-950/15 bg-white/80 px-2.5 text-xs text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
                onChange={(event) => onPendingDaysChange(Number(event.target.value))}
                value={pendingDays}
              >
                <option value={7}>7 ngày</option>
                <option value={14}>14 ngày</option>
                <option value={30}>30 ngày</option>
              </select>
            </label>
            <div className="flex items-center gap-2">
              <button
                className="min-h-8 rounded-lg border border-palette-950/15 px-2.5 py-1 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={!summary || summary.counts.pendingUsers === 0}
                onClick={() => onViewDetail('pending_users')}
                type="button"
              >
                Chi tiết
              </button>
              <button
                className="min-h-8 rounded-lg bg-palette-900 px-3 py-1 text-xs font-semibold text-white hover:bg-palette-950 disabled:opacity-40 dark:bg-palette-400 dark:text-palette-950"
                disabled={!summary || summary.counts.pendingUsers === 0 || isRunningCleanup}
                onClick={() => onRequestCleanup('pending_users')}
                type="button"
              >
                Dọn mục này
              </button>
            </div>
          </div>
        </article>

        {/* 2. Phiên & OTP đã thu hồi / hết hạn */}
        <article className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-bold text-palette-950 dark:text-white">
              {targetTitleMap.expired_sessions_otps}
              <InfoHint
                text={`Xóa phiên đã đăng xuất/hết hạn (${summary?.counts.expiredSessions ?? 0}) và mã xác nhận đã dùng hoặc quá hạn (${summary?.counts.expiredOtps ?? 0}).`}
              />
            </h3>
            <span className="shrink-0 rounded-full bg-palette-950/10 px-3 py-1 text-xs font-bold text-palette-950 dark:bg-white/10 dark:text-white">
              {sessionsAndOtpsCount} mục
            </span>
          </div>

          <div className="flex justify-end gap-2 border-t border-palette-950/10 pt-3 dark:border-white/10">
            <button
              className="min-h-8 rounded-lg border border-palette-950/15 px-2.5 py-1 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              disabled={sessionsAndOtpsCount === 0}
              onClick={() => onViewDetail('expired_sessions_otps')}
              type="button"
            >
              Chi tiết
            </button>
            <button
              className="min-h-8 rounded-lg bg-palette-900 px-3 py-1 text-xs font-semibold text-white hover:bg-palette-950 disabled:opacity-40 dark:bg-palette-400 dark:text-palette-950"
              disabled={sessionsAndOtpsCount === 0 || isRunningCleanup}
              onClick={() => onRequestCleanup('expired_sessions_otps')}
              type="button"
            >
              Dọn mục này
            </button>
          </div>
        </article>

        {/* 3. Ghi chú quá hạn thùng rác */}
        <article className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-bold text-palette-950 dark:text-white">
              {targetTitleMap.expired_notes}
              <InfoHint text="Xóa vĩnh viễn các ghi chú trong thùng rác đã quá thời hạn lưu trữ và ảnh đính kèm." />
            </h3>
            <span className="shrink-0 rounded-full bg-palette-950/10 px-3 py-1 text-xs font-bold text-palette-950 dark:bg-white/10 dark:text-white">
              {summary?.counts.expiredTrashedNotes ?? 0} ghi chú
            </span>
          </div>

          <div className="flex justify-end gap-2 border-t border-palette-950/10 pt-3 dark:border-white/10">
            <button
              className="min-h-8 rounded-lg border border-palette-950/15 px-2.5 py-1 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              disabled={!summary || summary.counts.expiredTrashedNotes === 0}
              onClick={() => onViewDetail('expired_notes')}
              type="button"
            >
              Chi tiết
            </button>
            <button
              className="min-h-8 rounded-lg bg-palette-900 px-3 py-1 text-xs font-semibold text-white hover:bg-palette-950 disabled:opacity-40 dark:bg-palette-400 dark:text-palette-950"
              disabled={!summary || summary.counts.expiredTrashedNotes === 0 || isRunningCleanup}
              onClick={() => onRequestCleanup('expired_notes')}
              type="button"
            >
              Dọn mục này
            </button>
          </div>
        </article>

        {/* 4. Thông báo đã đọc cũ */}
        <article className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-bold text-palette-950 dark:text-white">
              {targetTitleMap.old_notifications}
              <InfoHint text="Xóa các thông báo đã đọc cũ hơn ngưỡng ngày đã chọn. Thông báo chưa đọc luôn được giữ lại." />
            </h3>
            <span className="shrink-0 rounded-full bg-palette-950/10 px-3 py-1 text-xs font-bold text-palette-950 dark:bg-white/10 dark:text-white">
              {summary?.counts.oldReadNotifications ?? 0} thông báo
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-palette-950/10 pt-3 dark:border-white/10">
            <label className="flex items-center gap-2 text-xs font-semibold text-palette-950/80 dark:text-palette-100/80">
              <span>Cũ hơn:</span>
              <select
                aria-label="Ngưỡng ngày thông báo đã đọc"
                className="min-h-9 rounded-xl border border-palette-950/15 bg-white/80 px-2.5 text-xs text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
                onChange={(event) => onNotificationDaysChange(Number(event.target.value))}
                value={notificationDays}
              >
                <option value={30}>30 ngày</option>
                <option value={60}>60 ngày</option>
                <option value={90}>90 ngày</option>
              </select>
            </label>
            <div className="flex items-center gap-2">
              <button
                className="min-h-8 rounded-lg border border-palette-950/15 px-2.5 py-1 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={!summary || summary.counts.oldReadNotifications === 0}
                onClick={() => onViewDetail('old_notifications')}
                type="button"
              >
                Chi tiết
              </button>
              <button
                className="min-h-8 rounded-lg bg-palette-900 px-3 py-1 text-xs font-semibold text-white hover:bg-palette-950 disabled:opacity-40 dark:bg-palette-400 dark:text-palette-950"
                disabled={!summary || summary.counts.oldReadNotifications === 0 || isRunningCleanup}
                onClick={() => onRequestCleanup('old_notifications')}
                type="button"
              >
                Dọn mục này
              </button>
            </div>
          </div>
        </article>
      </div>

      {(detail || isLoadingDetail) && (
        <div
          aria-labelledby="admin-cleanup-detail-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs"
          role="dialog"
        >
          <div className="glass-panel max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  className="text-lg font-bold text-palette-950 dark:text-white"
                  id="admin-cleanup-detail-title"
                >
                  {detail ? targetTitleMap[detail.target] : 'Đang tải danh sách...'}
                </h3>
                {detail && (
                  <p className="mt-0.5 text-xs text-palette-950/70 dark:text-palette-100/75">
                    Hiển thị {detail.items.length} / {detail.totalCount.toLocaleString('vi-VN')} mục
                  </p>
                )}
              </div>
              <button
                aria-label="Đóng chi tiết dữ liệu thừa"
                className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-palette-950/70 hover:bg-palette-950/10 dark:text-palette-100/80 dark:hover:bg-white/10"
                onClick={onCloseDetail}
                type="button"
              >
                <Icon className="size-5" name="close" />
              </button>
            </div>

            {isLoadingDetail && !detail ? (
              <div className="py-10 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
                Đang tải danh sách chi tiết...
              </div>
            ) : detail && detail.items.length === 0 ? (
              <div className="py-10 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
                Không có mục nào cần dọn.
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
                          {new Date(item.timestamp).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )
            )}

            <div className="mt-5 flex justify-end border-t border-palette-950/10 pt-4 dark:border-white/10">
              <button
                className="min-h-11 rounded-2xl border border-palette-950/15 px-5 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                onClick={onCloseDetail}
                type="button"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmTarget && (
        <div
          aria-labelledby="admin-cleanup-confirm-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs"
          role="dialog"
        >
          <div className="glass-panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="admin-cleanup-confirm-title"
            >
              Xác nhận dọn dữ liệu thừa
            </h3>
            <p className="mt-2 text-sm text-palette-950/80 dark:text-palette-100/80">
              Bạn sắp xóa dữ liệu thuộc mục{' '}
              <span className="font-semibold">{targetTitleMap[confirmTarget]}</span>. Thao tác này
              không thể hoàn tác.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                className="min-h-11 rounded-2xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isRunningCleanup}
                onClick={onCancelCleanup}
                type="button"
              >
                Hủy
              </button>
              <button
                className="min-h-11 rounded-2xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                disabled={isRunningCleanup}
                onClick={onConfirmCleanup}
                type="button"
              >
                {isRunningCleanup ? 'Đang dọn...' : 'Xác nhận dọn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
