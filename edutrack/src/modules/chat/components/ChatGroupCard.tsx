import { Link } from 'react-router-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { formatConversationListTime } from '@/modules/chat/models/conversationListTime'
import type { ChatGroupSummary } from '@/modules/chat/models/chat.types'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatAvatarUrl } from '@/shared/api/httpClient'

export function ChatGroupCard({ group, active = false }: { group: ChatGroupSummary; active?: boolean }) {
  const { language, t } = useTranslation()
  const avatarUrl = formatAvatarUrl(group.avatarUrl)
  const lastMessage = group.lastMessage
  const senderName = lastMessage?.isOwn
    ? (language === 'VI' ? 'Bạn' : 'You')
    : lastMessage?.sender.fullName
  const preview = lastMessage
    ? `${senderName}: ${formatChatPreview(lastMessage.content, lastMessage.attachment, t)}`
    : `${group.memberCount} ${language === 'VI' ? 'thành viên' : 'members'}`
  const hasUnread = !active && group.unreadCount > 0

  return (
    <Link
      aria-current={active ? 'page' : undefined}
      className={`flex min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 ${active ? 'bg-palette-100/75 ring-1 ring-palette-500/40 dark:bg-white/[0.08] dark:ring-[#7da0ca]/28' : 'hover:bg-slate-100/80 dark:hover:bg-white/6'}`}
      to={`/chat/groups/${group.id}`}
    >
      {avatarUrl
        ? <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={avatarUrl} />
        : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon className="size-4.5" name="group" /></span>}
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-sm ${hasUnread ? 'font-extrabold text-[#052659] dark:text-white' : 'font-semibold text-slate-700 dark:text-white/70'}`}>{group.name}</span>
          {lastMessage && <time className={`shrink-0 text-[10px] ${hasUnread ? 'font-extrabold text-[#052659] dark:text-white' : 'font-normal text-slate-400 dark:text-white/45'}`} dateTime={lastMessage.createdAt}>{formatConversationListTime(lastMessage.createdAt, language)}</time>}
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
          <span className={`min-w-0 flex-1 truncate text-xs ${hasUnread ? 'font-bold text-[#052659] dark:text-white' : 'font-normal text-slate-500 dark:text-white/45'}`} title={preview}>{preview}</span>
          {!active && group.unreadMentionCount > 0 && (
            <span aria-label={t('chat.groupCard.unreadMentionsAria', { count: group.unreadMentionCount })} className="grid min-w-5 shrink-0 place-items-center rounded-full bg-amber-500 px-1.5 text-[10px] font-black leading-5 text-white">
              @
            </span>
          )}
          {hasUnread && (
            <span aria-label={t('chat.groupCard.unreadMessagesAria', { count: group.unreadCount })} className="grid min-w-5 shrink-0 place-items-center rounded-full bg-palette-900 px-1.5 text-[10px] font-black leading-5 text-white dark:bg-palette-900 dark:ring-1 dark:ring-palette-500/45">
              {group.unreadCount > 99 ? '99+' : group.unreadCount}
            </span>
          )}
          {group.pendingInvitationCount > 0 && (
            <span aria-label={t('chat.groupCard.pendingInvitesAria', { count: group.pendingInvitationCount })} className="grid min-w-5 shrink-0 place-items-center rounded-full bg-amber-100 px-1 text-[10px] font-black leading-5 text-amber-800 dark:bg-amber-300/15 dark:text-amber-200">
              {group.pendingInvitationCount}
            </span>
          )}
        </span>
      </span>
    </Link>
  )
}
