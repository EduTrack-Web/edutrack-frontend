import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatMessageCards, ChatMessageText } from '@/modules/chat/components/ChatMessageContent'
import type { SharedEventConflictHint } from '@/modules/chat/models/chatSharedEventConflict'
import {
  CHAT_MESSAGE_REACTION_EMOJIS,
  type ChatGroupInvitationCard,
  type ChatMessageAttachment,
  type ChatMessagePoll,
  type ChatMessageReactionEmoji,
  type ChatMessageReactionItem,
  type ChatMessageReplyPreview,
  type ChatUserSummary,
} from '@/modules/chat/models/chat.types'
import { resolveChatMessageBody } from '@/modules/chat/models/chatMessageBody'
import { formatMessageTime } from '@/modules/chat/models/chatMessageDisplay'
import { isWithinChatRecallWindow } from '@/modules/chat/models/chatMessageValidation'
import type { OutgoingState } from '@/modules/chat/models/chatOutbox'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatAvatarUrl } from '@/shared/api/httpClient'

export interface RenderableChatMessage {
  id: string
  clientMessageId?: string
  outgoing?: OutgoingState
  content: string
  attachment?: ChatMessageAttachment
  poll?: ChatMessagePoll
  isDeletedByAdmin?: boolean
  isRecalled?: boolean
  isEdited?: boolean
  isPinned?: boolean
  replyTo?: ChatMessageReplyPreview
  mentions?: ChatUserSummary[]
  reactions?: ChatMessageReactionItem[]
  groupInvitation?: ChatGroupInvitationCard
  sender: ChatUserSummary
  createdAt: string
}

interface FloatingPopoverPosition {
  left: number
  top: number
  width: number
}

interface ChatMessageBubbleProps<TMessage extends RenderableChatMessage> {
  message: TMessage
  currentUserId: string
  isOwnMessage: boolean
  isReactionBusy: boolean
  isPinBusy?: boolean
  isReactionPickerOpen: boolean
  canManagePins?: boolean
  isReadOnly?: boolean
  showAvatar: boolean
  showSenderName?: boolean
  showTime: boolean
  highlighted: boolean
  language: 'VI' | 'EN'
  replyUnavailableLabel: string
  sharedEventConflictHints?: Readonly<Record<string, SharedEventConflictHint>>
  replyActionLabel: string
  reactActionLabel: string
  onReply: (message: TMessage) => void
  onJumpToReply: (messageId: string) => void
  onToggleReactionPicker: () => void
  onSelectReaction: (emoji: ChatMessageReactionEmoji) => void
  onTogglePin?: (message: TMessage) => Promise<void>
  onEdit?: (messageId: string, nextContent: string) => Promise<void>
  onRecall?: (messageId: string) => Promise<void>
  onDeleteForMe?: (messageId: string) => Promise<void>
  onVotePoll?: (messageId: string, optionIds: string[]) => Promise<void>
  onClosePoll?: (messageId: string) => Promise<void>
  onRespondInvitation?: (invitation: ChatGroupInvitationCard, accept: boolean) => Promise<void>
  onReport: (message: TMessage) => void
  extraActions?: (message: TMessage, closeMenu: () => void) => ReactNode
}

function computeClampedPopoverPosition(
  anchorRect: DOMRect,
  preferredWidth: number,
  estimatedHeight: number,
  preferRightAlign: boolean,
): FloatingPopoverPosition {
  const margin = 8
  const gap = 6
  const width = Math.min(preferredWidth, Math.max(160, window.innerWidth - margin * 2))
  const rawLeft = preferRightAlign ? anchorRect.right - width : anchorRect.left
  const left = Math.min(Math.max(margin, rawLeft), window.innerWidth - width - margin)
  const aboveTop = anchorRect.top - estimatedHeight - gap
  const belowTop = anchorRect.bottom + gap
  const top = aboveTop >= margin
    ? aboveTop
    : Math.min(belowTop, Math.max(margin, window.innerHeight - estimatedHeight - margin))
  return { left, top, width }
}

