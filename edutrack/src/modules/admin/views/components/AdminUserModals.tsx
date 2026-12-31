import type { FormEvent } from 'react'

import type {
  AdminUserItem,
  AdminUserRole,
  AdminUserStatus,
} from '@/modules/admin/models/admin.types'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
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

const statusLabelMap: Readonly<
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
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const formatLocalizedDateTime = (iso?: string): string =>
    iso ? new Date(iso).toLocaleString(locale) : t('admin.users.modal.noData')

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
            <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#343740] dark:bg-[#1C1D20]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                  {avatarSrc ? (
                    <img
                      alt={detailUser.fullName}
                      className="size-12 shrink-0 rounded-full object-cover ring-1 ring-palette-950/10 dark:ring-white/15"
                      src={avatarSrc}
                    />
                  ) : (
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-palette-900 text-base font-bold text-white dark:bg-palette-200 dark:text-palette-950">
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
                        {t(statusMeta.labelKey)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-palette-950/70 dark:text-palette-100/75">
                      @{detailUser.username} · {detailUser.email}
                    </p>
                  </div>
                </div>
                <button
                  aria-label={t('admin.users.modal.closeDetail')}
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl text-palette-950/70 hover:bg-palette-950/10 dark:text-palette-100/80 dark:hover:bg-white/10"
                  onClick={onCloseDetail}
                  type="button"
                >
                  <Icon className="size-5" name="close" />
                </button>
              </div>

              <dl className="mt-4 grid grid-cols-1 gap-3.5 rounded-2xl bg-palette-950/[0.04] p-4 text-sm dark:bg-white/[0.05] sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.users.table.role')}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {detailUser.role === 'admin'
                      ? t('admin.users.role.admin')
                      : t('admin.users.role.user')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.users.modal.authProvider')}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {detailUser.authProvider === 'google'
                      ? 'Google OAuth'
                      : t('admin.users.modal.providerPassword')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.users.modal.sessions')}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {t('admin.users.modal.sessionsCount', {
                      count: detailUser.activeSessionsCount,
                    })}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.users.modal.emailVerified')}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {detailUser.emailVerified
                      ? t('admin.users.modal.verified')
                      : t('admin.users.modal.unverified')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.users.modal.lastLogin')}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {formatLocalizedDateTime(detailUser.lastLoginAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                    {t('admin.users.modal.createdAt')}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                    {formatLocalizedDateTime(detailUser.createdAt)}
                  </dd>
                </div>
                {detailUser.organization && (
                  <div>
                    <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                      {t('admin.users.modal.organization')}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                      {detailUser.organization}
                    </dd>
                  </div>
                )}
                {detailUser.fieldOfStudy && (
                  <div>
                    <dt className="text-xs text-palette-950/65 dark:text-palette-100/65">
                      {t('admin.users.modal.fieldOfStudy')}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-palette-950 dark:text-white">
                      {detailUser.fieldOfStudy}
                    </dd>
                  </div>
                )}
              </dl>

              {detailUser.status === 'locked' && (
                <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-800 dark:text-rose-200">
                  <p className="font-bold">{t('admin.users.modal.lockInfoTitle')}</p>
                  <p className="mt-1">
                    {t('admin.users.modal.lockReasonBox', {
                      reason: detailUser.lockReason || t('admin.users.modal.noReason'),
                    })}
                  </p>
                  <p className="mt-0.5">
                    {t('admin.users.modal.lockedAt', {
                      time: formatLocalizedDateTime(detailUser.lockedAt),
                    })}
                  </p>
                </div>
              )}

              {hasAdminActions && (
                <div className="mt-5 space-y-2.5 border-t border-palette-950/10 pt-4 dark:border-white/10">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-palette-950/60 dark:text-palette-100/65">
                    {t('admin.users.modal.adminActions')}
                  </p>
                  <div className="flex flex-wrap items-center justify-start gap-2">
                    {canRevokeSessions && (
                      <button
                        className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-200"
                        onClick={() => onOpenRevokeSessionsFromDetail(detailUser)}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="refresh" />
                        <span>{t('admin.users.actions.revokeSessions')}</span>
                      </button>
                    )}
                    {canPromoteAdmin && (
                      <button
                        className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-palette-700/35 bg-palette-900/10 px-3 py-1.5 text-xs font-semibold text-palette-900 transition hover:bg-palette-900/20 dark:border-palette-200/35 dark:bg-palette-200/15 dark:text-palette-100 dark:hover:bg-palette-200/25"
                        onClick={() => onOpenRoleChangeFromDetail(detailUser, 'admin')}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="admin" />
                        <span>{t('admin.users.actions.promote')}</span>
                      </button>
                    )}
                    {canDemoteAdmin && (
                      <button
                        className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-palette-950/20 px-3 py-1.5 text-xs font-semibold text-palette-950 transition hover:bg-palette-950/5 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
                        onClick={() => onOpenRoleChangeFromDetail(detailUser, 'user')}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="account" />
                        <span>{t('admin.users.actions.demote')}</span>
                      </button>
                    )}
                    {canLock && (
                      <button
                        className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-500/20 dark:border-rose-400/35 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25"
                        onClick={() => onOpenLockFromDetail(detailUser)}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="lock" />
                        <span>{t('admin.users.actions.lock')}</span>
                      </button>
                    )}
                    {canUnlock && (
                      <button
                        className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-200 dark:hover:bg-emerald-500/30"
                        onClick={() => onOpenUnlockFromDetail(detailUser)}
                        type="button"
                      >
                        <Icon className="size-3.5 shrink-0" name="unlock" />
                        <span>{t('admin.users.actions.unlock')}</span>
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
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#343740] dark:bg-[#1C1D20]"
            noValidate
            onSubmit={handleLockFormSubmit}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  className="text-lg font-bold text-palette-950 dark:text-white"
                  id="admin-lock-user-title"
                >
                  {t('admin.users.modal.lockTitle')}
                </h3>
                <p className="mt-1 text-xs text-palette-950/70 dark:text-palette-100/75">
                  {t('admin.users.modal.lockDesc', {
                    name: lockTarget.fullName,
                    username: lockTarget.username,
                  })}
                </p>
              </div>
              <button
                aria-label={t('admin.users.modal.closeLock')}
                className="flex size-10 shrink-0 items-center justify-center rounded-xl text-palette-950/70 hover:bg-palette-950/10 dark:text-palette-100/80 dark:hover:bg-white/10"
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
                {t('admin.users.modal.lockReasonLabel')} <span className="text-rose-500">*</span>
              </label>
              <textarea
                aria-describedby={lockReasonError ? 'admin-lock-reason-error' : undefined}
                aria-invalid={Boolean(lockReasonError)}
                className={`min-h-28 w-full rounded-2xl border bg-white/80 px-3.5 py-2.5 text-sm text-palette-950 outline-none transition dark:bg-palette-950/60 dark:text-white ${
                  lockReasonError
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/25'
                    : 'border-palette-950/15 focus:border-palette-600 focus:ring-2 focus:ring-palette-200/30 dark:border-white/15'
                }`}
                id="admin-lock-reason"
                maxLength={500}
                onChange={(event) => onLockReasonChange(event.target.value)}
                placeholder={t('admin.users.modal.lockReasonPlaceholder')}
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
                className="min-h-10 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isSubmitting}
                onClick={onCloseLock}
                type="button"
              >
                {t('admin.common.cancel')}
              </button>
              <button
                className="min-h-10 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? t('admin.common.processing') : t('admin.users.modal.confirmLock')}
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
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#343740] dark:bg-[#1C1D20]">
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="admin-unlock-user-title"
            >
              {t('admin.users.modal.unlockTitle')}
            </h3>
            <p className="mt-2 text-sm text-palette-950/80 dark:text-palette-100/80">
              {t('admin.users.modal.unlockDesc', {
                name: unlockTarget.fullName,
                username: unlockTarget.username,
              })}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                className="min-h-10 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isSubmitting}
                onClick={onCloseUnlock}
                type="button"
              >
                {t('admin.common.cancel')}
              </button>
              <button
                className="min-h-10 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                disabled={isSubmitting}
                onClick={onSubmitUnlock}
                type="button"
              >
                {isSubmitting
                  ? t('admin.users.modal.unlocking')
                  : t('admin.users.modal.confirmUnlock')}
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
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#343740] dark:bg-[#1C1D20]">
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="admin-role-change-title"
            >
              {roleChangeTarget.nextRole === 'admin'
                ? t('admin.users.modal.promoteTitle')
                : t('admin.users.modal.demoteTitle')}
            </h3>
            <p className="mt-2 text-sm text-palette-950/80 dark:text-palette-100/80">
              {roleChangeTarget.nextRole === 'admin'
                ? t('admin.users.modal.promoteDesc', {
                    name: roleChangeTarget.user.fullName,
                    username: roleChangeTarget.user.username,
                  })
                : t('admin.users.modal.demoteDesc', {
                    name: roleChangeTarget.user.fullName,
                    username: roleChangeTarget.user.username,
                  })}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                className="min-h-10 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isSubmitting}
                onClick={onCloseRoleChange}
                type="button"
              >
                {t('admin.common.cancel')}
              </button>
              <button
                className="min-h-10 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white hover:bg-palette-950 disabled:opacity-60 dark:bg-palette-200 dark:text-palette-950"
                disabled={isSubmitting}
                onClick={onSubmitRoleChange}
                type="button"
              >
                {isSubmitting
                  ? t('admin.users.modal.updatingRole')
                  : t('admin.users.modal.confirm')}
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
          <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#343740] dark:bg-[#1C1D20]">
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="admin-revoke-sessions-title"
            >
              {t('admin.users.modal.revokeTitle')}
            </h3>
            <p className="mt-2 text-sm text-palette-950/80 dark:text-palette-100/80">
              {t('admin.users.modal.revokeDesc', {
                count: revokeSessionsTarget.activeSessionsCount,
                name: revokeSessionsTarget.fullName,
                username: revokeSessionsTarget.username,
              })}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                className="min-h-10 rounded-xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
                disabled={isSubmitting}
                onClick={onCloseRevokeSessions}
                type="button"
              >
                {t('admin.common.cancel')}
              </button>
              <button
                className="min-h-10 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                disabled={isSubmitting}
                onClick={onSubmitRevokeSessions}
                type="button"
              >
                {isSubmitting
                  ? t('admin.users.modal.revoking')
                  : t('admin.users.modal.confirmRevoke')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
