import type { DirectConversationSummary } from '@/modules/chat/models/chat.types'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface ChatStrangerNoticeProps {
  name: string
  friendRequest: DirectConversationSummary['friendRequest']
  isBusy: boolean
  onAddFriend: () => void
  onAccept: () => void
}

const buttonClass = 'min-h-9 shrink-0 rounded-xl bg-palette-900 px-4 text-xs font-bold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100'

export function ChatStrangerNotice({ name, friendRequest, isBusy, onAddFriend, onAccept }: ChatStrangerNoticeProps) {
  const { t } = useTranslation()
  const direction = friendRequest?.direction
  const message = direction === 'incoming'
    ? t('chat.stranger.noticeIncoming', { name })
    : direction === 'outgoing'
      ? t('chat.stranger.noticeOutgoing', { name })
      : t('chat.stranger.notice', { name })
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-slate-200 bg-white px-3 py-3 dark:border-white/10 dark:bg-[#070e1b]">
      <p className="text-center text-xs font-semibold text-slate-600 dark:text-white/70">{message}</p>
      {direction !== 'outgoing' && (
        <button className={buttonClass} disabled={isBusy} onClick={direction === 'incoming' ? onAccept : onAddFriend} type="button">
          {direction === 'incoming' ? t('chat.requestsPage.accept') : t('chat.common.addFriend')}
        </button>
      )}
    </div>
  )
}
