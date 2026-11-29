import type { FormEvent } from 'react'

import type {
  AdminUserItem,
  AdminUserRoleFilter,
  AdminUserStatus,
  AdminUserStatusFilter,
  AdminUsersPagination,
  AdminUsersSummary,
} from '@/modules/admin/models/admin.types'
import { formatAvatarUrl } from '@/shared/api/httpClient'
import { Icon } from '@/shared/components/Icon'

interface AdminUsersPanelProps {
  currentUserId?: string
  users: AdminUserItem[]
  pagination: AdminUsersPagination
  summary: AdminUsersSummary
  searchInput: string
  statusFilter: AdminUserStatusFilter
  roleFilter: AdminUserRoleFilter
  isLoading: boolean
  error: string | null
  onSearchInputChange: (value: string) => void
  onApplySearch: () => void
  onResetFilters: () => void
  onStatusChange: (status: AdminUserStatusFilter) => void
  onRoleChange: (role: AdminUserRoleFilter) => void
  onPageChange: (page: number) => void
  onRefresh: () => void
  onViewDetail: (user: AdminUserItem) => void
  onRequestLock: (user: AdminUserItem) => void
  onRequestUnlock: (user: AdminUserItem) => void
}

const statusBadgeMap: Readonly<Record<AdminUserStatus, { label: string; className: string }>> = {
  active: {
    label: 'Hoạt động',
    className: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  pending: {
    label: 'Chờ xác minh',
    className: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  locked: {
    label: 'Đã khóa',
    className: 'bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
  },
}

function UserAvatar({ user }: { user: AdminUserItem }) {
  const src = formatAvatarUrl(user.avatarUrl)
  if (src) {
    return (
      <img
        alt={user.fullName}
        className="size-10 shrink-0 rounded-full object-cover ring-1 ring-palette-950/10 dark:ring-white/15"
        src={src}
      />
    )
  }
  const initial = user.fullName.trim().charAt(0).toUpperCase() || 'U'
  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-palette-900 text-sm font-bold text-white dark:bg-palette-400 dark:text-palette-950">
      {initial}
    </div>
  )
}

export function AdminUsersPanel({
  currentUserId,
  users,
  pagination,
  summary,
  searchInput,
  statusFilter,
  roleFilter,
  isLoading,
  error,
  onSearchInputChange,
  onApplySearch,
  onResetFilters,
  onStatusChange,
  onRoleChange,
  onPageChange,
  onRefresh,
  onViewDetail,
  onRequestLock,
  onRequestUnlock,
}: AdminUsersPanelProps) {
  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApplySearch()
  }

  const canLockUser = (target: AdminUserItem): boolean =>
    target.role !== 'admin' && target.id !== currentUserId && target.status === 'active'

  const canUnlockUser = (target: AdminUserItem): boolean =>
    target.role !== 'admin' && target.status === 'locked'

  return (
    <section aria-label="Quản lý tài khoản người dùng" className="space-y-4 sm:space-y-6">
      {/* Thống kê nhanh */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[
          { label: 'Tổng tài khoản', value: summary.total, accent: 'text-palette-950 dark:text-white' },
          { label: 'Đang hoạt động', value: summary.active, accent: 'text-emerald-600 dark:text-emerald-300' },
          { label: 'Chờ xác minh', value: summary.pending, accent: 'text-amber-600 dark:text-amber-300' },
          { label: 'Đã bị khóa', value: summary.locked, accent: 'text-rose-600 dark:text-rose-300' },
        ].map((card) => (
          <div key={card.label} className="glass-panel rounded-3xl p-4 sm:p-5">
            <p className="text-xs font-medium text-palette-950/70 dark:text-palette-100/75">
              {card.label}
            </p>
            <p className={`mt-1 text-2xl font-extrabold ${card.accent}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Bộ lọc & tìm kiếm */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5">
        <form
          className="flex flex-col gap-3 lg:flex-row lg:items-center"
          noValidate
          onSubmit={handleSearchSubmit}
        >
          <div className="relative flex-1">
            <Icon
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-palette-950/50 dark:text-palette-100/60"
              name="search"
            />
            <input
              aria-label="Tìm kiếm theo tên, username hoặc email"
              className="min-h-11 w-full rounded-2xl border border-palette-950/15 bg-white/80 py-2 pr-3.5 pl-10 text-sm text-palette-950 outline-none transition focus:border-palette-600 focus:ring-2 focus:ring-palette-400/30 dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
              onChange={(event) => onSearchInputChange(event.target.value)}
              placeholder="Tìm theo tên, username hoặc email..."
              type="search"
              value={searchInput}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-center">
            <select
              aria-label="Lọc theo trạng thái"
              className="min-h-11 rounded-2xl border border-palette-950/15 bg-white/80 px-3.5 text-sm text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
              onChange={(event) => onStatusChange(event.target.value as AdminUserStatusFilter)}
              value={statusFilter}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="pending">Chờ xác minh</option>
              <option value="locked">Đã khóa</option>
            </select>

            <select
              aria-label="Lọc theo vai trò"
              className="min-h-11 rounded-2xl border border-palette-950/15 bg-white/80 px-3.5 text-sm text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
              onChange={(event) => onRoleChange(event.target.value as AdminUserRoleFilter)}
              value={roleFilter}
            >
              <option value="all">Tất cả vai trò</option>
              <option value="user">Người dùng</option>
              <option value="admin">Quản trị viên</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              className="min-h-9 flex-1 rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-palette-950 dark:bg-palette-400 dark:text-palette-950 dark:hover:bg-palette-100 sm:flex-none"
              type="submit"
            >
              Tìm kiếm
            </button>
            <button
              className="min-h-9 rounded-xl border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              onClick={onResetFilters}
              type="button"
            >
              Đặt lại
            </button>
            <button
              aria-label="Làm mới danh sách người dùng"
              className="flex size-9 items-center justify-center rounded-xl border border-palette-950/15 text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              disabled={isLoading}
              onClick={onRefresh}
              type="button"
            >
              <Icon className={`size-4 ${isLoading ? 'animate-spin' : ''}`} name="refresh" />
            </button>
          </div>
        </form>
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

      {/* Danh sách người dùng */}
      <div className="glass-panel overflow-hidden rounded-3xl">
        {isLoading && users.length === 0 ? (
          <div className="p-6 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
            Đang tải danh sách tài khoản...
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-sm font-medium text-palette-950/75 dark:text-palette-100/80">
              Không tìm thấy tài khoản nào phù hợp với bộ lọc hiện tại.
            </p>
            <button
              className="min-h-11 rounded-2xl bg-palette-900/10 px-4 py-2 text-sm font-semibold text-palette-900 hover:bg-palette-900/20 dark:bg-white/10 dark:text-white"
              onClick={onResetFilters}
              type="button"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="divide-y divide-palette-950/10 dark:divide-white/10 md:hidden">
              {users.map((item) => {
                const statusMeta = statusBadgeMap[item.status]
                return (
                  <article key={item.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <UserAvatar user={item} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-palette-950 dark:text-white">
                            {item.fullName}
                          </p>
                          <p className="truncate text-xs text-palette-950/70 dark:text-palette-100/75">
                            @{item.username}
                          </p>
                          <p className="truncate text-xs text-palette-950/65 dark:text-palette-100/70">
                            {item.email}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-palette-950/70 dark:text-palette-100/75">
                      <span className="rounded-lg bg-palette-950/5 px-2 py-1 font-medium dark:bg-white/10">
                        {item.role === 'admin' ? 'Admin' : 'User'}
                      </span>
                      <span className="rounded-lg bg-palette-950/5 px-2 py-1 font-medium dark:bg-white/10">
                        {item.authProvider === 'google' ? 'Google' : 'Email'}
                      </span>
                      <span>Phiên: {item.activeSessionsCount}</span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        className="min-h-9 flex-1 rounded-xl border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 dark:border-white/15 dark:text-white"
                        onClick={() => onViewDetail(item)}
                        type="button"
                      >
                        Chi tiết
                      </button>
                      {canLockUser(item) && (
                        <button
                          className="min-h-9 flex-1 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300"
                          onClick={() => onRequestLock(item)}
                          type="button"
                        >
                          Khóa
                        </button>
                      )}
                      {canUnlockUser(item) && (
                        <button
                          className="min-h-9 flex-1 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                          onClick={() => onRequestUnlock(item)}
                          type="button"
                        >
                          Mở khóa
                        </button>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-palette-950/10 bg-palette-950/5 text-xs uppercase tracking-wider text-palette-950/70 dark:border-white/10 dark:bg-white/5 dark:text-palette-100/75">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Người dùng</th>
                    <th className="px-4 py-3.5 font-semibold">Vai trò</th>
                    <th className="px-4 py-3.5 font-semibold">Trạng thái</th>
                    <th className="px-4 py-3.5 font-semibold">Đăng nhập</th>
                    <th className="px-4 py-3.5 font-semibold">Phiên</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-palette-950/10 dark:divide-white/10">
                  {users.map((item) => {
                    const statusMeta = statusBadgeMap[item.status]
                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-palette-950/[0.03] dark:hover:bg-white/[0.04]"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <UserAvatar user={item} />
                            <div className="min-w-0">
                              <p className="truncate font-bold text-palette-950 dark:text-white">
                                {item.fullName}
                              </p>
                              <p className="truncate text-xs text-palette-950/70 dark:text-palette-100/75">
                                @{item.username} · {item.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              item.role === 'admin'
                                ? 'bg-palette-900/15 text-palette-900 dark:bg-palette-400/20 dark:text-palette-100'
                                : 'bg-palette-950/5 text-palette-950/80 dark:bg-white/10 dark:text-palette-100'
                            }`}
                          >
                            {item.role === 'admin' ? 'Admin' : 'User'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-palette-950/75 dark:text-palette-100/80">
                          <div>{item.authProvider === 'google' ? 'Google OAuth' : 'Email / Password'}</div>
                          <div className="text-[11px] opacity-75">
                            {item.lastLoginAt
                              ? new Date(item.lastLoginAt).toLocaleDateString('vi-VN')
                              : 'Chưa đăng nhập'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-palette-950 dark:text-white">
                          {item.activeSessionsCount}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              className="min-h-8 rounded-lg border border-palette-950/15 px-2.5 py-1 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                              onClick={() => onViewDetail(item)}
                              type="button"
                            >
                              Chi tiết
                            </button>
                            {canLockUser(item) && (
                              <button
                                aria-label={`Khóa tài khoản ${item.username}`}
                                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/12 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-500/20 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                                onClick={() => onRequestLock(item)}
                                type="button"
                              >
                                <Icon className="size-3.5" name="lock" />
                                <span>Khóa</span>
                              </button>
                            )}
                            {canUnlockUser(item) && (
                              <button
                                aria-label={`Mở khóa tài khoản ${item.username}`}
                                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                                onClick={() => onRequestUnlock(item)}
                                type="button"
                              >
                                <Icon className="size-3.5" name="unlock" />
                                <span>Mở khóa</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Phân trang */}
        {pagination.totalPages > 1 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-palette-950/10 px-4 py-3 text-xs dark:border-white/10 sm:flex-row sm:px-5">
            <p className="text-palette-950/70 dark:text-palette-100/75">
              Trang <span className="font-bold">{pagination.page}</span> / {pagination.totalPages} (
              {pagination.totalItems} tài khoản)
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
