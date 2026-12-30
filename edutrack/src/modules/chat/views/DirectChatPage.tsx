import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChatConnectionBanner } from '@/modules/chat/views/ChatConnectionBanner'
import { createPortal } from 'react-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatArchivePanel } from '@/modules/chat/components/ChatArchivePanel'
import { ChatComposerGuide } from '@/modules/chat/components/ChatComposerGuide'
import { ChatAttachmentButton, ChatAttachmentPreview } from '@/modules/chat/components/ChatAttachmentBar'
import { ChatComposerIntegrationsMenu } from '@/modules/chat/components/ChatComposerIntegrationsMenu'
import { ChatCreateFromMessageDialog } from '@/modules/chat/components/ChatCreateFromMessageDialog'
import { ChatEmojiPickerButton } from '@/modules/chat/components/ChatEmojiPickerButton'
import { ChatModerationButton } from '@/modules/chat/components/ChatModerationButton'
import { ChatMessageBubble } from '@/modules/chat/components/ChatMessageBubble'
import { ChatMessageExtraActions } from '@/modules/chat/components/ChatMessageQuickActions'
import { ChatDeliveryStatus } from '@/modules/chat/components/ChatDeliveryStatus'
import { ChatPinnedBanner } from '@/modules/chat/components/ChatPinnedBanner'
import { ChatUserProfileDialog } from '@/modules/chat/components/ChatUserProfileDialog'
import { ReportMessageDialog } from '@/modules/chat/components/ReportMessageDialog'
import { ChatPresenceAvatar, ChatPresenceLabel } from '@/modules/chat/components/ChatPresence'
import { ChatStrangerNotice } from '@/modules/chat/components/ChatStrangerNotice'
import { ChatStrangerTag } from '@/modules/chat/components/ChatStrangerTag'
import { formatTypingText } from '@/modules/chat/models/chatTyping'
import type {
  ChatArchiveResponse,
  ChatGroupInvitationCard,
  ChatMessageReactionEmoji,
  ChatPinnedMessageItem,
  ChatUserSummary,
  DirectChatMessage,
  DirectConversationSummary,
} from '@/modules/chat/models/chat.types'
import {
  endsMessageRun,
  formatMessageDate,
  startsMessageDate,
  startsMessageRun,
} from '@/modules/chat/models/chatMessageDisplay'
import { directClearTarget } from '@/modules/chat/models/clearHistoryTarget'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { chatMessageKey, type WithOutgoing } from '@/modules/chat/models/chatOutbox'
import type { StoredReplyPreview } from '@/modules/chat/services/chatDraftStorage'
import type { ChatAttachmentDraftState } from '@/modules/chat/viewmodels/useChatAttachmentDraft'
import { ChatImageViewerProvider } from '@/modules/chat/viewmodels/ChatImageViewerProvider'
import { useChatLayout } from '@/modules/chat/viewmodels/useChatLayout'
import { useDirectConversationViewModel } from '@/modules/chat/viewmodels/useDirectConversationViewModel'
import { useSharedEventConflictHints } from '@/modules/chat/viewmodels/useSharedEventConflictHints'
import { useChatPasteFiles } from '@/modules/chat/viewmodels/useChatPasteFiles'
import { useSmartMessageScroll } from '@/modules/chat/viewmodels/useSmartMessageScroll'
import { useChatPrivacyState } from '@/modules/chat/viewmodels/useChatPresence'
import { useLanguage } from '@/modules/i18n/viewmodels/useLanguage'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function DirectChatPage() {
  const { t } = useTranslation()
  const vm = useDirectConversationViewModel()
  const { blockActions, requestBlock, requestClear } = useChatLayout().vm
  const [isInformationOpen, setIsInformationOpen] = useState(false)
  const [isReportingUser, setIsReportingUser] = useState(false)
  const [profileUser, setProfileUser] = useState<ChatUserSummary | null>(null)

  useEffect(() => {
    if (!isInformationOpen) return undefined
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsInformationOpen(false)
    }
    const desktopQuery = window.matchMedia('(min-width: 1536px)')
    const closeAtDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setIsInformationOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    desktopQuery.addEventListener('change', closeAtDesktop)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      desktopQuery.removeEventListener('change', closeAtDesktop)
    }
  }, [isInformationOpen])

  if (vm.isLoading) return <div className="content-card mx-auto h-full max-w-[96rem] animate-pulse" aria-label={t('chat.directPage.loadingAria')} />
  if (vm.loadError || !vm.conversation) return (
    <section className="content-card mx-auto max-w-xl p-6 text-center">
      <h1 className="text-xl font-black text-[#052659] dark:text-white">{t('chat.directPage.openErrorTitle')}</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-white/70">{vm.loadError}</p>
      <div className="mt-5 flex justify-center gap-3"><button className="secondary-button" onClick={vm.goBack} type="button">{t('chat.common.backToList')}</button><button className="primary-button" onClick={() => void vm.retry()} type="button">{t('chat.common.retry')}</button></div>
    </section>
  )

  const conversation = vm.conversation
  const isSelfConversation = conversation.participant.id === vm.currentUserId
  const displayTitle = isSelfConversation ? t('chat.common.selfMessages') : conversation.participant.fullName

  const canModerate = !isSelfConversation && !conversation.participant.isDeleted
  const moderation = canModerate
    ? {
      onBlock: () => {
        setIsInformationOpen(false)
        requestBlock(conversation.participant)
      },
      onReport: () => setIsReportingUser(true),
    }
    : undefined

  const clearHistory = () => {
    setIsInformationOpen(false)
    requestClear(directClearTarget(conversation, vm.currentUserId, displayTitle))
  }

  return (
    <ChatImageViewerProvider images={vm.archive.images}>
    <div className="grid h-full min-h-0 min-w-0 2xl:grid-cols-[minmax(28rem,1fr)_19rem]">
      <section className="flex h-full min-h-0 min-w-0 flex-col bg-slate-50/60 dark:bg-[#070e1b]" aria-label={t('chat.directPage.chatAria', { name: displayTitle })}>
        <header className="flex h-14 shrink-0 items-center gap-2.5 border-b border-slate-200 bg-white px-3 sm:px-4 dark:border-white/10 dark:bg-[#070e1b]">
          <button aria-label={t('chat.directPage.backAria')} className="grid size-9 shrink-0 place-items-center rounded-full text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 lg:hidden dark:text-white dark:hover:bg-white/10" onClick={vm.goBack} type="button"><ChatActionIcon name="back" /></button>
          <button
            aria-label={t('chat.directPage.viewInfoAria', { name: displayTitle })}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left transition hover:opacity-85 focus-visible:outline-2 focus-visible:outline-palette-700"
            onClick={() => setProfileUser(conversation.participant)}
            type="button"
          >
            <ChatPresenceAvatar size="compact" user={conversation.participant} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-sm font-black text-[#052659] sm:text-base dark:text-white">{displayTitle}</h1>
              {isSelfConversation
                ? <span className="block truncate text-[11px] text-slate-500 dark:text-white/55">{t('chat.common.selfStorageSubtitle')}</span>
                : conversation.isStranger
                  ? <span className="mt-0.5 flex"><ChatStrangerTag /></span>
                  : <ChatPresenceLabel className="block truncate text-[11px] text-slate-500 dark:text-white/55" user={conversation.participant} />}
            </div>
          </button>
          <button aria-expanded={isInformationOpen} aria-label={t('chat.directPage.openInfoAria')} className="grid size-9 shrink-0 place-items-center rounded-full text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 2xl:hidden dark:text-palette-200 dark:hover:bg-white/10" onClick={() => setIsInformationOpen(true)} type="button"><ChatActionIcon name="info" /></button>
        </header>
        <ChatConnectionBanner isSocketDown={vm.isSocketDown} />

        <ChatPinnedBanner
          canManagePins={!conversation.isStranger}
          onJumpToMessage={(messageId) => void vm.jumpToMessage(messageId)}
          onUnpin={vm.unpinMessageById}
          pinnedMessages={vm.pinnedMessages}
        />

        <DirectMessagesPanel
          key={conversation.id}
          conversationId={conversation.id}
          canSend={vm.canSend}
          recipientDeleted={Boolean(conversation.participant.isDeleted)}
          strangerNotice={conversation.isStranger
            ? (
              <ChatStrangerNotice
                friendRequest={conversation.friendRequest}
                isBusy={vm.isFriendActionBusy}
                name={conversation.participant.fullName}
                onAccept={() => void vm.acceptFriendRequest()}
                onAddFriend={() => void vm.sendFriendRequest()}
              />
            )
            : undefined}
          currentUserId={vm.currentUserId}
          draft={vm.messageDraft}
          error={vm.messageError}
          hasOlderMessages={vm.hasOlderMessages}
          highlightedMessageId={vm.highlightedMessageId}
          attachment={vm.attachment}
          isLoadingOlder={vm.isLoadingOlderMessages}
          messages={vm.messages}
          onCancelReply={vm.cancelReply}
          onDraftChange={vm.setMessageDraft}
          onEditMessage={vm.editMessage}
          onGoToLatest={vm.goToLatestMessages}
          onJumpToMessage={vm.jumpToMessage}
          onLoadOlder={vm.loadOlderMessages}
          onRecallMessage={vm.recallMessage}
          onDeleteForMe={vm.deleteMessageForMe}
          onReply={vm.startReply}
          onRespondInvitation={vm.respondToInvitation}
          onDiscardMessage={vm.discardMessage}
          onRetryMessage={vm.retryMessage}
          onSend={vm.sendMessage}
          onShareLink={vm.sendQuickMessage}
          onTogglePin={vm.togglePinMessage}
          onToggleReaction={vm.toggleReaction}
          participantLastReadAt={conversation.participantLastReadAt}
          pinningMessageIds={vm.pinningMessageIds}
          reactingMessageIds={vm.reactingMessageIds}
          replyTarget={vm.replyTarget}
          typingUsers={vm.typingUsers}
        />
      </section>

      <aside className="hidden min-h-0 border-l border-slate-200 bg-white 2xl:flex 2xl:flex-col dark:border-white/10 dark:bg-[#070e1b]" aria-label={t('chat.directPage.infoAria')}>
        <header className="flex h-14 shrink-0 items-center border-b border-slate-200 px-4 dark:border-white/10">
          <h2 className="text-sm font-black text-[#052659] dark:text-white">{t('chat.directPage.infoHeading')}</h2>
        </header>
        <div className="auto-hide-scrollbar min-h-0 flex-1 overflow-y-auto p-3.5">
          <ConversationInformation
            archive={vm.archive}
            conversation={conversation}
            isLoadingArchive={vm.isLoadingArchive}
            isSelfConversation={isSelfConversation}
            moderation={moderation}
            onClearHistory={clearHistory}
            onJumpToMessage={(messageId) => void vm.jumpToMessage(messageId)}
            onOpenProfile={() => setProfileUser(conversation.participant)}
            onUnpin={vm.unpinMessageById}
            pinnedMessages={vm.pinnedMessages}
          />
        </div>
      </aside>

      {isInformationOpen && createPortal(
        <div className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-[2px] 2xl:hidden" onMouseDown={() => setIsInformationOpen(false)} role="presentation">
          <aside aria-label={t('chat.directPage.infoAria')} aria-modal="true" className="absolute top-2 right-2 bottom-2 flex w-[min(22rem,calc(100vw-1rem))] min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-[#213352] dark:bg-[#0b1424]" onMouseDown={(event) => event.stopPropagation()} role="dialog">
            <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 dark:border-[#192740]">
              <h2 className="text-sm font-black text-[#052659] dark:text-white">{t('chat.directPage.infoHeading')}</h2>
              <button aria-label={t('chat.directPage.closeInfoAria')} className="grid size-9 place-items-center rounded-full text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-white dark:hover:bg-white/10" onClick={() => setIsInformationOpen(false)} type="button"><ChatActionIcon name="close" /></button>
            </header>
            <div className="auto-hide-scrollbar min-h-0 flex-1 overflow-y-auto p-3.5">
              <ConversationInformation
                archive={vm.archive}
                conversation={conversation}
                isLoadingArchive={vm.isLoadingArchive}
                isSelfConversation={isSelfConversation}
                moderation={moderation}
                onClearHistory={clearHistory}
                onJumpToMessage={(messageId) => {
                  setIsInformationOpen(false)
                  void vm.jumpToMessage(messageId)
                }}
                onOpenProfile={() => {
                  setIsInformationOpen(false)
                  setProfileUser(conversation.participant)
                }}
                onUnpin={vm.unpinMessageById}
                pinnedMessages={vm.pinnedMessages}
              />
            </div>
          </aside>
        </div>,
        document.body,
      )}

      {profileUser && (
        <ChatUserProfileDialog
          {...blockActions(profileUser)}
          conversationPath={conversation.isStranger ? undefined : `/chat/conversations/${conversation.id}`}
          onClose={() => setProfileUser(null)}
          onFriendRequestSent={vm.refreshConversation}
          user={profileUser}
        />
      )}
      <ReportMessageDialog
        onClose={() => setIsReportingUser(false)}
        target={isReportingUser
          ? { targetType: 'user', targetId: conversation.participant.id, name: conversation.participant.fullName }
          : null}
      />
    </div>
    </ChatImageViewerProvider>
  )
}

interface DirectMessagesPanelProps {
  conversationId: string
  messages: WithOutgoing<DirectChatMessage>[]
  currentUserId: string
  draft: string
  error: string | null
  canSend: boolean
  recipientDeleted: boolean
  strangerNotice?: ReactNode
  replyTarget: StoredReplyPreview | null
  reactingMessageIds: ReadonlySet<string>
  pinningMessageIds: ReadonlySet<string>
  typingUsers: Array<{ userId: string; fullName: string }>
  participantLastReadAt?: string
  hasOlderMessages: boolean
  highlightedMessageId: string
  isLoadingOlder: boolean
  onDraftChange: (value: string) => void
  onReply: (message: DirectChatMessage) => void
  onCancelReply: () => void
  onRespondInvitation: (invitation: ChatGroupInvitationCard, accept: boolean) => Promise<void>
  onTogglePin: (message: DirectChatMessage) => Promise<void>
  onEditMessage: (messageId: string, nextContent: string) => Promise<void>
  onRecallMessage: (messageId: string) => Promise<void>
  onDeleteForMe: (messageId: string) => Promise<void>
  onToggleReaction: (messageId: string, emoji: ChatMessageReactionEmoji) => Promise<void>
  onJumpToMessage: (messageId: string) => Promise<void>
  onLoadOlder: () => Promise<void>
  onGoToLatest: () => Promise<void>
  onSend: () => void
  onRetryMessage: (clientMessageId: string) => void
  onDiscardMessage: (clientMessageId: string) => void
  attachment: ChatAttachmentDraftState
  onShareLink: (content: string) => Promise<void>
}

function DirectMessagesPanel({
  conversationId,
  messages,
  currentUserId,
  draft,
  error,
  attachment,
  canSend,
  recipientDeleted,
  strangerNotice,
  replyTarget,
  reactingMessageIds,
  pinningMessageIds,
  typingUsers,
  participantLastReadAt,
  hasOlderMessages,
  highlightedMessageId,
  isLoadingOlder,
  onDraftChange,
  onReply,
  onCancelReply,
  onRespondInvitation,
  onTogglePin,
  onEditMessage,
  onRecallMessage,
  onDeleteForMe,
  onToggleReaction,
  onJumpToMessage,
  onLoadOlder,
  onGoToLatest,
  onSend,
  onRetryMessage,
  onDiscardMessage,
  onShareLink,
}: DirectMessagesPanelProps) {
  const { language } = useLanguage()
  const { t } = useTranslation()
  const { showReadReceipts } = useChatPrivacyState()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  useChatPasteFiles(textareaRef, attachment.selectFiles)
  const lastMessage = messages.at(-1)
  const { listRef, isNearBottom, pendingNewCount, handleScroll, scrollToBottom } = useSmartMessageScroll(
    lastMessage && chatMessageKey(lastMessage),
    lastMessage?.sender.id,
    currentUserId,
    highlightedMessageId,
    messages.length,
    conversationId,
  )
  const [openReactionMessageId, setOpenReactionMessageId] = useState<string | null>(null)
  const sharedEventConflictHints = useSharedEventConflictHints(messages)
  const [calendarSourceText, setCalendarSourceText] = useState<string | null>(null)
  const [reportTarget, setReportTarget] = useState<{
    targetType: 'direct_message'
    messageId: string
    senderName: string
    contentPreview: string
  } | null>(null)

  useEffect(() => {
    if (!openReactionMessageId) return undefined
    const closePicker = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-reaction-picker-root="true"]')) {
        setOpenReactionMessageId(null)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenReactionMessageId(null)
    }
    document.addEventListener('pointerdown', closePicker)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closePicker)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [openReactionMessageId])

  const insertEmojiAtCursor = (emoji: string) => {
    const textarea = textareaRef.current
    const start = textarea?.selectionStart ?? draft.length
    const end = textarea?.selectionEnd ?? draft.length
    const nextValue = `${draft.slice(0, start)}${emoji}${draft.slice(end)}`
    const nextCursor = start + emoji.length
    onDraftChange(nextValue)
    window.requestAnimationFrame(() => {
      const el = textareaRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(nextCursor, nextCursor)
    })
  }

  const readCutoffMs = showReadReceipts && participantLastReadAt ? Date.parse(participantLastReadAt) : Number.NaN
  let lastSeenOwnMessageId: string | null = null
  if (!Number.isNaN(readCutoffMs)) {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const msg = messages[index]!
      if (!msg.outgoing && msg.sender.id === currentUserId && Date.parse(msg.createdAt) <= readCutoffMs) {
        lastSeenOwnMessageId = msg.id
        break
      }
    }
  }

  const typingText = formatTypingText(typingUsers, t)

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          className="gcal-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-3 sm:p-4 dark:bg-[#070e1b]"
          onScroll={handleScroll}
          ref={listRef}
        >
        {hasOlderMessages && <div className="flex justify-center"><button className="min-h-11 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-[#052659] shadow-sm disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white" disabled={isLoadingOlder} onClick={() => void onLoadOlder()} type="button">{isLoadingOlder ? t('chat.common.loading') : t('chat.groupPage.loadOlder')}</button></div>}
        {highlightedMessageId && <div className="flex justify-center"><button className="min-h-11 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-[#052659] shadow-sm dark:border-[#213352] dark:bg-[#111d33] dark:text-white" onClick={() => void onGoToLatest()} type="button">{t('chat.groupPage.goLatest')}</button></div>}
        {messages.length === 0 ? (
          <div className="grid h-full min-h-64 place-items-center text-center">
            <div>
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon name="message" /></span>
              <p className="mt-3 text-sm font-bold text-[#052659] dark:text-white">{t('chat.common.startTitle')}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-white/55">{t('chat.directPage.startDesc')}</p>
            </div>
          </div>
        ) : messages.map((message, index) => <Fragment key={chatMessageKey(message)}>
          {startsMessageDate(messages, index) && <div className="flex justify-center py-2"><time className="rounded-full bg-slate-500/18 px-3 py-1 text-[11px] font-bold text-slate-600 dark:border dark:border-palette-200/12 dark:bg-[#0f1d35]/90 dark:text-palette-100/85" dateTime={message.createdAt}>{formatMessageDate(message.createdAt, language)}</time></div>}
          <ChatMessageBubble
            canManagePins
            currentUserId={currentUserId}
            isReadOnly={Boolean(strangerNotice)}
            onRespondInvitation={onRespondInvitation}
            highlighted={message.id === highlightedMessageId}
            isOwnMessage={message.sender.id === currentUserId}
            isPinBusy={pinningMessageIds.has(message.id)}
            isReactionBusy={reactingMessageIds.has(message.id)}
            isReactionPickerOpen={openReactionMessageId === message.id}
            language={language}
            message={message}
            sharedEventConflictHints={sharedEventConflictHints}
            extraActions={(msg, closeMenu) => (
              <ChatMessageExtraActions
                message={msg}
                onAfterAction={closeMenu}
                onOpenCalendarDialog={setCalendarSourceText}
              />
            )}
            onEdit={onEditMessage}
            onJumpToReply={(replyId) => void onJumpToMessage(replyId)}
            onRecall={onRecallMessage}
            onDeleteForMe={onDeleteForMe}
            onReply={(target) => {
              onReply(target)
              window.requestAnimationFrame(() => textareaRef.current?.focus())
            }}
            onReport={(msg) =>
              setReportTarget({
                targetType: 'direct_message',
                messageId: msg.id,
                senderName: msg.sender.fullName,
                contentPreview: formatChatPreview(msg.content, msg.attachment, t),
              })
            }
            onSelectReaction={(emoji) => {
              setOpenReactionMessageId(null)
              void onToggleReaction(message.id, emoji)
            }}
            onTogglePin={onTogglePin}
            onToggleReactionPicker={() =>
              setOpenReactionMessageId((current) => (current === message.id ? null : message.id))
            }
            reactActionLabel={t('chat.group.reactAction')}
            replyActionLabel={t('chat.group.replyAction')}
            replyUnavailableLabel={t('chat.group.replyUnavailable')}
            showAvatar={startsMessageRun(messages, index)}
            showTime={endsMessageRun(messages, index)}
          />
          {(message.outgoing?.status === 'failed'
            || message.id === lastSeenOwnMessageId
            || (index === messages.length - 1 && message.sender.id === currentUserId && !message.isRecalled && !message.isDeletedByAdmin)) && (
            <ChatDeliveryStatus
              isSeen={message.id === lastSeenOwnMessageId}
              onDiscard={() => onDiscardMessage(message.clientMessageId)}
              onRetry={() => onRetryMessage(message.clientMessageId)}
              outgoing={message.outgoing}
            />
          )}
        </Fragment>)}
        </div>

        {typingText && (
          <div className="pointer-events-none absolute bottom-2 left-3 z-20">
            <p aria-live="polite" className="rounded-full border border-slate-200/80 bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-palette-900 shadow-sm dark:border-[#213352] dark:bg-[#111d33] dark:text-palette-200">
              {typingText}
            </p>
          </div>
        )}

        {(!isNearBottom || pendingNewCount > 0) && messages.length > 0 && (
          <div className="pointer-events-none absolute right-3 bottom-2 z-20 flex justify-end">
            <button
              className="pointer-events-auto min-h-8 rounded-full border border-slate-200 bg-white px-3 text-xs font-extrabold text-palette-900 shadow-lg transition hover:bg-palette-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:bg-[#172642]"
              onClick={() => scrollToBottom('smooth')}
              type="button"
            >
              ↓ {pendingNewCount > 0 ? t('chat.scroll.newMessages', { count: pendingNewCount }) : t('chat.scroll.latest')}
            </button>
          </div>
        )}
      </div>

      <ReportMessageDialog onClose={() => setReportTarget(null)} target={reportTarget} />
      {calendarSourceText !== null && (
        <ChatCreateFromMessageDialog
          key={calendarSourceText}
          messageContent={calendarSourceText}
          onClose={() => setCalendarSourceText(null)}
        />
      )}

      {recipientDeleted ? (
        <p className="border-t border-slate-200 bg-white px-3 py-3 text-center text-xs font-semibold text-slate-500 dark:border-white/10 dark:bg-[#070e1b] dark:text-white/55">{t('chat.directPage.deletedNotice')}</p>
      ) : strangerNotice ?? (
      <form className="relative border-t border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#070e1b]" noValidate onSubmit={(event) => { event.preventDefault(); onSend() }}>
        <ChatComposerGuide key={conversationId} />
        <ChatAttachmentPreview
          attachmentError={attachment.attachmentError}
          onClearAll={attachment.clearAttachments}
          onRemove={attachment.removeAttachment}
          previews={attachment.previews}
          totalBytes={attachment.totalBytes}
        />

        {replyTarget && (
          <div className="mb-2 flex items-center gap-2 rounded-xl border-l-4 border-palette-900 bg-palette-50 px-3 py-2 dark:border-palette-500 dark:bg-[#111d33]">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-extrabold text-palette-900 dark:text-palette-200">
                {t('chat.group.replyingTo', { name: replyTarget.senderName })}
              </p>
              <p className="truncate text-xs text-slate-600 dark:text-white/70">{replyTarget.contentPreview}</p>
            </div>
            <button
              aria-label={t('chat.group.cancelReply')}
              className="grid size-8 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-black/8 hover:text-slate-900 dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white"
              onClick={onCancelReply}
              type="button"
            >
              <ChatActionIcon className="size-4" name="close" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-1.5">
          <ChatAttachmentButton onSelectFiles={attachment.selectFiles} />
          <ChatComposerIntegrationsMenu
            onShareLink={onShareLink}
          />
          <div className={`flex min-h-11 min-w-0 flex-1 items-end rounded-2xl border bg-slate-50 transition dark:bg-white/[0.04] ${error ? 'border-red-500' : 'border-slate-200 focus-within:border-palette-900 dark:border-white/12 dark:focus-within:border-[#7da0ca]/60'}`}>
            <label className="sr-only" htmlFor="direct-chat-message-content">{t('chat.common.messageContentLabel')}</label>
            <textarea
              aria-describedby={error ? 'direct-chat-message-error' : undefined}
              aria-invalid={Boolean(error)}
              className="gcal-scrollbar max-h-28 min-h-[42px] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-3.5 py-2.5 text-sm leading-5 text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-white/45"
              id="direct-chat-message-content"
              onChange={(event) => onDraftChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  onSend()
                }
              }}
              placeholder={t('chat.composer.placeholder')}
              ref={textareaRef}
              rows={1}
              value={draft}
            />
            <div className="pb-[3px] pr-1">
              <ChatEmojiPickerButton
                label={t('chat.composer.emojiLabel')}
                onSelectEmoji={insertEmojiAtCursor}
              />
            </div>
          </div>
          <button
            aria-label={t('chat.common.sendAria')}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-palette-900 text-white shadow-sm transition hover:bg-palette-950 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-palette-900 dark:ring-1 dark:ring-palette-200/25 dark:hover:brightness-125"
            disabled={!canSend}
            type="submit"
          >
            <ChatActionIcon className="size-4.5" name="send" />
          </button>
        </div>
        {error && (
          <p className="mt-1.5 px-1 text-[11px] font-semibold text-red-600 dark:text-red-300" id="direct-chat-message-error">
            {error}
          </p>
        )}
      </form>
      )}
    </div>
  )
}

