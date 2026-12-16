import type { FormEvent } from 'react'

import type {
  AdminUserItem,
  AdminUserRoleFilter,
  AdminUserSortBy,
  AdminUserSortOrder,
  AdminUserStatus,
  AdminUserStatusFilter,
  AdminUsersPagination,
  AdminUsersSummary,
} from '@/modules/admin/models/admin.types'
import { AdminErrorBanner } from '@/modules/admin/views/components/AdminErrorBanner'
import { AdminPagination } from '@/modules/admin/views/components/AdminPagination'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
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
  sortBy: AdminUserSortBy
  sortOrder: AdminUserSortOrder
  isLoading: boolean
  error: string | null
  onSearchInputChange: (value: string) => void
  onApplySearch: () => void
  onResetFilters: () => void
  onStatusChange: (status: AdminUserStatusFilter) => void
  onRoleChange: (role: AdminUserRoleFilter) => void
  onSortChange: (sortBy: AdminUserSortBy, sortOrder: AdminUserSortOrder) => void
  onPageChange: (page: number) => void
  onLimitChange: (limit: number) => void
  onRefresh: () => void
  onViewDetail: (user: AdminUserItem) => void
  onRequestLock: (user: AdminUserItem) => void
  onRequestUnlock: (user: AdminUserItem) => void
}

const statusBadgeMap: Readonly<
  Record<
    AdminUserStatus,
    {
      labelKey: 'admin.users.status.active' | 'admin.users.status.pending' | 'admin.users.status.locked'
      className: string
    }
  >
