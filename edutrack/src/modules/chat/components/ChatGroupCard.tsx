import { Link } from 'react-router-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { formatConversationListTime } from '@/modules/chat/models/conversationListTime'
import type { ChatGroupSummary } from '@/modules/chat/models/chat.types'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatAvatarUrl } from '@/shared/api/httpClient'

export function ChatGroupCard({ group, active = false }: { group: ChatGroupSummary; active?: boolean }) {
  const { language } = useTranslation()
  const avatarUrl = formatAvatarUrl(group.avatarUrl)
  const lastMessage = group.lastMessage
  const senderName = lastMessage?.isOwn
    ? (language === 'VI' ? 'Bạn' : 'You')
    : lastMessage?.sender.fullName
  const preview = lastMessage
    ? `${senderName}: ${lastMessage.content}`
    : `${group.memberCount} ${language === 'VI' ? 'thành viên' : 'members'}`
  const hasUnread = !active && group.unreadCount > 0

  return (
    <Link
      aria-current={active ? 'page' : undefined}
      className={`flex min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${active ? 'bg-blue-50 ring-1 ring-blue-200/80 dark:bg-[#263244] dark:ring-[#3382f4]/30' : 'hover:bg-slate-100/80 dark:hover:bg-white/6'}`}
      to={`/chat/groups/${group.id}`}
    >
      {avatarUrl
        ? <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={avatarUrl} />
        : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-100 text-[#052659] dark:bg-[#263244] dark:text-[#93C5FD]"><ChatActionIcon className="size-4.5" name="group" /></span>}
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-sm ${hasUnread ? 'font-extrabold text-[#052659] dark:text-white' : 'font-semibold text-slate-700 dark:text-white/70'}`}>{group.name}</span>
          {lastMessage && <time className={`shrink-0 text-[10px] ${hasUnread ? 'font-extrabold text-[#052659] dark:text-white' : 'font-normal text-slate-400 dark:text-white/45'}`} dateTime={lastMessage.createdAt}>{formatConversationListTime(lastMessage.createdAt, language)}</time>}
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
          <span className={`min-w-0 flex-1 truncate text-xs ${hasUnread ? 'font-bold text-[#052659] dark:text-white' : 'font-normal text-slate-500 dark:text-white/45'}`} title={preview}>{preview}</span>
          {!active && group.unreadMentionCount > 0 && (
            <span aria-label={`${group.unreadMentionCount} lượt nhắc tên chưa đọc`} className="grid min-w-5 shrink-0 place-items-center rounded-full bg-amber-500 px-1.5 text-[10px] font-black leading-5 text-white">
              @
            </span>
          )}
          {hasUnread && (
            <span aria-label={`${group.unreadCount} tin nhắn chưa đọc`} className="grid min-w-5 shrink-0 place-items-center rounded-full bg-blue-600 px-1.5 text-[10px] font-black leading-5 text-white dark:bg-[#3382f4]">
              {group.unreadCount > 99 ? '99+' : group.unreadCount}
            </span>
          )}
          {group.pendingInvitationCount > 0 && (
            <span aria-label={`${group.pendingInvitationCount} lời mời đang chờ`} className="grid min-w-5 shrink-0 place-items-center rounded-full bg-amber-100 px-1 text-[10px] font-black leading-5 text-amber-800 dark:bg-amber-300/15 dark:text-amber-200">
              {group.pendingInvitationCount}
            </span>
          )}
        </span>
      </span>
    </Link>
  )
}
