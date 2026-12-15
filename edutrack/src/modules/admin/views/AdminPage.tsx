import { useAdminViewModel } from '@/modules/admin/viewmodels/useAdminViewModel'
import { AdminMaintenancePanel } from '@/modules/admin/views/components/AdminMaintenancePanel'
import { AdminReportDetailModal } from '@/modules/admin/views/components/AdminReportDetailModal'
import { AdminReportsPanel } from '@/modules/admin/views/components/AdminReportsPanel'
import { AdminStatsPanel } from '@/modules/admin/views/components/AdminStatsPanel'
import { AdminUserModals } from '@/modules/admin/views/components/AdminUserModals'
import { AdminUsersPanel } from '@/modules/admin/views/components/AdminUsersPanel'
import { SystemHealthPanel } from '@/modules/admin/views/components/SystemHealthPanel'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

export function AdminPage() {
  const vm = useAdminViewModel()
  const { t } = useTranslation()

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 sm:space-y-5">
      <header className="flex flex-col gap-3 border-b border-palette-200/80 pb-3.5 lg:flex-row lg:items-center lg:justify-between dark:border-white/10">
        <h1 className="text-xl font-black tracking-tight text-palette-900 sm:text-2xl dark:text-white">
          {t('admin.page.title')}
        </h1>

        <div
          aria-label={t('admin.page.tabListLabel')}
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-palette-200/75 bg-white/75 p-1 shadow-2xs dark:border-white/10 dark:bg-white/[0.04]"
          role="tablist"
        >
          <button
            aria-selected={vm.activeTab === 'users'}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
              vm.activeTab === 'users'
                ? 'bg-palette-900 text-white shadow-2xs dark:bg-palette-200 dark:text-palette-950'
                : 'text-palette-950/75 hover:bg-palette-950/5 hover:text-palette-950 dark:text-palette-100/80 dark:hover:bg-white/10 dark:hover:text-white'
            }`}
            onClick={() => vm.setActiveTab('users')}
            role="tab"
            type="button"
          >
            <Icon className="size-4" name="account" />
            <span>{t('admin.tabs.users')}</span>
          </button>

          <button
            aria-selected={vm.activeTab === 'reports'}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
              vm.activeTab === 'reports'
                ? 'bg-palette-900 text-white shadow-2xs dark:bg-palette-200 dark:text-palette-950'
                : 'text-palette-950/75 hover:bg-palette-950/5 hover:text-palette-950 dark:text-palette-100/80 dark:hover:bg-white/10 dark:hover:text-white'
            }`}
            onClick={() => vm.setActiveTab('reports')}
            role="tab"
            type="button"
          >
            <Icon className="size-4" name="flag" />
            <span>{t('admin.tabs.reports')}</span>
            {vm.reportsSummary.pending > 0 && (
              <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-200">
                {vm.reportsSummary.pending}
              </span>
            )}
          </button>

          <button
            aria-selected={vm.activeTab === 'stats'}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
              vm.activeTab === 'stats'
                ? 'bg-palette-900 text-white shadow-2xs dark:bg-palette-200 dark:text-palette-950'
                : 'text-palette-950/75 hover:bg-palette-950/5 hover:text-palette-950 dark:text-palette-100/80 dark:hover:bg-white/10 dark:hover:text-white'
            }`}
            onClick={() => vm.setActiveTab('stats')}
            role="tab"
            type="button"
          >
            <Icon className="size-4" name="trendUp" />
            <span>{t('admin.tabs.stats')}</span>
          </button>

          <button
            aria-selected={vm.activeTab === 'maintenance'}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
              vm.activeTab === 'maintenance'
                ? 'bg-palette-900 text-white shadow-2xs dark:bg-palette-200 dark:text-palette-950'
                : 'text-palette-950/75 hover:bg-palette-950/5 hover:text-palette-950 dark:text-palette-100/80 dark:hover:bg-white/10 dark:hover:text-white'
            }`}
            onClick={() => vm.setActiveTab('maintenance')}
            role="tab"
            type="button"
          >
            <Icon className="size-4" name="trash" />
            <span>{t('admin.tabs.maintenance')}</span>
          </button>

          <button
            aria-selected={vm.activeTab === 'health'}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
              vm.activeTab === 'health'
                ? 'bg-palette-900 text-white shadow-2xs dark:bg-palette-200 dark:text-palette-950'
                : 'text-palette-950/75 hover:bg-palette-950/5 hover:text-palette-950 dark:text-palette-100/80 dark:hover:bg-white/10 dark:hover:text-white'
            }`}
            onClick={() => vm.setActiveTab('health')}
            role="tab"
            type="button"
          >
            <Icon className="size-4" name="activity" />
            <span>{t('admin.tabs.health')}</span>
          </button>
        </div>
      </header>

      {vm.activeTab === 'users' ? (
        <AdminUsersPanel
          currentUserId={vm.currentUserId}
          error={vm.usersError}
          isLoading={vm.isLoadingUsers}
          onApplySearch={vm.applySearch}
          onLimitChange={vm.setLimit}
          onPageChange={vm.setPage}
          onRefresh={() => void vm.fetchUsers()}
          onRequestLock={vm.openLockModal}
          onRequestUnlock={vm.setUnlockTarget}
          onResetFilters={vm.resetFilters}
          onRoleChange={vm.handleRoleFilterChange}
          onSearchInputChange={vm.setSearchInput}
          onSortChange={vm.handleSortChange}
          onStatusChange={vm.handleStatusFilterChange}
          onViewDetail={vm.setDetailUser}
          pagination={vm.pagination}
          roleFilter={vm.roleFilter}
          searchInput={vm.searchInput}
          sortBy={vm.sortBy}
          sortOrder={vm.sortOrder}
          statusFilter={vm.statusFilter}
          summary={vm.summary}
          users={vm.users}
        />
      ) : vm.activeTab === 'reports' ? (
        <AdminReportsPanel
          error={vm.reportsError}
          isBulkResolving={vm.isBulkResolving}
          isLoading={vm.isLoadingReports}
          onBulkResolve={vm.submitBulkResolve}
          onClearSelection={vm.clearSelectedReports}
          onLimitChange={vm.setReportLimit}
          onOpenDetail={(reportId) => void vm.openReportDetail(reportId)}
          onPageChange={vm.setReportPage}
          onReasonChange={vm.handleReportReasonChange}
          onRefresh={() => void vm.fetchReports()}
          onStatusChange={vm.handleReportStatusChange}
          onToggleSelect={vm.toggleReportSelection}
          onToggleSelectAllPending={vm.toggleSelectAllPendingReports}
          pagination={vm.reportsPagination}
          reasonFilter={vm.reportReasonFilter}
          reports={vm.reports}
          selectedReportIds={vm.selectedReportIds}
          statusFilter={vm.reportStatusFilter}
          summary={vm.reportsSummary}
        />
      ) : vm.activeTab === 'stats' ? (
        <AdminStatsPanel
          dateErrors={vm.statsDateErrors}
          error={vm.statsError}
          fromDate={vm.statsFromDate}
          isExporting={vm.isExportingStats}
          isLoading={vm.isLoadingStats}
          onApplyCustomRange={vm.applyCustomStatsRange}
          onExport={vm.handleExportStats}
          onFromDateChange={vm.handleStatsFromDateChange}
          onRefresh={() => void vm.fetchStats()}
          onSelectPreset={vm.handleSelectStatsPreset}
          onToDateChange={vm.handleStatsToDateChange}
          preset={vm.statsPreset}
          stats={vm.statsOverview}
          toDate={vm.statsToDate}
        />
      ) : vm.activeTab === 'maintenance' ? (
        <AdminMaintenancePanel
          confirmTarget={vm.confirmCleanupTarget}
          detail={vm.maintenanceDetail}
          error={vm.maintenanceError}
          isLoading={vm.isLoadingMaintenance}
          isLoadingDetail={vm.isLoadingMaintenanceDetail}
          isRunningCleanup={vm.isRunningCleanup}
          notificationDays={vm.notificationDays}
          onCancelCleanup={() => vm.setConfirmCleanupTarget(null)}
          onCloseDetail={vm.closeMaintenanceDetail}
          onConfirmCleanup={() => void vm.submitCleanup()}
          onNotificationDaysChange={vm.handleNotificationDaysChange}
          onPendingDaysChange={vm.handlePendingDaysChange}
          onRefresh={() => void vm.fetchMaintenance()}
          onRequestCleanup={vm.setConfirmCleanupTarget}
          onViewDetail={(target) => void vm.openMaintenanceDetail(target)}
          pendingDays={vm.pendingDays}
          summary={vm.maintenanceSummary}
        />
      ) : (
        <SystemHealthPanel
          error={vm.healthError}
          isLoading={vm.isLoadingHealth}
          onRefresh={() => void vm.fetchHealth()}
          report={vm.healthReport}
        />
      )}

      <AdminReportDetailModal
        currentUserId={vm.currentUserId}
        fieldErrors={vm.reportFieldErrors}
        isLoading={vm.isLoadingReportDetail}
        isSubmitting={vm.isResolvingReport}
        onClearFieldError={vm.clearReportFieldError}
        onClose={vm.closeReportDetail}
        onResolve={vm.submitResolveReport}
        report={vm.selectedReportDetail}
      />

      <AdminUserModals
        currentUserId={vm.currentUserId}
        detailUser={vm.detailUser}
        isSubmitting={vm.isSubmittingAction}
        lockReason={vm.lockReason}
        lockReasonError={vm.lockReasonError}
        lockTarget={vm.lockTarget}
        onCloseDetail={() => vm.setDetailUser(null)}
        onCloseLock={vm.closeLockModal}
        onCloseRevokeSessions={() => vm.setRevokeSessionsTarget(null)}
        onCloseRoleChange={() => vm.setRoleChangeTarget(null)}
        onCloseUnlock={() => vm.setUnlockTarget(null)}
        onLockReasonChange={vm.handleLockReasonChange}
        onOpenLockFromDetail={(user) => {
          vm.setDetailUser(null)
          vm.openLockModal(user)
        }}
        onOpenRevokeSessionsFromDetail={(user) => {
          vm.setDetailUser(null)
          vm.setRevokeSessionsTarget(user)
        }}
        onOpenRoleChangeFromDetail={(user, nextRole) => {
          vm.setDetailUser(null)
          vm.setRoleChangeTarget({ user, nextRole })
        }}
        onOpenUnlockFromDetail={(user) => {
          vm.setDetailUser(null)
          vm.setUnlockTarget(user)
        }}
        onSubmitLock={() => void vm.submitLockUser()}
        onSubmitRevokeSessions={() => void vm.submitRevokeUserSessions()}
        onSubmitRoleChange={() => void vm.submitUpdateUserRole()}
        onSubmitUnlock={() => void vm.submitUnlockUser()}
        revokeSessionsTarget={vm.revokeSessionsTarget}
        roleChangeTarget={vm.roleChangeTarget}
        unlockTarget={vm.unlockTarget}
      />
    </div>
  )
}
