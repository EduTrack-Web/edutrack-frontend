import type { FormEvent } from 'react'

import type {
  AdminUserItem,
  AdminUserRole,
  AdminUserStatus,
} from '@/modules/admin/models/admin.types'
import { formatAvatarUrl } from '@/shared/api/httpClient'
import { Icon } from '@/shared/components/Icon'

interface AdminUserModalsProps {
  detailUser: AdminUserItem | null
  onCloseDetail: () => void
  onOpenLockFromDetail: (user: AdminUserItem) => void
  onOpenUnlockFromDetail: (user: AdminUserItem) => void
  onOpenRoleChangeFromDetail: (user: AdminUserItem, nextRole: AdminUserRole) => void
  onOpenRevokeSessionsFromDetail: (user: AdminUserItem) => void
  currentUserId?: string
  lockTarget: AdminUserItem | null
  lockReason: string
  lockReasonError: string | null
  onLockReasonChange: (value: string) => void
  onCloseLock: () => void
  onSubmitLock: () => void
  unlockTarget: AdminUserItem | null
  onCloseUnlock: () => void
  onSubmitUnlock: () => void
  roleChangeTarget: { user: AdminUserItem; nextRole: AdminUserRole } | null
  onCloseRoleChange: () => void
  onSubmitRoleChange: () => void
  revokeSessionsTarget: AdminUserItem | null
  onCloseRevokeSessions: () => void
  onSubmitRevokeSessions: () => void
  isSubmitting: boolean
}

const formatDateTime = (iso?: string): string => {
  if (!iso) return 'Chưa ghi nhận'
  return new Date(iso).toLocaleString('vi-VN')
}

