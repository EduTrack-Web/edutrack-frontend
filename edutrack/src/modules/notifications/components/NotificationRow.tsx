import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NotificationReplyActions } from '@/modules/notifications/components/NotificationReplyActions'
import type { NotificationItem } from '@/modules/notifications/models/notification.types'
import { formatNotificationTimeAgo, localizeNotification } from '@/modules/notifications/models/notificationI18n'
import { notificationIcon } from '@/modules/notifications/models/notificationHistory'
import { Icon } from '@/shared/components/Icon'

interface NotificationRowProps {
  item: NotificationItem
  isBusy: boolean
  isSelected: boolean
  onDelete: () => void
  onOpen: () => void
  onReply: (item: NotificationItem, isAccepted: boolean) => void
  onToggleRead: () => void
  onToggleSelected: () => void
}

export function NotificationRow({ item, isBusy, isSelected, onDelete, onOpen, onReply, onToggleRead, onToggleSelected }: NotificationRowProps) {
  const { language, t } = useTranslation()
  const { title, message } = localizeNotification(item, language, t)
  const isPriority = item.type === 'chat_mention' || item.metadata?.priority === 'high'
  const readLabel = t(item.isRead ? 'notifications.page.markUnread' : 'notifications.page.markRead')

  return (
    <li className={`flex items-start gap-1 rounded-2xl border p-1.5 transition sm:gap-2 sm:p-2 ${isSelected
      ? 'border-palette-700 bg-palette-100/80 dark:border-palette-200 dark:bg-palette-500/20'
      : item.isRead
        ? 'border-transparent hover:bg-slate-100/75 dark:hover:bg-white/[0.06]'
        : 'border-palette-200/80 bg-palette-50/95 dark:border-palette-500/25 dark:bg-palette-500/12'}`}
    >
      <label className="grid size-9 shrink-0 cursor-pointer place-items-center">
        <input
          aria-label={t('notifications.page.selectAria', { title })}
          checked={isSelected}
          className="size-4 accent-palette-900 dark:accent-palette-200"
          onChange={onToggleSelected}
          type="checkbox"
        />
      </label>
      <div className="min-w-0 flex-1 py-1">
        <button className="flex w-full items-start gap-2.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-palette-700" onClick={onOpen} type="button">
          <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${isPriority
            ? 'bg-amber-500/20 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300'
            : 'bg-palette-100 text-palette-700 dark:bg-white/10 dark:text-palette-200'}`}
          >
            <Icon className="size-3.5" name={notificationIcon(item)} />
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block text-sm leading-tight break-words text-palette-950 dark:text-white ${item.isRead ? 'font-semibold' : 'font-extrabold'}`}>{title}</span>
            <span className="mt-0.5 block text-xs leading-5 break-words text-slate-600 dark:text-slate-300">{message}</span>
            <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">{formatNotificationTimeAgo(item.createdAt, language, t)}</span>
          </span>
        </button>
        <NotificationReplyActions className="ml-9" isBusy={isBusy} item={item} onReply={onReply} />
      </div>
      <button
        aria-label={`${readLabel}: ${title}`}
        className="grid size-9 shrink-0 place-items-center rounded-xl transition hover:bg-slate-200/70 disabled:opacity-50 dark:hover:bg-white/10"
        disabled={isBusy}
        onClick={onToggleRead}
        title={readLabel}
        type="button"
      >
        <span className={`size-2.5 rounded-full border-2 ${item.isRead ? 'border-slate-400 dark:border-slate-500' : 'border-palette-700 bg-palette-700 dark:border-palette-200 dark:bg-palette-200'}`} />
      </button>
      <button
        aria-label={`${t('notifications.page.delete')}: ${title}`}
        className="grid size-9 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-rose-400/10 dark:hover:text-rose-300"
        disabled={isBusy}
        onClick={onDelete}
        title={t('notifications.page.delete')}
        type="button"
      >
        <Icon className="size-4" name="trash" />
      </button>
    </li>
  )
}
