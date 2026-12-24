import { useState } from 'react'
import { Link } from 'react-router-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import type {
  ChatMessageAttachment,
  ChatMessagePoll,
  ChatUserSummary,
} from '@/modules/chat/models/chat.types'
import {
  extractSharedLinks,
  splitMessageWithMentions,
} from '@/modules/chat/models/chatGroupInteraction'
import {
  extractShareTokenFromEventPath,
  type SharedEventConflictHint,
} from '@/modules/chat/models/chatSharedEventConflict'
import { chatApi } from '@/modules/chat/services/chatApi'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface ChatMessageContentProps {
  messageId?: string
  content: string
  attachment?: ChatMessageAttachment
  poll?: ChatMessagePoll
  isOwnMessage?: boolean
  mentions?: ChatUserSummary[]
  currentUserId?: string
  canClosePoll?: boolean
  sharedEventConflictHints?: Readonly<Record<string, SharedEventConflictHint>>
  onVotePoll?: (messageId: string, optionIds: string[]) => Promise<void>
  onClosePoll?: (messageId: string) => Promise<void>
}

function FormattedMessageText({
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

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const getFileBadge = (fileName: string): string => {
  const dotIdx = fileName.lastIndexOf('.')
  const ext = dotIdx >= 0 ? fileName.slice(dotIdx + 1).toUpperCase() : 'FILE'
  return ext.slice(0, 4) || 'FILE'
}

function PollCard({
  messageId,
  poll,
  isOwnMessage,
  currentUserId,
  canClosePoll,
  onVotePoll,
  onClosePoll,
}: {
  messageId?: string
  poll: ChatMessagePoll
  isOwnMessage: boolean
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
    <div
      className={`min-w-60 rounded-xl border p-3 ${isOwnMessage
          ? 'border-palette-200/20 bg-palette-200/10 text-white'
          : 'border-slate-200 bg-slate-50/90 text-slate-900 dark:border-[#213352] dark:bg-[#0b1424] dark:text-white'
        }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <ChatActionIcon className="mt-0.5 size-4 shrink-0 opacity-85" name="barChart" />
          <p className="text-sm font-extrabold leading-5">{poll.question}</p>
        </div>
        {poll.isClosed && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${isOwnMessage ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700 dark:bg-white/15 dark:text-slate-200'
              }`}
          >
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
                  ? (isOwnMessage
                    ? 'border-white bg-white/22 font-extrabold text-white'
                    : 'border-palette-900 bg-palette-50 font-extrabold text-palette-900 dark:border-palette-500 dark:bg-palette-900/70 dark:text-white')
                  : (isOwnMessage
                    ? 'border-palette-200/20 bg-[#07152b]/45 text-white/95 hover:bg-white/15'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white/90 dark:hover:bg-[#172642]')
                }`}
              disabled={poll.isClosed || isUpdating || !onVotePoll}
              key={opt.id}
              onClick={() => void toggleOption(opt.id)}
              type="button"
            >
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 transition-all ${isOwnMessage ? 'bg-white/18' : 'bg-palette-500/20 dark:bg-palette-500/25'
                  }`}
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

      <div className={`mt-2 flex items-center justify-between gap-2 text-[11px] ${isOwnMessage ? 'text-white/80' : 'text-slate-500 dark:text-slate-300'}`}>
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

export function ChatMessageContent({
  messageId,
  content,
  attachment,
  poll,
  isOwnMessage = false,
  mentions,
  currentUserId,
  canClosePoll = false,
  sharedEventConflictHints,
  onVotePoll,
  onClosePoll,
}: ChatMessageContentProps) {
  const { t, language } = useTranslation()
  const { eventPath, notePath, remainingText } = extractSharedLinks(content)
  const shareToken = extractShareTokenFromEventPath(eventPath)
  const conflictHint = shareToken ? sharedEventConflictHints?.[shareToken] : undefined
  const shouldHidePlainText = Boolean(poll && remainingText === poll.question)

  const formatSharedEventRange = (hint: SharedEventConflictHint): string => {
    const start = new Date(hint.startDate)
    const end = new Date(hint.endDate)
    if (Number.isNaN(start.getTime())) return ''
    const locale = interfaceLocale(language)
    if (hint.isAllDay) {
      return start.toLocaleDateString(locale, { dateStyle: 'short' })
    }
    const startText = start.toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })
    if (Number.isNaN(end.getTime())) return startText
    const sameDay =
      start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth() &&
      start.getDate() === end.getDate()
    const endText = sameDay
      ? end.toLocaleTimeString(locale, { timeStyle: 'short' })
      : end.toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })
    return `${startText} – ${endText}`
  }

  return (
    <div className="space-y-2">
      {remainingText && !shouldHidePlainText && (
        <FormattedMessageText
          isOwnMessage={isOwnMessage}
          mentions={mentions}
          text={remainingText}
        />
      )}

      {attachment && (
        attachment.kind === 'image' ? (
          <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/15">
            <a href={chatApi.getAttachmentUrl(attachment.id)} rel="noopener noreferrer" target="_blank">
              <img alt={attachment.originalName} className="max-h-64 w-full object-cover" loading="lazy" src={chatApi.getAttachmentUrl(attachment.id)} />
            </a>
            <div className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] ${isOwnMessage ? 'bg-black/20 text-white/90' : 'bg-slate-50 text-slate-600 dark:bg-white/5 dark:text-slate-300'}`}>
              <span className="truncate">{attachment.originalName}</span>
              <a className="shrink-0 font-bold underline-offset-2 hover:underline" download={attachment.originalName} href={chatApi.getAttachmentUrl(attachment.id, true)}>
                {t('chat.content.download')}
              </a>
            </div>
          </div>
        ) : (
          <a
            className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition ${isOwnMessage ? 'border-white/25 bg-white/15 text-white hover:bg-white/25' : 'border-palette-200/80 bg-palette-50/70 text-slate-900 hover:bg-palette-100/70 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10'}`}
            download={attachment.originalName}
            href={chatApi.getAttachmentUrl(attachment.id, true)}
          >
            <span className={`grid h-9 min-w-9 shrink-0 place-items-center rounded-lg px-1.5 text-[10px] font-black tracking-wide ${isOwnMessage ? 'bg-white/20 text-white' : 'bg-palette-900 text-white dark:ring-1 dark:ring-palette-500/40'}`}>
              {getFileBadge(attachment.originalName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold">{attachment.originalName}</p>
              <p className={`text-[11px] ${isOwnMessage ? 'text-white/80' : 'text-slate-500 dark:text-slate-300'}`}>
                {formatFileSize(attachment.sizeBytes)} • {t('chat.content.clickToDownload')}
              </p>
            </div>
          </a>
        )
      )}

      {poll && (
        <PollCard
          canClosePoll={canClosePoll}
          currentUserId={currentUserId}
          isOwnMessage={isOwnMessage}
          messageId={messageId}
          onClosePoll={onClosePoll}
          onVotePoll={onVotePoll}
          poll={poll}
        />
      )}

      {eventPath && (
        <Link
          className={`flex items-start gap-2.5 rounded-xl border p-2.5 transition ${isOwnMessage
              ? 'border-palette-200/20 bg-palette-200/10 text-white hover:bg-palette-200/18'
              : 'border-palette-200/80 bg-palette-50/70 text-slate-900 hover:bg-palette-100/70 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10'
            }`}
          to={eventPath}
        >
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-lg ${isOwnMessage ? 'bg-white/20 text-white' : 'bg-palette-900 text-white dark:ring-1 dark:ring-palette-500/40'
              }`}
          >
            <Icon className="size-4" name="calendar" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold">
              {conflictHint && conflictHint.status !== 'unavailable' && conflictHint.eventTitle
                ? conflictHint.eventTitle
                : t('chat.content.sharedEventTitle')}
            </p>
            <p className={`truncate text-[11px] ${isOwnMessage ? 'text-white/80' : 'text-palette-900 dark:text-palette-200'}`}>
              {conflictHint && conflictHint.status !== 'unavailable'
                ? formatSharedEventRange(conflictHint) || t('chat.content.sharedEventHint')
                : t('chat.content.sharedEventHint')}
            </p>
            {conflictHint && conflictHint.status !== 'unavailable' && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {conflictHint.status !== 'past' && (conflictHint.viewerStatus === 'owner' || isOwnMessage) && (
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${isOwnMessage
                        ? 'bg-white/20 text-white'
                        : 'bg-palette-100 text-palette-900 dark:bg-palette-900/60 dark:text-palette-200'
                      }`}
                  >
                    {t('chat.content.sharedEventOwner')}
                  </span>
                )}
                {conflictHint.status !== 'past' && !(conflictHint.viewerStatus === 'owner' || isOwnMessage) && conflictHint.viewerStatus === 'accepted' && (
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${isOwnMessage
                        ? 'bg-white/20 text-white'
                        : 'bg-palette-100 text-palette-900 dark:bg-palette-900/60 dark:text-palette-200'
                      }`}
                  >
                    {t('chat.content.sharedEventJoined')}
                  </span>
                )}
                {conflictHint.status === 'conflict' && (
                  <span
                    className={`inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${isOwnMessage
                        ? 'bg-amber-400/25 text-amber-100 ring-1 ring-amber-300/40'
                        : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                      }`}
                    title={conflictHint.conflictTitles.join(', ')}
                  >
                    <span className="truncate">
                      {conflictHint.conflictCount === 1
                        ? t('chat.content.sharedEventConflictOne')
                        : t('chat.content.sharedEventConflictMany', { count: conflictHint.conflictCount })}
                      {conflictHint.conflictTitles[0] ? ` · ${conflictHint.conflictTitles[0]}` : ''}
                    </span>
                  </span>
                )}
                {conflictHint.status === 'free' && !(conflictHint.viewerStatus === 'owner' || isOwnMessage || conflictHint.viewerStatus === 'accepted') && (
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${isOwnMessage
                        ? 'bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/40'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200'
                      }`}
                  >
                    {t('chat.content.sharedEventFree')}
                  </span>
                )}
                {conflictHint.status === 'past' && (
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${isOwnMessage
                        ? 'bg-white/15 text-white/80'
                        : 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                      }`}
                  >
                    {t('chat.content.sharedEventPast')}
                  </span>
                )}
              </div>
            )}
          </div>
        </Link>
      )}

      {notePath && (
        <Link
          className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition ${isOwnMessage
              ? 'border-white/25 bg-white/15 text-white hover:bg-white/25'
              : 'border-amber-200 bg-amber-50/80 text-slate-900 hover:bg-amber-100/80 dark:border-amber-700/50 dark:bg-amber-950/35 dark:text-white dark:hover:bg-amber-950/55'
            }`}
          to={notePath}
        >
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-lg ${isOwnMessage ? 'bg-white/20 text-white' : 'bg-amber-600 text-white'
              }`}
          >
            <ChatActionIcon className="size-4" name="stickyNote" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold">{t('chat.integrations.noteCardTitle')}</p>
            <p className={`truncate text-[11px] ${isOwnMessage ? 'text-white/80' : 'text-amber-700 dark:text-amber-300'}`}>
              {t('chat.integrations.noteCardHint')}
            </p>
          </div>
        </Link>
      )}
    </div>
  )
}
