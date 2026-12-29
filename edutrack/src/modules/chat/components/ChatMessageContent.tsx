import { useState } from 'react'
import { Download } from 'lucide-react'
import { Link } from 'react-router-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatImage } from '@/modules/chat/components/ChatImage'
import { ChatInvitationCard } from '@/modules/chat/components/ChatInvitationCard'
import type {
  ChatGroupInvitationCard,
  ChatMessageAttachment,
  ChatMessagePoll,
  ChatUserSummary,
} from '@/modules/chat/models/chat.types'
import { formatFileSize, getFileBadge } from '@/modules/chat/models/chatAttachmentDisplay'
import { splitMessageWithMentions } from '@/modules/chat/models/chatGroupInteraction'
import type { ChatMessageBody } from '@/modules/chat/models/chatMessageBody'
import type { SharedEventConflictHint } from '@/modules/chat/models/chatSharedEventConflict'
import { chatApi } from '@/modules/chat/services/chatApi'
import { chatOutboxStore } from '@/modules/chat/services/chatOutboxStore'
import { useChatImageViewer } from '@/modules/chat/viewmodels/chatImageViewerContext'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

const CARD_CLASS = 'w-64 max-w-full rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm sm:w-72 dark:border-[#213352] dark:bg-[#111d33] dark:text-[#eef6ff]'
const LINK_CARD_CLASS = `${CARD_CLASS} flex gap-2.5 p-3 transition hover:border-palette-500 hover:bg-slate-50 dark:hover:border-palette-500/60 dark:hover:bg-[#172642]`
const BADGE_CLASS = 'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold'
const PALETTE_BADGE_CLASS = `${BADGE_CLASS} bg-palette-100 text-palette-900 dark:bg-palette-900/60 dark:text-palette-200`

interface ChatMessageCardsProps {
  messageId?: string
  clientMessageId?: string
  isPending?: boolean
  body: ChatMessageBody
  attachment?: ChatMessageAttachment
  poll?: ChatMessagePoll
  groupInvitation?: ChatGroupInvitationCard
  isOwnMessage?: boolean
  currentUserId?: string
  canClosePoll?: boolean
  onVotePoll?: (messageId: string, optionIds: string[]) => Promise<void>
  onClosePoll?: (messageId: string) => Promise<void>
  onRespondInvitation?: (invitation: ChatGroupInvitationCard, accept: boolean) => Promise<void>
}

export function ChatMessageText({
  text,
  mentions,
  isOwnMessage,
}: {
  text: string
  mentions?: ChatUserSummary[]
  isOwnMessage: boolean
}) {
  const segments = splitMessageWithMentions(text, mentions)
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-6">
      {segments.map((segment, index) => {
        if (!segment.mention) {
          return <span key={index}>{segment.text}</span>
        }
        return (
          <span
            key={`${segment.mention.id}-${index}`}
            className={`font-bold ${isOwnMessage
                ? 'text-white'
                : 'text-palette-900 dark:text-palette-200'
              }`}
          >
            {segment.text}
          </span>
        )
      })}
    </p>
  )
}