function ConversationInformation({
  conversation,
  archive,
  pinnedMessages,
  isLoadingArchive,
  isSelfConversation,
  moderation,
  onClearHistory,
  onOpenProfile,
  onJumpToMessage,
  onUnpin,
}: {
  conversation: DirectConversationSummary
  archive: ChatArchiveResponse
  pinnedMessages: ChatPinnedMessageItem[]
  isLoadingArchive: boolean
  isSelfConversation: boolean
  moderation?: { onBlock: () => void; onReport: () => void }
  onClearHistory: () => void
  onOpenProfile: () => void
  onJumpToMessage: (messageId: string) => void
  onUnpin: (messageId: string) => Promise<void>
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-5">
      <div className="text-center">
        <button className="inline-flex flex-col items-center rounded-2xl p-2 transition hover:bg-slate-100/80 dark:hover:bg-white/6" onClick={onOpenProfile} type="button">
          <ChatPresenceAvatar size="large" user={conversation.participant} />
          <h2 className="mt-3 break-words text-lg font-black text-[#052659] dark:text-white">
            {isSelfConversation ? t('chat.common.selfMessages') : conversation.participant.fullName}
          </h2>
          {!conversation.participant.isDeleted && <p className="mt-0.5 text-xs text-slate-500 dark:text-white/55">@{conversation.participant.username}</p>}
        </button>
        {conversation.isStranger && <div className="mt-1 flex justify-center"><ChatStrangerTag /></div>}
        {!isSelfConversation && !conversation.isStranger && !conversation.participant.isDeleted && (
          <ChatPresenceLabel className="mt-0.5 block text-xs font-semibold text-palette-900 dark:text-palette-200" user={conversation.participant} />
        )}
      </div>

      <div className="border-t border-slate-200 pt-4 dark:border-[#192740]">
        <ChatArchivePanel
          archive={archive}
          canManagePins={!conversation.isStranger}
          isLoading={isLoadingArchive}
          onJumpToMessage={onJumpToMessage}
          onUnpin={onUnpin}
          pinnedMessages={pinnedMessages}
        />
        <section className="mt-1 border-t border-slate-200/75 pt-2 dark:border-[#192740]">
          <h3 className="px-1.5 pb-1 text-[11px] font-extrabold tracking-wide text-slate-500 uppercase dark:text-white/55">{t('chat.moderation.heading')}</h3>
          <ChatModerationButton icon="trash" label={t('chat.clearHistory.directAction')} onClick={onClearHistory} />
          {moderation && (
            <>
              <ChatModerationButton icon="flag" label={t('chat.report.action')} onClick={moderation.onReport} />
              <ChatModerationButton icon="block" label={t('chat.blockDialog.confirm')} onClick={moderation.onBlock} />
            </>
          )}
        </section>
      </div>
    </div>
  )
}