const statusLabelMap: Readonly<Record<AdminUserStatus, { label: string; className: string }>> = {
  active: {
    label: 'Đang hoạt động',
    className: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  pending: {
    label: 'Chờ xác minh',
    className: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  locked: {
    label: 'Đã bị khóa',
    className: 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  },
}

export function AdminUserModals({
  detailUser,
  onCloseDetail,
  onOpenLockFromDetail,
  onOpenUnlockFromDetail,
  onOpenRoleChangeFromDetail,
  onOpenRevokeSessionsFromDetail,
  currentUserId,
  lockTarget,
  lockReason,
  lockReasonError,
  onLockReasonChange,
  onCloseLock,
  onSubmitLock,
  unlockTarget,
  onCloseUnlock,
  onSubmitUnlock,
  roleChangeTarget,
  onCloseRoleChange,
  onSubmitRoleChange,
  revokeSessionsTarget,
  onCloseRevokeSessions,
  onSubmitRevokeSessions,
  isSubmitting,
}: AdminUserModalsProps) {
  const handleLockFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmitLock()
  }

  return (
    <>
      {detailUser && (() => {
        const avatarSrc = formatAvatarUrl(detailUser.avatarUrl)
        const statusMeta = statusLabelMap[detailUser.status]
        const canRevokeSessions =
          detailUser.id !== currentUserId && detailUser.activeSessionsCount > 0
        const canPromoteAdmin =
          detailUser.id !== currentUserId &&
          detailUser.role === 'user' &&
          detailUser.status === 'active' &&
          detailUser.emailVerified
        const canDemoteAdmin = detailUser.id !== currentUserId && detailUser.role === 'admin'
        const canLock =
          detailUser.role !== 'admin' &&
          detailUser.id !== currentUserId &&
          detailUser.status === 'active'
        const canUnlock = detailUser.role !== 'admin' && detailUser.status === 'locked'
        const hasAdminActions =
          canRevokeSessions || canPromoteAdmin || canDemoteAdmin || canLock || canUnlock

        return (
          <div
            aria-labelledby="admin-user-detail-title"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs"
            role="dialog"
          >
            <div className="glass-panel max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  {avatarSrc ? (
                    <img
                      alt={detailUser.fullName}
                      className="size-12 shrink-0 rounded-2xl object-cover ring-1 ring-palette-950/10 dark:ring-white/15"
                      src={avatarSrc}
                    />
                  ) : (
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-palette-900 text-base font-bold text-white dark:bg-palette-400 dark:text-palette-950">
                      {detailUser.fullName.trim().charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className="truncate text-lg font-bold text-palette-950 dark:text-white"
                        id="admin-user-detail-title"
                      >
                        {detailUser.fullName}
                      </h3>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-palette-950/70 dark:text-palette-100/75">
                      @{detailUser.username} · {detailUser.email}
                    </p>
                  </div>
                </div>
                <button
                  aria-label="Đóng chi tiết tài khoản"
                  className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-palette-950/70 hover:bg-palette-950/10 dark:text-palette-100/80 dark:hover:bg-white/10"
                  onClick={onCloseDetail}
                  type="button"
                >
                  <Icon className="size-5" name="close" />
                </button>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-3.5 rounded-2xl bg-palette-950/[0.04] p-4 text-sm dark:bg-white/[0.05] sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">Vai trò</dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {detailUser.role === 'admin' ? 'Quản trị viên' : 'Người dùng'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    Phương thức đăng nhập
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {detailUser.authProvider === 'google' ? 'Google OAuth' : 'Email / Mật khẩu'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    Phiên đang hoạt động
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {detailUser.activeSessionsCount} phiên
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    Xác minh email
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {detailUser.emailVerified ? 'Đã xác minh' : 'Chưa xác minh'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    Đăng nhập gần nhất
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {formatDateTime(detailUser.lastLoginAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">Ngày tạo</dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {formatDateTime(detailUser.createdAt)}
                  </dd>
                </div>
                {detailUser.organization && (
                  <div>
                    <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                      Tổ chức / Trường
                    </dt>
                    <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                      {detailUser.organization}
                    </dd>
                  </div>
                )}
                {detailUser.fieldOfStudy && (
                  <div>
                    <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                      Chuyên ngành
                    </dt>
                    <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                      {detailUser.fieldOfStudy}
                    </dd>
                  </div>
                )}
              </dl>

              {detailUser.status === 'locked' && (
                <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-800 dark:text-rose-200">
                  <p className="font-bold">Thông tin khóa tài khoản</p>
                  <p className="mt-1">Lý do: {detailUser.lockReason || 'Không có ghi chú'}</p>
                  <p className="mt-0.5">Thời điểm: {formatDateTime(detailUser.lockedAt)}</p>
                </div>
              )}

              {hasAdminActions && (
                <div className="mt-5 space-y-2.5 border-t border-palette-950/10 pt-4 dark:border-white/10">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-palette-950/60 dark:text-palette-100/65">
                    Thao tác quản trị
                  </p>
                  <div className="flex flex-wrap items-center justify-start gap-2">
                    {canRevokeSessions && (
                      <button
                        className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-200"
                        onClick={() => onOpenRevokeSessionsFromDetail(detailUser)}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="refresh" />
                        <span>Đăng xuất thiết bị</span>
                      </button>
                    )}
                    {canPromoteAdmin && (
                      <button
                        className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-palette-700/35 bg-palette-900/10 px-2.5 py-1 text-xs font-semibold text-palette-900 transition hover:bg-palette-900/20 dark:border-palette-400/35 dark:bg-palette-400/15 dark:text-palette-100 dark:hover:bg-palette-400/25"
                        onClick={() => onOpenRoleChangeFromDetail(detailUser, 'admin')}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="admin" />
                        <span>Cấp quyền Admin</span>
                      </button>
                    )}
                    {canDemoteAdmin && (
                      <button
                        className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-palette-950/20 px-2.5 py-1 text-xs font-semibold text-palette-950 transition hover:bg-palette-950/5 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
                        onClick={() => onOpenRoleChangeFromDetail(detailUser, 'user')}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="account" />
                        <span>Chuyển về User</span>
                      </button>
                    )}
                    {canLock && (
                      <button
                        className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/12 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                        onClick={() => onOpenLockFromDetail(detailUser)}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="lock" />
                        <span>Khóa tài khoản</span>
                      </button>
                    )}
                    {canUnlock && (
                      <button
                        className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                        onClick={() => onOpenUnlockFromDetail(detailUser)}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="unlock" />
                        <span>Mở khóa tài khoản</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      })()}

      {lockTarget && (
        <div
          aria-labelledby="admin-lock-user-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs"
          role="dialog"
        >
          <form
            className="glass-panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6"
            noValidate
            onSubmit={handleLockFormSubmit}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  className="text-lg font-bold text-palette-950 dark:text-white"
                  id="admin-lock-user-title"
                >
                  Khóa tài khoản người dùng
                </h3>
                <p className="mt-1 text-xs text-palette-950/70 dark:text-palette-100/75">
                  Tài khoản <span className="font-semibold">{lockTarget.fullName}</span> (@
                  {lockTarget.username}) sẽ bị đăng xuất khỏi toàn bộ thiết bị ngay lập tức.
                </p>
              </div>
              <button
                aria-label="Đóng hộp thoại khóa tài khoản"
                className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-palette-950/70 hover:bg-palette-950/10 dark:text-palette-100/80 dark:hover:bg-white/10"
                disabled={isSubmitting}
                onClick={onCloseLock}
                type="button"
              >
                <Icon className="size-5" name="close" />
              </button>
            </div>

            <div className="mt-4 space-y-1.5">
              <label
                className="block text-sm font-semibold text-palette-950 dark:text-white"
                htmlFor="admin-lock-reason"
              >
                Lý do khóa tài khoản <span className="text-rose-500">*</span>
              </label>
              <textarea
                aria-describedby={lockReasonError ? 'admin-lock-reason-error' : undefined}
                aria-invalid={Boolean(lockReasonError)}
                className={`min-h-28 w-full rounded-2xl border bg-white/80 px-3.5 py-2.5 text-sm text-palette-950 outline-none transition dark:bg-palette-950/60 dark:text-white ${
                  lockReasonError
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/25'
                    : 'border-palette-950/15 focus:border-palette-600 focus:ring-2 focus:ring-palette-400/30 dark:border-white/15'
                }`}
                id="admin-lock-reason"
                maxLength={500}
                onChange={(event) => onLockReasonChange(event.target.value)}
                placeholder="Nhập lý do khóa (từ 5 đến 500 ký tự)..."
                value={lockReason}
              />
              {lockReasonError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400" id="admin-lock-reason-error">
                  {lockReasonError}
                </p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                className="min-h-11 rounded-2xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isSubmitting}
                onClick={onCloseLock}
                type="button"
              >
                Hủy
              </button>
              <button
                className="min-h-11 rounded-2xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? 'Đang xử lý...' : 'Xác nhận khóa'}
              </button>
            </div>
          </form>
        </div>
      )}

      {unlockTarget && (
        <div
          aria-labelledby="admin-unlock-user-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs"
          role="dialog"
        >
          <div className="glass-panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="admin-unlock-user-title"
            >
              Mở khóa tài khoản
            </h3>
            <p className="mt-2 text-sm text-palette-950/80 dark:text-palette-100/80">
              Bạn có chắc muốn mở khóa tài khoản{' '}
              <span className="font-semibold">{unlockTarget.fullName}</span> (@{unlockTarget.username}
              )? Người dùng sẽ có thể đăng nhập lại bình thường.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                className="min-h-11 rounded-2xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isSubmitting}
                onClick={onCloseUnlock}
                type="button"
              >
                Hủy
              </button>
              <button
                className="min-h-11 rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                disabled={isSubmitting}
                onClick={onSubmitUnlock}
                type="button"
              >
                {isSubmitting ? 'Đang mở khóa...' : 'Xác nhận mở khóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {roleChangeTarget && (
        <div
          aria-labelledby="admin-role-change-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs"
          role="dialog"
        >
          <div className="glass-panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="admin-role-change-title"
            >
              {roleChangeTarget.nextRole === 'admin'
                ? 'Cấp quyền Quản trị viên'
                : 'Thu hồi quyền Quản trị viên'}
            </h3>
            <p className="mt-2 text-sm text-palette-950/80 dark:text-palette-100/80">
              {roleChangeTarget.nextRole === 'admin' ? (
                <>
                  Tài khoản <span className="font-semibold">{roleChangeTarget.user.fullName}</span>{' '}
                  (@{roleChangeTarget.user.username}) sẽ có toàn quyền truy cập khu vực Quản trị và
                  được đăng xuất để áp dụng vai trò mới.
                </>
              ) : (
                <>
                  Tài khoản <span className="font-semibold">{roleChangeTarget.user.fullName}</span>{' '}
                  (@{roleChangeTarget.user.username}) sẽ được chuyển về người dùng tiêu chuẩn và
                  được đăng xuất để áp dụng vai trò mới.
                </>
              )}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                className="min-h-11 rounded-2xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isSubmitting}
                onClick={onCloseRoleChange}
                type="button"
              >
                Hủy
              </button>
              <button
                className="min-h-11 rounded-2xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white hover:bg-palette-950 disabled:opacity-60 dark:bg-palette-400 dark:text-palette-950"
                disabled={isSubmitting}
                onClick={onSubmitRoleChange}
                type="button"
              >
                {isSubmitting ? 'Đang cập nhật...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}

      {revokeSessionsTarget && (
        <div
          aria-labelledby="admin-revoke-sessions-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs"
          role="dialog"
        >
          <div className="glass-panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="admin-revoke-sessions-title"
            >
              Đăng xuất toàn bộ thiết bị
            </h3>
            <p className="mt-2 text-sm text-palette-950/80 dark:text-palette-100/80">
              Thu hồi toàn bộ {revokeSessionsTarget.activeSessionsCount} phiên đăng nhập đang hoạt
              động của <span className="font-semibold">{revokeSessionsTarget.fullName}</span> (@
              {revokeSessionsTarget.username})? Tài khoản vẫn giữ nguyên trạng thái hoạt động.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                className="min-h-11 rounded-2xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isSubmitting}
                onClick={onCloseRevokeSessions}
                type="button"
              >
                Hủy
              </button>
              <button
                className="min-h-11 rounded-2xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                disabled={isSubmitting}
                onClick={onSubmitRevokeSessions}
                type="button"
              >
                {isSubmitting ? 'Đang thu hồi...' : 'Xác nhận thu hồi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