export function ChatMessageBubble<TMessage extends RenderableChatMessage>({
  message,
  currentUserId,
  isOwnMessage,
  isReactionBusy,
  isPinBusy = false,
  isReactionPickerOpen,
  canManagePins = false,
  isReadOnly = false,
  showAvatar,
  showSenderName = false,
  showTime,
  highlighted,
  language,
  replyUnavailableLabel,
  sharedEventConflictHints,
  replyActionLabel,
  reactActionLabel,
  onReply,
  onJumpToReply,
  onToggleReactionPicker,
  onSelectReaction,
  onTogglePin,
  onEdit,
  onRecall,
  onDeleteForMe,
  onVotePoll,
  onClosePoll,
  onRespondInvitation,
  onReport,
  extraActions,
}: ChatMessageBubbleProps<TMessage>) {
  const { t } = useTranslation()
  const [isEditing, setIsEditing] = useState(false)
  const [editDraft, setEditDraft] = useState(message.content)
  const [isMutating, setIsMutating] = useState(false)
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false)
  const [moreMenuPosition, setMoreMenuPosition] = useState<FloatingPopoverPosition>({ left: 8, top: 8, width: 224 })
  const [reactionPosition, setReactionPosition] = useState<FloatingPopoverPosition>({ left: 8, top: 8, width: 232 })
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const moreMenuRef = useRef<HTMLDivElement>(null)
  const reactionButtonRef = useRef<HTMLButtonElement>(null)
  const avatarUrl = formatAvatarUrl(message.sender.avatarUrl)
  const isRemoved = Boolean(message.isDeletedByAdmin || message.isRecalled)
  const isPending = Boolean(message.outgoing)
  const body = resolveChatMessageBody(message, sharedEventConflictHints)
  const hasTextBubble = isRemoved || isEditing || Boolean(body.text)
  const hasCards = !isRemoved
    && Boolean(message.attachment || message.poll || message.groupInvitation || body.eventPath || body.notePath)
  const canRecallForEveryone = Boolean(
    isOwnMessage && onRecall && !isRemoved && isWithinChatRecallWindow(message.createdAt),
  )
  const canEditMessage = Boolean(
    !isRemoved && isOwnMessage && onEdit && !isReadOnly && !message.poll && !message.groupInvitation && Boolean(message.content.trim()),
  )
  const canPinMessage = Boolean(!isRemoved && !isReadOnly && canManagePins && onTogglePin)
  const canReportMessage = Boolean(!isRemoved && !isOwnMessage)
  const hasExtraActions = Boolean(!isRemoved && !message.groupInvitation && extraActions)
  const showDeleteOptions = Boolean(!message.isDeletedByAdmin && (canRecallForEveryone || onDeleteForMe))
  const hasAnyMoreMenuItem = Boolean(
    canPinMessage
    || canEditMessage
    || hasExtraActions
    || canReportMessage
    || showDeleteOptions,
  )
  const currentUserReaction = message.reactions?.find((item) => item.userIds.includes(currentUserId))?.emoji
  const reactions = message.reactions ?? []

  useEffect(() => {
    if (!isMoreMenuOpen) return undefined
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!moreButtonRef.current?.contains(target) && !moreMenuRef.current?.contains(target)) {
        setIsMoreMenuOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMoreMenuOpen(false)
    }
    const closeOnViewportChange = () => setIsMoreMenuOpen(false)
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    window.addEventListener('resize', closeOnViewportChange)
    window.addEventListener('scroll', closeOnViewportChange, true)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('resize', closeOnViewportChange)
      window.removeEventListener('scroll', closeOnViewportChange, true)
    }
  }, [isMoreMenuOpen])

  const openReactionBar = () => {
    if (!isReactionPickerOpen && reactionButtonRef.current) {
      const rect = reactionButtonRef.current.getBoundingClientRect()
      setReactionPosition(computeClampedPopoverPosition(rect, 232, 44, isOwnMessage))
    }
    setIsMoreMenuOpen(false)
    onToggleReactionPicker()
  }

  const toggleMoreMenu = () => {
    if (isMoreMenuOpen) {
      setIsMoreMenuOpen(false)
      return
    }
    if (isReactionPickerOpen) {
      onToggleReactionPicker()
    }
    if (moreButtonRef.current) {
      const rect = moreButtonRef.current.getBoundingClientRect()
      setMoreMenuPosition(computeClampedPopoverPosition(rect, 232, 240, isOwnMessage))
    }
    setIsMoreMenuOpen(true)
  }

  const submitEdit = async () => {
    const trimmed = editDraft.trim()
    if (!onEdit || !trimmed || isMutating) return
    setIsMutating(true)
    try {
      await onEdit(message.id, trimmed)
      setIsEditing(false)
    } finally {
      setIsMutating(false)
    }
  }

  const handleRecall = async () => {
    if (!onRecall || isMutating) return
    setIsMoreMenuOpen(false)
    setIsMutating(true)
    try {
      await onRecall(message.id)
    } finally {
      setIsMutating(false)
    }
  }

  const handleDeleteForMe = async () => {
    if (!onDeleteForMe || isMutating) return
    setIsMoreMenuOpen(false)
    setIsMutating(true)
    try {
      await onDeleteForMe(message.id)
    } finally {
      setIsMutating(false)
    }
  }

  const isOnDark = isOwnMessage && hasTextBubble
  const senderName = !isOwnMessage && showSenderName
    ? <p className="mb-1 text-xs font-extrabold text-palette-900 dark:text-palette-200">{message.sender.fullName}</p>
    : null

  const replyQuote = message.replyTo && !isRemoved ? (
    message.replyTo.isUnavailable ? (
      <div className={`mb-1.5 rounded-xl border-l-2 px-2.5 py-1.5 text-xs italic ${
        isOnDark
          ? 'border-white/40 bg-white/10 text-white/75'
          : 'border-slate-300 bg-slate-100/80 text-slate-500 dark:border-white/25 dark:bg-white/5 dark:text-slate-400'
      }`}>
        {replyUnavailableLabel}
      </div>
    ) : (
      <button
        className={`mb-1.5 block w-full max-w-full rounded-xl border-l-2 px-2.5 py-1.5 text-left transition ${
          isOnDark
            ? 'border-white/60 bg-white/12 text-white hover:bg-white/18'
            : 'border-palette-900 bg-palette-50 text-palette-900 hover:bg-palette-100/80 dark:border-palette-500 dark:bg-[#0b1424] dark:text-white/90 dark:hover:bg-[#172642]'
        }`}
        onClick={() => onJumpToReply(message.replyTo!.id)}
        type="button"
      >
        <span className={`block truncate text-[11px] font-extrabold ${isOnDark ? 'text-white/90' : 'text-palette-900 dark:text-palette-200'}`}>
          {message.replyTo.sender?.fullName}
        </span>
        <span className={`block truncate text-xs ${isOnDark ? 'text-white/75' : 'text-slate-600 dark:text-slate-300'}`}>
          {formatChatPreview(message.replyTo.contentPreview ?? '', message.replyTo.attachment, t)}
        </span>
      </button>
    )
  ) : null

  const renderMeta = (onDark: boolean) => (showTime || message.isEdited || message.isPinned) && (
    <div className={`${onDark ? 'text-white/75' : 'text-slate-500 dark:text-slate-300'} mt-0.5 flex items-center justify-end gap-1.5 text-[10px]`}>
      {message.isPinned && !isRemoved && (
        <span>📌 {t('chat.pin.pinnedBadge')}</span>
      )}
      {message.isEdited && !isRemoved && (
        <span className="italic">{t('chat.message.editedBadge')}</span>
      )}
      {showTime && <time dateTime={message.createdAt}>{formatMessageTime(message.createdAt, language)}</time>}
    </div>
  )

  const actionControls = !isPending && !isEditing && ((!isRemoved && !isReadOnly) || hasAnyMoreMenuItem) ? (
    <div
      className={`relative flex shrink-0 items-center gap-0.5 transition ${
        isReactionPickerOpen || isMoreMenuOpen
          ? 'opacity-100'
          : 'opacity-85 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100'
      }`}
      data-reaction-picker-root="true"
    >
      {!isRemoved && !isReadOnly && (
        <>
          <button
            aria-expanded={isReactionPickerOpen}
            aria-label={`${reactActionLabel}: ${message.sender.fullName}`}
            className="flex size-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:opacity-50 sm:size-8 dark:hover:bg-white/10 dark:hover:text-white"
            disabled={isReactionBusy}
            onClick={openReactionBar}
            ref={reactionButtonRef}
            title={reactActionLabel}
            type="button"
          >
            <ChatActionIcon className="size-4" name="smile" />
          </button>
          <button
            aria-label={`${replyActionLabel}: ${message.sender.fullName}`}
            className="flex size-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 sm:size-8 dark:hover:bg-white/10 dark:hover:text-white"
            onClick={() => onReply(message)}
            title={replyActionLabel}
            type="button"
          >
            <ChatActionIcon className="size-4" name="reply" />
          </button>
        </>
      )}

      {hasAnyMoreMenuItem && (
        <button
          aria-expanded={isMoreMenuOpen}
          aria-haspopup="menu"
          aria-label={t('chat.bubble.optionsAria')}
          className="flex size-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:opacity-50 sm:size-8 dark:hover:bg-white/10 dark:hover:text-white"
          disabled={isMutating}
          onClick={toggleMoreMenu}
          ref={moreButtonRef}
          title={t('chat.bubble.moreTitle')}
          type="button"
        >
          <ChatActionIcon className="size-4" name="more" />
        </button>
      )}

      {!isRemoved && isReactionPickerOpen && createPortal(
        <div
          aria-label={reactActionLabel}
          className="fixed z-[95] flex items-center justify-between gap-1 rounded-full border border-slate-200 bg-white/98 p-1 shadow-xl backdrop-blur-xl dark:border-[#213352] dark:bg-[#0b1424]"
          data-reaction-picker-root="true"
          role="group"
          style={{ left: reactionPosition.left, top: reactionPosition.top, width: reactionPosition.width }}
        >
          {CHAT_MESSAGE_REACTION_EMOJIS.map((emoji) => {
            const active = currentUserReaction === emoji
            return (
              <button
                aria-label={`${reactActionLabel} ${emoji}`}
                aria-pressed={active}
                className={`grid size-8 place-items-center rounded-full text-base transition hover:scale-110 ${
                  active
                    ? 'bg-palette-100 ring-2 ring-palette-900 dark:bg-palette-900/70 dark:ring-palette-500'
                    : 'hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
                disabled={isReactionBusy}
                key={emoji}
                onClick={() => onSelectReaction(emoji)}
                type="button"
              >
                {emoji}
              </button>
            )
          })}
        </div>,
        document.body,
      )}

      {isMoreMenuOpen && createPortal(
        <div
          className="fixed z-[95] max-h-[min(70dvh,22rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl dark:border-[#213352] dark:bg-[#0b1424]"
          ref={moreMenuRef}
          role="menu"
          style={{ left: moreMenuPosition.left, top: moreMenuPosition.top, width: moreMenuPosition.width }}
        >
          {canPinMessage && (
            <button
              className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-[#052659] transition hover:bg-palette-50 disabled:opacity-50 dark:text-white dark:hover:bg-white/10"
              disabled={isPinBusy}
              onClick={() => {
                setIsMoreMenuOpen(false)
                void onTogglePin?.(message)
              }}
              role="menuitem"
              type="button"
            >
              <ChatActionIcon
                className={`size-3.5 shrink-0 ${message.isPinned ? 'text-amber-600 dark:text-amber-300' : 'text-palette-900 dark:text-palette-200'}`}
                name={message.isPinned ? 'pinOff' : 'pin'}
              />
              <span>{message.isPinned ? t('chat.pin.unpinAction') : t('chat.pin.action')}</span>
            </button>
          )}

          {canEditMessage && (
            <button
              className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-[#052659] transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10"
              onClick={() => {
                setIsMoreMenuOpen(false)
                setEditDraft(message.content)
                setIsEditing(true)
              }}
              role="menuitem"
              type="button"
            >
              <ChatActionIcon className="size-3.5 shrink-0 text-palette-900 dark:text-palette-200" name="pencil" />
              <span>{t('chat.message.editAction')}</span>
            </button>
          )}

          {hasExtraActions && extraActions?.(message, () => setIsMoreMenuOpen(false))}

          {canReportMessage && (
            <button
              className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-semibold text-[#052659] transition hover:bg-rose-50 hover:text-rose-600 dark:text-white dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
              onClick={() => {
                setIsMoreMenuOpen(false)
                onReport(message)
              }}
              role="menuitem"
              type="button"
            >
              <ChatActionIcon className="size-3.5 shrink-0 text-rose-500 dark:text-rose-400" name="flag" />
              <span>{t('chat.bubble.reportViolation')}</span>
            </button>
          )}

          {showDeleteOptions && (canPinMessage || canEditMessage || canReportMessage || hasExtraActions) && (
            <div className="my-1 border-t border-slate-200/80 dark:border-[#192740]" role="separator" />
          )}

          {canRecallForEveryone && (
            <button
              className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold text-[#052659] transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10"
              onClick={() => void handleRecall()}
              role="menuitem"
              type="button"
            >
              <ChatActionIcon className="size-3.5 shrink-0 text-palette-900 dark:text-palette-200" name="undo" />
              <span>{t('chat.message.recallEveryone')}</span>
            </button>
          )}

          {isOwnMessage && !isRemoved && onRecall && !canRecallForEveryone && (
            <p className="px-2.5 py-1 text-[11px] leading-4 text-slate-500 dark:text-white/55">
              {t('chat.message.recallExpiredHint')}
            </p>
          )}

          {onDeleteForMe && !message.isDeletedByAdmin && (
            <button
              className="flex min-h-9 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15"
              onClick={() => void handleDeleteForMe()}
              role="menuitem"
              type="button"
            >
              <ChatActionIcon className="size-3.5 shrink-0" name="trash" />
              <span>{t('chat.message.deleteForMe')}</span>
            </button>
          )}
        </div>,
        document.body,
      )}
    </div>
  ) : null

  return (
    <article
      className={`group flex scroll-m-20 flex-col gap-1 rounded-2xl transition ${highlighted ? 'ring-2 ring-palette-700 ring-offset-4 ring-offset-transparent dark:ring-palette-500' : ''}`}
      id={`chat-message-${message.id}`}
    >
      <div className={`flex items-end gap-1.5 sm:gap-2 ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
        {!isOwnMessage && (showAvatar
          ? (avatarUrl
            ? <img alt="" className="size-8 shrink-0 rounded-full object-cover sm:size-9" src={avatarUrl} />
            : <span className="grid size-8 shrink-0 place-items-center rounded-full bg-palette-100 text-xs font-black text-palette-900 sm:size-9 dark:bg-palette-900/70 dark:text-white">{message.sender.fullName.charAt(0).toUpperCase()}</span>)
          : <span aria-hidden="true" className="size-8 shrink-0 sm:size-9" />)}

        {isOwnMessage && actionControls}

        <div className={`${isEditing ? 'w-full max-w-[92%] sm:max-w-[78%] md:min-w-[28rem]' : 'min-w-0 max-w-[76%] sm:max-w-[72%]'} flex flex-col gap-1.5 ${isOwnMessage ? 'items-end' : 'items-start'} ${message.outgoing?.status === 'sending' ? 'opacity-70' : ''}`}>
          {!hasTextBubble && senderName}
          {!hasTextBubble && replyQuote}
          {hasTextBubble && (
            <div className={`${isEditing ? 'w-full' : 'max-w-full min-w-0'} rounded-2xl px-3.5 py-2.5 ${isOwnMessage ? 'rounded-br-md bg-palette-900 text-white shadow-sm dark:border dark:border-palette-200/20 dark:bg-gradient-to-br dark:from-[#0e2a57] dark:to-[#091c3d]' : 'rounded-bl-md border border-slate-200/80 bg-white text-slate-900 shadow-sm dark:border-[#213352] dark:bg-[#111d33] dark:text-[#eef6ff]'}`}>
              {senderName}
              {replyQuote}
              {isRemoved ? (
                <p className="text-xs italic opacity-75">{message.content}</p>
              ) : isEditing ? (
                <div className="space-y-2.5">
                  <textarea
                    aria-label={t('chat.message.editAction')}
                    className="gcal-scrollbar min-h-28 max-h-64 w-full resize-none overflow-y-auto rounded-xl border border-white/40 bg-black/15 px-3 py-2.5 text-sm leading-6 text-white outline-none placeholder:text-white/60 focus:border-white"
                    onChange={(event) => setEditDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault()
                        void submitEdit()
                      }
                      if (event.key === 'Escape') {
                        event.preventDefault()
                        setIsEditing(false)
                      }
                    }}
                    rows={4}
                    value={editDraft}
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      className="rounded-xl bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
                      onClick={() => setIsEditing(false)}
                      type="button"
                    >
                      {t('chat.message.cancelEdit')}
                    </button>
                    <button
                      className="rounded-xl bg-white px-4 py-1.5 text-xs font-extrabold text-palette-900 transition hover:bg-palette-50 disabled:opacity-45"
                      disabled={!editDraft.trim() || isMutating}
                      onClick={() => void submitEdit()}
                      type="button"
                    >
                      {t('chat.message.saveEdit')}
                    </button>
                  </div>
                </div>
              ) : (
                <ChatMessageText isOwnMessage={isOwnMessage} mentions={message.mentions} text={body.text} />
              )}
              {!hasCards && renderMeta(isOwnMessage)}
            </div>
          )}
          {hasCards && (
            <ChatMessageCards
              attachment={message.attachment}
              body={body}
              canClosePoll={isOwnMessage || canManagePins}
              clientMessageId={message.clientMessageId}
              currentUserId={currentUserId}
              groupInvitation={message.groupInvitation}
              isOwnMessage={isOwnMessage}
              isPending={isPending}
              messageId={message.id}
              onClosePoll={onClosePoll}
              onRespondInvitation={onRespondInvitation}
              onVotePoll={onVotePoll}
              poll={message.poll}
            />
          )}
          {hasCards && renderMeta(false)}
        </div>

        {!isOwnMessage && actionControls}
      </div>

      {reactions.length > 0 && !isRemoved && (
        <div className={`flex flex-wrap gap-1 ${isOwnMessage ? 'justify-end pr-1' : 'pl-10 sm:pl-11'}`}>
          {reactions.map((reaction) => {
            const active = reaction.userIds.includes(currentUserId)
            return (
              <button
                aria-label={`${reaction.emoji} (${reaction.count})`}
                aria-pressed={active}
                className={`inline-flex min-h-7 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-bold transition disabled:opacity-50 ${
                  active
                    ? 'border-palette-900 bg-palette-50 text-palette-900 dark:border-palette-500 dark:bg-palette-900/70 dark:text-white'
                    : 'border-slate-200 bg-white/95 text-slate-700 hover:bg-white dark:border-[#213352] dark:bg-[#111d33] dark:text-white/80 dark:hover:bg-[#172642]'
                }`}
                disabled={isReactionBusy || isReadOnly}
                key={reaction.emoji}
                onClick={() => onSelectReaction(reaction.emoji)}
                type="button"
              >
                <span>{reaction.emoji}</span>
                <span className="text-[11px]">{reaction.count}</span>
              </button>
            )
          })}
        </div>
      )}
    </article>
  )
}
