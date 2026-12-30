import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import { NotificationRow } from '@/modules/notifications/components/NotificationRow'
import { NOTIFICATION_GROUPS, type NotificationDay } from '@/modules/notifications/models/notificationHistory'
import { useNotificationsPage } from '@/modules/notifications/viewmodels/useNotificationsPage'
import { Icon } from '@/shared/components/Icon'

const TABS = ['all', ...NOTIFICATION_GROUPS] as const
const HEADER_BUTTON = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-300/80 bg-white/80 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-palette-900 transition enabled:hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:enabled:hover:bg-white/10'

export function NotificationsPage() {
  const { language, t } = useTranslation()
  const vm = useNotificationsPage()
  const tabLabel = t(`notifications.page.tab.${vm.tab}`)
  const selectedIds = [...vm.selectedIds]

  const dayLabel = (day: NotificationDay): string => day.relative
    ? t(`notifications.page.${day.relative}`)
    : new Intl.DateTimeFormat(interfaceLocale(language), { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(day.date)

  return (
    <div className="flex w-full max-w-none flex-1 flex-col">
      <section aria-labelledby="notifications-title" className="space-y-3 pb-3">
        <header className="space-y-2.5 rounded-2xl border border-palette-200/80 bg-white/70 px-3 py-2.5 shadow-2xs sm:px-4 dark:border-white/10 dark:bg-white/5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-lg font-black tracking-tight text-palette-900 sm:text-xl dark:text-white" id="notifications-title">{t('notifications.page.title')}</h1>
            <div className="flex flex-wrap gap-2">
              <button className={HEADER_BUTTON} disabled={vm.isBusy || !vm.unreadCounts?.[vm.tab]} onClick={() => void vm.markTabAsRead()} type="button">
                <Icon className="size-4 shrink-0" name="check" />
                {t('notifications.page.markAllRead')}
              </button>
              <button className={HEADER_BUTTON} disabled={vm.isBusy || vm.isLoading} onClick={vm.requestDeleteRead} type="button">
                <Icon className="size-4 shrink-0" name="trash" />
                {t('notifications.page.deleteRead')}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div aria-label={t('notifications.page.groupAria')} className="flex flex-wrap gap-1.5" role="group">
              {TABS.map((tab) => {
                const isActive = tab === vm.tab
                const count = vm.unreadCounts?.[tab] ?? 0
                return (
                  <button
                    aria-pressed={isActive}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold whitespace-nowrap transition ${isActive
                      ? 'bg-palette-900 text-white dark:bg-palette-200 dark:text-palette-950'
                      : 'bg-palette-100/70 text-palette-900 hover:bg-palette-100 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15'}`}
                    key={tab}
                    onClick={() => vm.setFilter({ tab })}
                    type="button"
                  >
                    {t(`notifications.page.tab.${tab}`)}
                    {count > 0 && (
                      <span aria-label={t('notifications.page.unreadAria', { count })} className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white">{count > 99 ? '99+' : count}</span>
                    )}
                  </button>
                )
              })}
            </div>
            <button
              aria-pressed={vm.unreadOnly}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-bold whitespace-nowrap transition sm:ml-auto ${vm.unreadOnly
                ? 'border-palette-900 bg-palette-900 text-white dark:border-palette-200 dark:bg-palette-200 dark:text-palette-950'
                : 'border-palette-300 text-palette-900 hover:bg-palette-100/70 dark:border-white/20 dark:text-slate-200 dark:hover:bg-white/10'}`}
              onClick={() => vm.setFilter({ unreadOnly: !vm.unreadOnly })}
              type="button"
            >
              {vm.unreadOnly && <Icon className="size-3.5" name="check" />}
              {t('notifications.page.unreadOnly')}
            </button>
          </div>
        </header>

        {vm.isLoading ? (
          <div aria-label={t('notifications.page.loadingAria')} className="space-y-2" role="status">
            {[0, 1, 2, 3, 4].map((item) => <div className="h-20 animate-pulse rounded-2xl bg-palette-100/80 dark:bg-white/5" key={item} />)}
          </div>
        ) : vm.loadFailed ? (
          <div className="flex flex-col items-center rounded-2xl border border-red-200 bg-red-50/70 px-4 py-10 text-center dark:border-red-400/20 dark:bg-red-950/20">
            <Icon className="size-9 text-red-600 dark:text-red-300" name="error" />
            <h2 className="mt-3 text-base font-extrabold text-palette-900 dark:text-white">{t('notifications.toast.loadError')}</h2>
            <button className={`${HEADER_BUTTON} mt-4`} onClick={vm.retry} type="button">{t('notifications.page.retry')}</button>
          </div>
        ) : vm.isEmpty ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-palette-200/90 bg-white/45 px-4 py-12 text-center dark:border-white/15 dark:bg-white/5">
            <span className="grid size-14 place-items-center rounded-2xl bg-palette-100 text-palette-900 dark:bg-white/10 dark:text-palette-200"><Icon className="size-7" name="bell" /></span>
            <h2 className="mt-4 text-base font-extrabold text-palette-900 dark:text-white">{t(vm.unreadOnly ? 'notifications.page.emptyUnread' : 'notifications.page.empty')}</h2>
          </div>
        ) : (
          <>
            {vm.days.map((day) => (
              <section aria-label={dayLabel(day)} className="rounded-2xl border border-palette-200/80 bg-white/70 p-1.5 shadow-2xs sm:p-2 dark:border-white/10 dark:bg-white/5" key={day.key}>
                <h2 className="px-2 pt-1 pb-1.5 text-xs font-extrabold text-palette-700 first-letter:uppercase dark:text-palette-200">{dayLabel(day)}</h2>
                <ul className="space-y-1">
                  {day.items.map((item) => (
                    <NotificationRow
                      isBusy={vm.isBusy}
                      isSelected={vm.selectedIds.has(item.id)}
                      item={item}
                      key={item.id}
                      onDelete={() => vm.requestDelete([item.id])}
                      onOpen={() => vm.open(item)}
                      onReply={(target, isAccepted) => void vm.replyTo(target, isAccepted)}
                      onToggleRead={() => void vm.setReadState([item.id], !item.isRead)}
                      onToggleSelected={() => vm.toggleSelected(item.id)}
                    />
                  ))}
                </ul>
              </section>
            ))}
            {vm.hasMore && (
              <div className="text-center">
                <button className={HEADER_BUTTON} disabled={vm.isLoadingMore} onClick={() => void vm.loadMore()} type="button">
                  {t(vm.isLoadingMore ? 'notifications.page.loadingMore' : 'notifications.page.loadMore')}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {selectedIds.length > 0 && (
        <div aria-label={t('notifications.page.barAria')} className="sticky bottom-3 z-20 mx-auto mt-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-palette-200 bg-white p-1.5 pl-3.5 shadow-xl dark:border-white/15 dark:bg-[#111d33]" role="toolbar">
          <span aria-live="polite" className="text-sm font-bold whitespace-nowrap text-palette-900 dark:text-white">{t('notifications.page.selected', { count: selectedIds.length })}</span>
          <button className={HEADER_BUTTON} onClick={vm.toggleAll} type="button">{t(vm.isAllSelected ? 'notifications.page.selectNone' : 'notifications.page.selectAll')}</button>
          <button className={HEADER_BUTTON} disabled={vm.isBusy} onClick={() => void vm.setReadState(selectedIds, true)} type="button">{t('notifications.page.markRead')}</button>
          <button className={HEADER_BUTTON} disabled={vm.isBusy} onClick={() => void vm.setReadState(selectedIds, false)} type="button">{t('notifications.page.markUnread')}</button>
          <button className={`${HEADER_BUTTON} text-rose-600! dark:text-rose-300!`} disabled={vm.isBusy} onClick={() => vm.requestDelete(selectedIds)} type="button">{t('notifications.page.delete')}</button>
        </div>
      )}

      {vm.pendingDelete && (
        <NoteConfirmDialog
          confirmLabel={t('notifications.page.delete')}
          description={vm.pendingDelete.kind === 'read'
            ? t('notifications.page.deleteReadDesc', { tab: tabLabel })
            : t(vm.pendingDelete.hasUnanswered ? 'notifications.page.deleteUnansweredDesc' : 'notifications.page.deleteDesc')}
          icon={<Icon className="size-5" name="trash" />}
          isBusy={vm.isBusy}
          onCancel={vm.cancelDelete}
          onConfirm={() => void vm.confirmDelete()}
          title={vm.pendingDelete.kind === 'read'
            ? t('notifications.page.deleteReadTitle')
            : t('notifications.page.deleteTitle', { count: vm.pendingDelete.ids.length })}
        />
      )}
    </div>
  )
}