> = {
  active: {
    labelKey: 'admin.users.status.active',
    className: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  pending: {
    labelKey: 'admin.users.status.pending',
    className: 'bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  },
  locked: {
    labelKey: 'admin.users.status.locked',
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
    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-palette-900 text-sm font-bold text-white dark:bg-palette-200 dark:text-palette-950">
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
  sortBy,
  sortOrder,
  isLoading,
  error,
  onSearchInputChange,
  onApplySearch,
  onResetFilters,
  onStatusChange,
  onRoleChange,
  onSortChange,
  onPageChange,
  onLimitChange,
  onRefresh,
  onViewDetail,
  onRequestLock,
  onRequestUnlock,
}: AdminUsersPanelProps) {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onApplySearch()
  }

  const canLockUser = (target: AdminUserItem): boolean =>
    target.role !== 'admin' && target.id !== currentUserId && target.status === 'active'

  const canUnlockUser = (target: AdminUserItem): boolean =>
    target.role !== 'admin' && target.status === 'locked'

  return (
    <section aria-label={t('admin.users.sectionAria')} className="space-y-4 sm:space-y-6">
      {/* Thống kê nhanh */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[
          { label: t('admin.users.summary.total'), value: summary.total, accent: 'text-palette-950 dark:text-white' },
          { label: t('admin.users.summary.active'), value: summary.active, accent: 'text-emerald-600 dark:text-emerald-300' },
          { label: t('admin.users.summary.pending'), value: summary.pending, accent: 'text-amber-600 dark:text-amber-300' },
          { label: t('admin.users.summary.locked'), value: summary.locked, accent: 'text-rose-600 dark:text-rose-300' },
        ].map((card) => (
          <div key={card.label} className="rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs dark:border-white/10 dark:bg-white/[0.04]">
            <p className="text-xs font-medium text-palette-950/70 dark:text-palette-100/75">
              {card.label}
            </p>
            <p className={`mt-1 text-2xl font-extrabold ${card.accent}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Bộ lọc & tìm kiếm */}
      <div className="rounded-2xl border border-palette-200/80 bg-white/85 p-4 shadow-2xs dark:border-white/10 dark:bg-white/[0.04]">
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
              aria-label={t('admin.users.searchPlaceholder')}
              className="min-h-10 w-full rounded-xl border border-palette-950/15 bg-white/80 py-2 pr-3.5 pl-10 text-sm font-medium text-palette-950 outline-none transition focus:border-palette-600 focus:ring-2 focus:ring-palette-400/30 dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
              onChange={(event) => onSearchInputChange(event.target.value)}
              placeholder={t('admin.users.searchPlaceholder')}
              type="search"
              value={searchInput}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:items-center">
            <select
              aria-label={t('admin.users.filter.statusAll')}
              className="min-h-10 rounded-xl border border-palette-950/15 bg-white/80 px-3.5 text-sm font-medium text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
              onChange={(event) => onStatusChange(event.target.value as AdminUserStatusFilter)}
              value={statusFilter}
            >
              <option value="all">{t('admin.users.filter.statusAll')}</option>
              <option value="active">{t('admin.users.status.active')}</option>
              <option value="pending">{t('admin.users.status.pending')}</option>
              <option value="locked">{t('admin.users.status.locked')}</option>
            </select>

            <select
              aria-label={t('admin.users.filter.roleAll')}
              className="min-h-10 rounded-xl border border-palette-950/15 bg-white/80 px-3.5 text-sm font-medium text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
              onChange={(event) => onRoleChange(event.target.value as AdminUserRoleFilter)}
              value={roleFilter}
            >
              <option value="all">{t('admin.users.filter.roleAll')}</option>
              <option value="user">{t('admin.users.role.user')}</option>
              <option value="admin">{t('admin.users.role.admin')}</option>
            </select>

            <select
              aria-label={t('admin.users.sort.newest')}
              className="min-h-10 rounded-xl border border-palette-950/15 bg-white/80 px-3.5 text-sm font-medium text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
              onChange={(event) => {
                const [nextSortBy, nextSortOrder] = event.target.value.split(':') as [
                  AdminUserSortBy,
                  AdminUserSortOrder,
                ]
                onSortChange(nextSortBy, nextSortOrder)
              }}
              value={`${sortBy}:${sortOrder}`}
            >
              <option value="createdAt:desc">{t('admin.users.sort.newest')}</option>
              <option value="createdAt:asc">{t('admin.users.sort.oldest')}</option>
              <option value="fullName:asc">{t('admin.users.sort.nameAsc')}</option>
              <option value="fullName:desc">{t('admin.users.sort.nameDesc')}</option>
              <option value="role:asc">{t('admin.users.sort.role')}</option>
              <option value="status:asc">{t('admin.users.sort.status')}</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              className="min-h-10 flex-1 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 sm:flex-none"
              type="submit"
            >
              {t('admin.users.searchButton')}
            </button>
            <button
              className="min-h-10 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              onClick={onResetFilters}
              type="button"
            >
              {t('admin.users.resetFilters')}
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
        </form>
      </div>

      {error && (
        <AdminErrorBanner message={error} onRetry={onRefresh} retryLabel={t('admin.common.retry')} />
      )}

      {/* Danh sách người dùng */}
      <div className={`overflow-hidden rounded-2xl border border-palette-200/80 bg-white/85 shadow-2xs transition-opacity dark:border-white/10 dark:bg-white/[0.04] ${isLoading && users.length > 0 ? 'opacity-65' : ''}`}>
        {isLoading && users.length === 0 ? (
          <div className="p-6 text-center text-sm text-palette-950/70 dark:text-palette-100/75">
            {t('admin.users.loading')}
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-sm font-medium text-palette-950/75 dark:text-palette-100/80">
              {t('admin.users.empty')}
            </p>
            <button
              className="min-h-10 rounded-xl bg-palette-900/10 px-4 py-2 text-sm font-semibold text-palette-900 hover:bg-palette-900/20 dark:bg-white/10 dark:text-white"
              onClick={onResetFilters}
              type="button"
            >
              {t('admin.users.clearFilters')}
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
                        {t(statusMeta.labelKey)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-palette-950/70 dark:text-palette-100/75">
                      <span className="rounded-lg bg-palette-950/5 px-2 py-1 font-medium dark:bg-white/10">
                        {item.role === 'admin'
                          ? t('admin.users.role.admin')
                          : t('admin.users.role.user')}
                      </span>
                      <span className="rounded-lg bg-palette-950/5 px-2 py-1 font-medium dark:bg-white/10">
                        {item.authProvider === 'google' ? 'Google' : 'Email'}
                      </span>
                      <span>
                        {t('admin.users.table.sessions')}: {item.activeSessionsCount}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        className="min-h-9 flex-1 rounded-xl border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 dark:border-white/15 dark:text-white"
                        onClick={() => onViewDetail(item)}
                        type="button"
                      >
                        {t('admin.common.detail')}
                      </button>
                      {canLockUser(item) && (
                        <button
                          className="min-h-9 flex-1 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300"
                          onClick={() => onRequestLock(item)}
                          type="button"
                        >
                          {t('admin.users.actions.lock')}
                        </button>
                      )}
                      {canUnlockUser(item) && (
                        <button
                          className="min-h-9 flex-1 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200"
                          onClick={() => onRequestUnlock(item)}
                          type="button"
                        >
                          {t('admin.users.actions.unlock')}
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
                    <th className="px-5 py-3.5 font-semibold">{t('admin.users.table.account')}</th>
                    <th className="px-4 py-3.5 font-semibold">{t('admin.users.table.role')}</th>
                    <th className="px-4 py-3.5 font-semibold">{t('admin.users.table.status')}</th>
                    <th className="px-4 py-3.5 font-semibold">{t('admin.users.modal.authProvider')}</th>
                    <th className="px-4 py-3.5 font-semibold">{t('admin.users.table.sessions')}</th>
                    <th className="px-5 py-3.5 text-right font-semibold">{t('admin.users.table.actions')}</th>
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
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${item.role === 'admin'
                              ? 'bg-palette-900/15 text-palette-900 dark:bg-palette-200/20 dark:text-palette-100'
                              : 'bg-palette-950/5 text-palette-950/80 dark:bg-white/10 dark:text-palette-100'
                              }`}
                          >
                            {item.role === 'admin'
                              ? t('admin.users.role.admin')
                              : t('admin.users.role.user')}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusMeta.className}`}
                          >
                            {t(statusMeta.labelKey)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-palette-950/75 dark:text-palette-100/80">
                          <div>{item.authProvider === 'google' ? 'Google OAuth' : 'Email / Password'}</div>
                          <div className="text-[11px] opacity-75">
                            {item.lastLoginAt
                              ? new Date(item.lastLoginAt).toLocaleDateString(locale)
                              : t('admin.users.modal.noData')}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-palette-950 dark:text-white">
                          {item.activeSessionsCount}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              className="min-h-9 rounded-lg border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                              onClick={() => onViewDetail(item)}
                              type="button"
                            >
                              {t('admin.common.detail')}
                            </button>
                            {canLockUser(item) && (
                              <button
                                aria-label={`${t('admin.users.actions.lock')} ${item.username}`}
                                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-500/20 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                                onClick={() => onRequestLock(item)}
                                type="button"
                              >
                                <Icon className="size-3.5" name="lock" />
                                <span>{t('admin.users.actions.lock')}</span>
                              </button>
                            )}
                            {canUnlockUser(item) && (
                              <button
                                aria-label={`${t('admin.users.actions.unlock')} ${item.username}`}
                                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/25"
                                onClick={() => onRequestUnlock(item)}
                                type="button"
                              >
                                <Icon className="size-3.5" name="unlock" />
                                <span>{t('admin.users.actions.unlock')}</span>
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

        <AdminPagination
          isLoading={isLoading}
          limit={pagination.limit}
          onLimitChange={onLimitChange}
          onPageChange={onPageChange}
          page={pagination.page}
          totalItems={pagination.totalItems}
          totalPages={pagination.totalPages}
          unitLabel={t('admin.users.unit')}
        />
      </div>
    </section>
  )
}