function PollCard({
  messageId,
  poll,
  currentUserId,
  canClosePoll,
  onVotePoll,
  onClosePoll,
}: {
  messageId?: string
  poll: ChatMessagePoll
  currentUserId?: string
  canClosePoll: boolean
  onVotePoll?: (messageId: string, optionIds: string[]) => Promise<void>
  onClosePoll?: (messageId: string) => Promise<void>
}) {
  const { t } = useTranslation()
  const [isUpdating, setIsUpdating] = useState(false)
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.voterIds.length, 0)
  const currentSelectedIds = currentUserId
    ? poll.options.filter((opt) => opt.voterIds.includes(currentUserId)).map((opt) => opt.id)
    : []

  const toggleOption = async (optionId: string) => {
    if (!messageId || !onVotePoll || poll.isClosed || isUpdating) return
    const nextOptionIds = poll.allowsMultiple
      ? (currentSelectedIds.includes(optionId)
        ? currentSelectedIds.filter((id) => id !== optionId)
        : [...currentSelectedIds, optionId])
      : (currentSelectedIds.includes(optionId) ? [] : [optionId])
    setIsUpdating(true)
    try {
      await onVotePoll(messageId, nextOptionIds)
    } finally {
      setIsUpdating(false)
    }
  }

  const handleClosePoll = async () => {
    if (!messageId || !onClosePoll || poll.isClosed || isUpdating) return
    setIsUpdating(true)
    try {
      await onClosePoll(messageId)
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className={`${CARD_CLASS} p-3`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <ChatActionIcon className="mt-0.5 size-4 shrink-0 opacity-85" name="barChart" />
          <p className="text-sm font-extrabold leading-5">{poll.question}</p>
        </div>
        {poll.isClosed && (
          <span className={`${BADGE_CLASS} shrink-0 bg-slate-200 text-slate-700 dark:bg-white/15 dark:text-slate-200`}>
            {t('chat.poll.closedBadge')}
          </span>
        )}
      </div>

      <div className="mt-2.5 space-y-1.5">
        {poll.options.map((opt) => {
          const votes = opt.voterIds.length
          const percent = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0
          const isSelected = Boolean(currentUserId && opt.voterIds.includes(currentUserId))
          return (
            <button
              aria-pressed={isSelected}
              className={`relative w-full overflow-hidden rounded-lg border px-2.5 py-2 text-left text-xs transition disabled:cursor-default ${isSelected
                  ? 'border-palette-900 bg-palette-50 font-extrabold text-palette-900 dark:border-palette-500 dark:bg-palette-900/70 dark:text-white'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-[#213352] dark:bg-[#0b1424] dark:text-white/90 dark:hover:bg-[#172642]'
                }`}
              disabled={poll.isClosed || isUpdating || !onVotePoll}
              key={opt.id}
              onClick={() => void toggleOption(opt.id)}
              type="button"
            >
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 bg-palette-500/20 transition-all dark:bg-palette-500/25"
                style={{ width: `${percent}%` }}
              />
              <span className="relative flex items-center justify-between gap-2">
                <span className="truncate">{isSelected ? `✓ ${opt.text}` : opt.text}</span>
                <span className="shrink-0 text-[11px] font-bold opacity-85">{votes} · {percent}%</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-300">
        <span>
          {t('chat.poll.totalVotes', { count: totalVotes })}
          {poll.allowsMultiple && !poll.isClosed ? ` · ${t('chat.poll.multipleHint')}` : ''}
        </span>
        {!poll.isClosed && canClosePoll && onClosePoll && (
          <button
            className="font-bold underline-offset-2 hover:underline disabled:opacity-50"
            disabled={isUpdating}
            onClick={() => void handleClosePoll()}
            type="button"
          >
            {t('chat.poll.closeAction')}
          </button>
        )}
      </div>
    </div>
  )
}

function AttachmentCard({ attachment, clientMessageId, isPending }: {
  attachment: ChatMessageAttachment
  clientMessageId?: string
  isPending: boolean
}) {
  const { t } = useTranslation()
  const openImage = useChatImageViewer()
  const viewUrl = isPending ? undefined : chatApi.getAttachmentUrl(attachment.id)
  const downloadUrl = isPending ? undefined : chatApi.getAttachmentUrl(attachment.id, true)

  if (attachment.kind === 'image') {
    return (
      <div className="group/image relative w-fit max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-[#213352] dark:bg-[#0b1424]">
        <ChatImage
          alt={attachment.originalName}
          onOpen={isPending ? undefined : () => openImage(attachment)}
          preview={chatOutboxStore.localPreview(clientMessageId)}
          url={viewUrl}
        />
        {downloadUrl && (
          <a
            aria-label={`${t('chat.content.download')}: ${attachment.originalName}`}
            className="absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-slate-950/65 text-white transition hover:bg-slate-950/85 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-white md:opacity-0 md:group-hover/image:opacity-100"
            download={attachment.originalName}
            href={downloadUrl}
            title={t('chat.content.download')}
          >
            <Download aria-hidden="true" className="size-4" />
          </a>
        )}
      </div>
    )
  }

  return (
    <a className={`${LINK_CARD_CLASS} items-center`} download={attachment.originalName} href={downloadUrl}>
      <span className="grid h-9 min-w-9 shrink-0 place-items-center rounded-lg bg-palette-900 px-1.5 text-[10px] font-black tracking-wide text-white dark:ring-1 dark:ring-palette-500/40">
        {getFileBadge(attachment.originalName)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold">{attachment.originalName}</p>
        <p className="text-[11px] text-slate-500 dark:text-slate-300">
          {formatFileSize(attachment.sizeBytes)}{isPending ? '' : ` • ${t('chat.content.clickToDownload')}`}
        </p>
      </div>
    </a>
  )
}

function SharedEventCard({ path, title, hint, isOwnMessage }: {
  path: string
  title?: string
  hint?: SharedEventConflictHint
  isOwnMessage: boolean
}) {
  const { t, language } = useTranslation()
  const known = hint && hint.status !== 'unavailable' ? hint : undefined
  const isOwner = Boolean(known) && (known?.viewerStatus === 'owner' || isOwnMessage)
  const hasJoined = !isOwner && known?.viewerStatus === 'accepted'

  const formatRange = (range: SharedEventConflictHint): string => {
    const start = new Date(range.startDate)
    const end = new Date(range.endDate)
    if (Number.isNaN(start.getTime())) return ''
    const locale = interfaceLocale(language)
    if (range.isAllDay) return start.toLocaleDateString(locale, { dateStyle: 'short' })
    const startText = start.toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })
    if (Number.isNaN(end.getTime())) return startText
    const endText = start.toDateString() === end.toDateString()
      ? end.toLocaleTimeString(locale, { timeStyle: 'short' })
      : end.toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })
    return `${startText} – ${endText}`
  }

  return (
    <Link className={`${LINK_CARD_CLASS} items-start`} to={path}>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-palette-900 text-white dark:ring-1 dark:ring-palette-500/40">
        <Icon className="size-4" name="calendar" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-xs font-bold break-words">{title || t('chat.content.sharedEventTitle')}</p>
        <p className="truncate text-[11px] text-palette-900 dark:text-palette-200">
          {(known && formatRange(known)) || t('chat.content.sharedEventHint')}
        </p>
        {known && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {known.status !== 'past' && isOwner && (
              <span className={PALETTE_BADGE_CLASS}>{t('chat.content.sharedEventOwner')}</span>
            )}
            {known.status !== 'past' && hasJoined && (
              <span className={PALETTE_BADGE_CLASS}>{t('chat.content.sharedEventJoined')}</span>
            )}
            {known.status === 'conflict' && (
              <span
                className={`${BADGE_CLASS} max-w-full gap-1 bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200`}
                title={known.conflictTitles.join(', ')}
              >
                <span className="truncate">
                  {known.conflictCount === 1
                    ? t('chat.content.sharedEventConflictOne')
                    : t('chat.content.sharedEventConflictMany', { count: known.conflictCount })}
                  {known.conflictTitles[0] ? ` · ${known.conflictTitles[0]}` : ''}
                </span>
              </span>
            )}
            {known.status === 'free' && !isOwner && !hasJoined && (
              <span className={`${BADGE_CLASS} bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200`}>
                {t('chat.content.sharedEventFree')}
              </span>
            )}
            {known.status === 'past' && (
              <span className={`${BADGE_CLASS} bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300`}>
                {t('chat.content.sharedEventPast')}
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  )
}

export function ChatMessageCards({
  messageId,
  clientMessageId,
  isPending = false,
  body,
  attachment,
  poll,
  groupInvitation,
  isOwnMessage = false,
  currentUserId,
  canClosePoll = false,
  onVotePoll,
  onClosePoll,
  onRespondInvitation,
}: ChatMessageCardsProps) {
  const { t } = useTranslation()

  if (groupInvitation) {
    return (
      <div className={`${CARD_CLASS} p-3`}>
        <ChatInvitationCard invitation={groupInvitation} isOwnMessage={isOwnMessage} onRespond={onRespondInvitation} />
      </div>
    )
  }

  return (
    <>
      {attachment && (
        <AttachmentCard attachment={attachment} clientMessageId={isOwnMessage ? clientMessageId : undefined} isPending={isPending} />
      )}
      {poll && (
        <PollCard
          canClosePoll={canClosePoll}
          currentUserId={currentUserId}
          messageId={messageId}
          onClosePoll={onClosePoll}
          onVotePoll={onVotePoll}
          poll={poll}
        />
      )}
      {body.eventPath && (
        <SharedEventCard hint={body.eventHint} isOwnMessage={isOwnMessage} path={body.eventPath} title={body.cardTitle} />
      )}
      {body.notePath && (
        <Link className={`${LINK_CARD_CLASS} items-center`} to={body.notePath}>
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-600 text-white">
            <ChatActionIcon className="size-4" name="stickyNote" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 text-xs font-bold break-words">
              {(!body.eventPath && body.cardTitle) || t('chat.integrations.noteCardTitle')}
            </p>
            <p className="truncate text-[11px] text-amber-700 dark:text-amber-300">{t('chat.integrations.noteCardHint')}</p>
          </div>
        </Link>
      )}
    </>
  )
}
