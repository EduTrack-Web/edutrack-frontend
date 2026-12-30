import { Fragment, useEffect, useRef, useState } from 'react'
import { ChatConnectionBanner } from '@/modules/chat/views/ChatConnectionBanner'
import { createPortal } from 'react-dom'

import { formatAvatarUrl } from '@/shared/api/httpClient'
import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatComposerGuide } from '@/modules/chat/components/ChatComposerGuide'
import { ChatAttachmentButton, ChatAttachmentPreview } from '@/modules/chat/components/ChatAttachmentBar'
import { ChatComposerIntegrationsMenu } from '@/modules/chat/components/ChatComposerIntegrationsMenu'
import { ChatCreateFromMessageDialog } from '@/modules/chat/components/ChatCreateFromMessageDialog'
import { ChatEmojiPickerButton } from '@/modules/chat/components/ChatEmojiPickerButton'
import { ChatGroupManagementPanel } from '@/modules/chat/components/ChatGroupManagementPanel'
import { ChatMessageBubble } from '@/modules/chat/components/ChatMessageBubble'
import { ChatMessageExtraActions } from '@/modules/chat/components/ChatMessageQuickActions'
import { ChatDeliveryStatus } from '@/modules/chat/components/ChatDeliveryStatus'
import { ChatPinnedBanner } from '@/modules/chat/components/ChatPinnedBanner'
import { ChatUserProfileDialog } from '@/modules/chat/components/ChatUserProfileDialog'
import { ReportMessageDialog } from '@/modules/chat/components/ReportMessageDialog'
import { formatTypingText } from '@/modules/chat/models/chatTyping'
import type {
  ChatGroupMemberItem,
  ChatMessage,
  ChatMessageReactionEmoji,
  ChatUserSummary,
  CreateChatMessagePollInput,
} from '@/modules/chat/models/chat.types'
import {
  endsMessageRun,
  formatMessageDate,
  startsMessageDate,
  startsMessageRun,
} from '@/modules/chat/models/chatMessageDisplay'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { chatMessageKey, type WithOutgoing } from '@/modules/chat/models/chatOutbox'
import type { StoredReplyPreview } from '@/modules/chat/services/chatDraftStorage'
import type { ChatAttachmentDraftState } from '@/modules/chat/viewmodels/useChatAttachmentDraft'
import { useLanguage } from '@/modules/i18n/viewmodels/useLanguage'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ChatImageViewerProvider } from '@/modules/chat/viewmodels/ChatImageViewerProvider'
import { useChatGroupViewModel } from '@/modules/chat/viewmodels/useChatGroupViewModel'
import { useChatLayout } from '@/modules/chat/viewmodels/useChatLayout'
import { useSharedEventConflictHints } from '@/modules/chat/viewmodels/useSharedEventConflictHints'
import { useChatPasteFiles } from '@/modules/chat/viewmodels/useChatPasteFiles'
import { useSmartMessageScroll } from '@/modules/chat/viewmodels/useSmartMessageScroll'

const ROLE_KEYS = { owner: 'chat.role.owner', manager: 'chat.role.manager', member: 'chat.role.member' } as const

export function ChatGroupPage() {
  const { t } = useTranslation()
  const vm = useChatGroupViewModel()
  const { blockActions, requestClear } = useChatLayout().vm
  const [isInformationOpen, setIsInformationOpen] = useState(false)
  const [isReportingGroup, setIsReportingGroup] = useState(false)
  const [profileUser, setProfileUser] = useState<ChatUserSummary | null>(null)

  useEffect(() => {
    if (!isInformationOpen) return undefined
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsInformationOpen(false)
    }
    const desktopQuery = window.matchMedia('(min-width: 1280px)')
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

  if (vm.isLoading) return <div className="content-card mx-auto h-full max-w-[96rem] animate-pulse" aria-label={t('chat.groupPage.loadingAria')} />
  if (vm.loadError || !vm.group) return (
    <section className="content-card mx-auto max-w-xl p-6 text-center">
      <h1 className="text-xl font-black text-[#052659] dark:text-white">{t('chat.groupPage.openErrorTitle')}</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{vm.loadError}</p>
      <div className="mt-5 flex justify-center gap-3"><button className="secondary-button" onClick={vm.goBack} type="button">{t('chat.common.backToList')}</button><button className="primary-button" onClick={() => void vm.retry()} type="button">{t('chat.common.retry')}</button></div>
    </section>
  )

  const group = vm.group
  const groupAvatarUrl = formatAvatarUrl(group.avatarUrl)

  const renderRightSidebarBody = () => (
    <ChatGroupManagementPanel
      archive={vm.archive}
      currentUserId={vm.currentUserId}
      friends={vm.friends}
      group={group}
      invite={vm.invite}
      isCreatingInvite={vm.isCreatingInvite}
      isLoadingArchive={vm.isLoadingArchive}
      isMutatingGroup={vm.isMutatingGroup}
      onAddMembers={vm.addMembers}
      onApproveJoinRequest={vm.approveJoinRequest}
      onCancelInvitation={vm.cancelInvitation}
      onClearHistory={() => {
        setIsInformationOpen(false)
        requestClear({ conversationType: 'group', conversationId: group.id, name: group.name })
      }}
      onCopyInvite={vm.copyInvite}
      onCreateInvite={vm.createInviteLink}
      onJumpToMessage={(messageId) => void vm.jumpToMessage(messageId)}
      onLeaveGroup={vm.leaveGroup}
      onOpenUserProfile={(targetUser) => {
        setIsInformationOpen(false)
        setProfileUser(targetUser)
      }}
      onRejectJoinRequest={vm.rejectJoinRequest}
      onReportGroup={() => setIsReportingGroup(true)}
      onRemoveMember={vm.removeMember}
      onUnpin={vm.unpinMessageById}
      onUpdateGroup={vm.updateGroup}
      onUpdateMemberRole={vm.updateMemberRole}
      onUploadAvatar={vm.uploadGroupAvatar}
      isUploadingAvatar={vm.isUploadingAvatar}
      pinnedMessages={vm.pinnedMessages}
    />
  )

  return (
    <ChatImageViewerProvider images={vm.archive.images}>
    <div className="grid h-full min-h-0 min-w-0 xl:grid-cols-[minmax(20rem,1fr)_18rem] 2xl:grid-cols-[minmax(28rem,1fr)_20rem]">
      <section className="flex h-full min-h-0 min-w-0 flex-col bg-slate-50/60 dark:bg-[#070e1b]" aria-label={t('chat.groupPage.chatAria', { name: group.name })}>
        <header className="relative flex h-14 shrink-0 items-center gap-2.5 border-b border-slate-200 bg-white px-3 sm:px-4 dark:border-white/10 dark:bg-[#070e1b]">
          <button aria-label={t('chat.groupPage.backAria')} className="grid size-9 shrink-0 place-items-center rounded-full text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 lg:hidden dark:text-white dark:hover:bg-white/10" onClick={vm.goBack} type="button"><ChatActionIcon name="back" /></button>
          {groupAvatarUrl
            ? <img alt={group.name} className="size-9 shrink-0 rounded-full object-cover" src={groupAvatarUrl} />
            : <span className="grid size-9 shrink-0 place-items-center rounded-full bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon className="size-4.5" name="group" /></span>}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-black text-[#052659] sm:text-base dark:text-white">{group.name}</h1>
            <p className="truncate text-[11px] text-slate-500 dark:text-white/55">{t('chat.groupPanel.membersSummary', { count: group.memberCount, role: t(ROLE_KEYS[group.role]) })}</p>
          </div>
          <button aria-expanded={isInformationOpen} aria-label={t('chat.groupPage.openInfoAria')} className="grid size-9 shrink-0 place-items-center rounded-full text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 xl:hidden dark:text-palette-200 dark:hover:bg-white/10" onClick={() => setIsInformationOpen(true)} type="button"><ChatActionIcon name="info" /></button>
        </header>
        <ChatConnectionBanner isSocketDown={vm.realtimeStatus === 'disconnected'} />

        <ChatPinnedBanner
          canManagePins={group.canManagePins}
          onJumpToMessage={(messageId) => void vm.jumpToMessage(messageId)}
          onUnpin={vm.unpinMessageById}
          pinnedMessages={vm.pinnedMessages}
        />

        <ChatMessagesPanel
          key={group.id}
          conversationId={group.id}
          canManagePins={group.canManagePins}
          canSend={vm.canSend}
          currentUserId={vm.currentUserId}
          draft={vm.messageDraft}
          error={vm.messageError}
          hasOlderMessages={vm.hasOlderMessages}
          highlightedMessageId={vm.highlightedMessageId}
          attachment={vm.attachment}
          isLoadingOlder={vm.isLoadingOlderMessages}
          isCreatingPoll={vm.isSendingMessage}
          mentionSuggestions={vm.mentionSuggestions}
          messages={vm.messages}
          onCancelReply={vm.cancelReply}
          onDismissMentions={vm.dismissMentions}
          onDraftChange={vm.setMessageDraft}
          onEditMessage={vm.editMessage}
          onGoToLatest={vm.goToLatestMessages}
          onJumpToMessage={vm.jumpToMessage}
          onLoadOlder={vm.loadOlderMessages}
          onMentionCursorChange={vm.updateMentionCursor}
          onRecallMessage={vm.recallMessage}
          onDeleteForMe={vm.deleteMessageForMe}
          onReply={vm.startReply}
          onSelectMention={vm.selectMention}
          onDiscardMessage={vm.discardMessage}
          onRetryMessage={vm.retryMessage}
          onSend={vm.sendMessage}
          onShareLink={vm.sendQuickMessage}
          onCreatePoll={vm.createPoll}
          onVotePoll={vm.votePoll}
          onClosePoll={vm.closePoll}
          onTogglePin={vm.togglePinMessage}
          onToggleReaction={vm.toggleReaction}
          pinningMessageIds={vm.pinningMessageIds}
          reactingMessageIds={vm.reactingMessageIds}
          replyTarget={vm.replyTarget}
          typingUsers={vm.typingUsers}
        />
      </section>

      <aside className="hidden min-h-0 border-l border-slate-200 bg-white xl:flex xl:flex-col dark:border-white/10 dark:bg-[#070e1b]" aria-label={t('chat.groupPage.infoTitle')}>
        <InformationPanelHeader />
        <div className="auto-hide-scrollbar min-h-0 flex-1 overflow-y-auto p-3.5 pb-10">{renderRightSidebarBody()}</div>
      </aside>

      {isInformationOpen && createPortal(
        <div className="fixed inset-0 z-[90] bg-black/45 backdrop-blur-[2px] xl:hidden" onMouseDown={() => setIsInformationOpen(false)} role="presentation">
          <aside aria-label={t('chat.groupPage.infoTitle')} aria-modal="true" className="absolute top-2 right-2 bottom-2 flex w-[min(22rem,calc(100vw-1rem))] min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-[#213352] dark:bg-[#0b1424]" onMouseDown={(event) => event.stopPropagation()} role="dialog">
            <InformationPanelHeader onClose={() => setIsInformationOpen(false)} />
            <div className="auto-hide-scrollbar min-h-0 flex-1 overflow-y-auto p-3.5 pb-10">{renderRightSidebarBody()}</div>
          </aside>
        </div>,
        document.body,
      )}

      {profileUser && (
        <ChatUserProfileDialog
          {...blockActions(profileUser)}
          onClose={() => setProfileUser(null)}
          onFriendRequestSent={vm.retry}
          user={profileUser}
        />
      )}
      {vm.cropDialog}
      <ReportMessageDialog
        onClose={() => setIsReportingGroup(false)}
        target={isReportingGroup ? { targetType: 'group', targetId: group.id, name: group.name } : null}
      />
    </div>
    </ChatImageViewerProvider>
  )
}

function InformationPanelHeader({ onClose }: { onClose?: () => void }) {
  const { t } = useTranslation()
  return (
    <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 dark:border-white/10">
      <h2 className="text-sm font-black text-[#052659] dark:text-white">{t('chat.groupPage.infoTitle')}</h2>
      {onClose && <button aria-label={t('chat.groupPage.closeInfoAria')} className="grid size-11 place-items-center rounded-full text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-white dark:hover:bg-white/10" onClick={onClose} type="button"><ChatActionIcon name="close" /></button>}
    </header>
  )
}

interface ChatMessagesPanelProps {
  conversationId: string
  messages: WithOutgoing<ChatMessage>[]
  currentUserId: string
  draft: string
  error: string | null
  canSend: boolean
  canManagePins: boolean
  replyTarget: StoredReplyPreview | null
  mentionSuggestions: ChatGroupMemberItem[]
  reactingMessageIds: ReadonlySet<string>
  pinningMessageIds: ReadonlySet<string>
  typingUsers: Array<{ userId: string; fullName: string }>
  hasOlderMessages: boolean
  highlightedMessageId: string
  isLoadingOlder: boolean
  isCreatingPoll: boolean
  onDraftChange: (value: string, cursorPosition?: number) => void
  onMentionCursorChange: (cursorPosition: number) => void
  onSelectMention: (member: ChatUserSummary) => number | null
  onDismissMentions: () => void
  onReply: (message: ChatMessage) => void
  onCancelReply: () => void
  onTogglePin: (message: ChatMessage) => Promise<void>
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
  onCreatePoll: (poll: CreateChatMessagePollInput) => Promise<void>
  onVotePoll: (messageId: string, optionIds: string[]) => Promise<void>
  onClosePoll: (messageId: string) => Promise<void>
}

function ChatMessagesPanel({
  conversationId,
  messages,
  currentUserId,
  draft,
  error,
  canSend,
  canManagePins,
  replyTarget,
  mentionSuggestions,
  reactingMessageIds,
  pinningMessageIds,
  typingUsers,
  hasOlderMessages,
  highlightedMessageId,
  isLoadingOlder,
  isCreatingPoll,
  onDraftChange,
  onMentionCursorChange,
  onSelectMention,
  onDismissMentions,
  onReply,
  onCancelReply,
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
  attachment,
  onShareLink,
  onCreatePoll,
  onVotePoll,
  onClosePoll,
}: ChatMessagesPanelProps) {
  const { language } = useLanguage()
  const { t } = useTranslation()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  useChatPasteFiles(textareaRef, attachment.selectFiles)
  const sharedEventConflictHints = useSharedEventConflictHints(messages)
  const lastMessage = messages.at(-1)
  const { listRef, isNearBottom, pendingNewCount, handleScroll, scrollToBottom } = useSmartMessageScroll(
    lastMessage && chatMessageKey(lastMessage),
    lastMessage?.sender.id,
    currentUserId,
    highlightedMessageId,
    messages.length,
    conversationId,
  )
  const [activeMentionIndex, setActiveMentionIndex] = useState(0)
  const [openReactionMessageId, setOpenReactionMessageId] = useState<string | null>(null)
  const [calendarSourceText, setCalendarSourceText] = useState<string | null>(null)
  const [reportTarget, setReportTarget] = useState<{
    targetType: 'group_message'
    messageId: string
    senderName: string
    contentPreview: string
  } | null>(null)

  const clampedMentionIndex = mentionSuggestions.length > 0
    ? Math.min(activeMentionIndex, mentionSuggestions.length - 1)
    : 0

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

  const handleChooseMention = (member: ChatUserSummary) => {
    const nextCursor = onSelectMention(member)
    setActiveMentionIndex(0)
    window.requestAnimationFrame(() => {
      const textarea = textareaRef.current
      if (!textarea) return
      textarea.focus()
      if (nextCursor !== null) {
        textarea.setSelectionRange(nextCursor, nextCursor)
      }
    })
  }

  const insertEmojiAtCursor = (emoji: string) => {
    const textarea = textareaRef.current
    const start = textarea?.selectionStart ?? draft.length
    const end = textarea?.selectionEnd ?? draft.length
    const nextValue = `${draft.slice(0, start)}${emoji}${draft.slice(end)}`
    const nextCursor = start + emoji.length
    onDraftChange(nextValue, nextCursor)
    window.requestAnimationFrame(() => {
      const el = textareaRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(nextCursor, nextCursor)
    })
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
          {hasOlderMessages && (
            <div className="flex justify-center">
              <button className="min-h-11 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-[#052659] shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white" disabled={isLoadingOlder} onClick={() => void onLoadOlder()} type="button">
                {isLoadingOlder ? t('chat.common.loading') : t('chat.groupPage.loadOlder')}
              </button>
            </div>
          )}
          {highlightedMessageId && <div className="flex justify-center"><button className="min-h-11 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-[#052659] shadow-sm dark:border-[#213352] dark:bg-[#111d33] dark:text-white" onClick={() => void onGoToLatest()} type="button">{t('chat.groupPage.goLatest')}</button></div>}
          {messages.length === 0 ? (
            <div className="grid h-full min-h-64 place-items-center text-center">
              <div>
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon name="message" /></span>
                <p className="mt-3 text-sm font-bold text-[#052659] dark:text-white">{t('chat.common.startTitle')}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-white/55">{t('chat.groupPage.startDesc')}</p>
              </div>
            </div>
          ) : messages.map((message, index) => <Fragment key={chatMessageKey(message)}>
            {startsMessageDate(messages, index) && <div className="flex justify-center py-2"><time className="rounded-full bg-slate-500/18 px-3 py-1 text-[11px] font-bold text-slate-600 dark:border dark:border-palette-200/12 dark:bg-[#0f1d35]/90 dark:text-palette-100/85" dateTime={message.createdAt}>{formatMessageDate(message.createdAt, language)}</time></div>}
            <ChatMessageBubble
              canManagePins={canManagePins}
              currentUserId={currentUserId}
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
              onClosePoll={onClosePoll}
              onEdit={onEditMessage}
              onJumpToReply={(replyId) => void onJumpToMessage(replyId)}
              onRecall={onRecallMessage}
              onDeleteForMe={onDeleteForMe}
              onVotePoll={onVotePoll}
              onReply={(target) => {
                onReply(target)
                window.requestAnimationFrame(() => textareaRef.current?.focus())
              }}
              onReport={(msg) =>
                setReportTarget({
                  targetType: 'group_message',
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
              showSenderName={startsMessageRun(messages, index)}
              showTime={endsMessageRun(messages, index)}
            />
            {(message.outgoing?.status === 'failed'
              || (index === messages.length - 1 && message.sender.id === currentUserId && !message.isRecalled && !message.isDeletedByAdmin)) && (
              <ChatDeliveryStatus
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

      <form className="relative border-t border-slate-200 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#070e1b]" noValidate onSubmit={(event) => { event.preventDefault(); onSend() }}>
        <ChatComposerGuide key={conversationId} />
        <ChatAttachmentPreview
          attachmentError={attachment.attachmentError}
          onClearAll={attachment.clearAttachments}
          onRemove={attachment.removeAttachment}
          previews={attachment.previews}
          totalBytes={attachment.totalBytes}
        />

        {mentionSuggestions.length > 0 && (
          <div
            aria-label={t('chat.group.mentionLabel')}
            className="absolute right-3 bottom-[calc(100%+8px)] left-3 z-30 max-h-60 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl sm:right-auto sm:w-80 dark:border-[#213352] dark:bg-[#111d33]"
            role="listbox"
          >
            {mentionSuggestions.map((member, index) => {
              const avatarUrl = formatAvatarUrl(member.user.avatarUrl)
              const active = index === clampedMentionIndex
              return (
                <button
                  aria-selected={active}
                  className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left transition ${active
                    ? 'bg-palette-100/80 text-palette-900 dark:bg-palette-900/70 dark:text-white'
                    : 'text-[#052659] hover:bg-slate-100 dark:text-white/90 dark:hover:bg-white/8'
                    }`}
                  key={member.user.id}
                  onMouseDown={(event) => {
                    event.preventDefault()
                    handleChooseMention(member.user)
                  }}
                  role="option"
                  type="button"
                >
                  {avatarUrl ? (
                    <img alt="" className="size-8 shrink-0 rounded-full object-cover" src={avatarUrl} />
                  ) : (
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-palette-100 text-xs font-black text-palette-900 dark:bg-palette-900/70 dark:text-white">
                      {member.user.fullName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-extrabold">{member.user.fullName}</span>
                    <span className="block truncate text-[11px] text-slate-500 dark:text-white/55">@{member.user.username}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-palette-100 px-2 py-0.5 text-[10px] font-bold text-palette-900 dark:bg-[#0b1424] dark:text-palette-200">
                    {t(ROLE_KEYS[member.role])}
                  </span>
                </button>
              )
            })}
          </div>
        )}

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
              className="grid size-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-black/8 hover:text-slate-900 dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white"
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
            disabled={isCreatingPoll}
            onCreatePoll={onCreatePoll}
            onShareLink={onShareLink}
          />
          <div className={`flex min-h-11 min-w-0 flex-1 items-end rounded-2xl border bg-slate-50 transition dark:bg-white/[0.04] ${error ? 'border-red-500' : 'border-slate-200 focus-within:border-palette-900 dark:border-white/12 dark:focus-within:border-[#7da0ca]/60'}`}>
            <label className="sr-only" htmlFor="chat-message-content">{t('chat.common.messageContentLabel')}</label>
            <textarea
              aria-describedby={error ? 'chat-message-error' : undefined}
              aria-invalid={Boolean(error)}
              className="gcal-scrollbar max-h-28 min-h-[42px] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-3.5 py-2.5 text-sm leading-5 text-slate-900 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-white/45"
              id="chat-message-content"
              onChange={(event) => {
                onDraftChange(event.target.value, event.target.selectionStart ?? event.target.value.length)
                setActiveMentionIndex(0)
              }}
              onClick={(event) => {
                const target = event.currentTarget
                onMentionCursorChange(target.selectionStart ?? target.value.length)
              }}
              onKeyDown={(event) => {
                if (mentionSuggestions.length > 0) {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault()
                    setActiveMentionIndex((current) => (current + 1) % mentionSuggestions.length)
                    return
                  }
                  if (event.key === 'ArrowUp') {
                    event.preventDefault()
                    setActiveMentionIndex((current) => (current - 1 + mentionSuggestions.length) % mentionSuggestions.length)
                    return
                  }
                  if ((event.key === 'Enter' || event.key === 'Tab') && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    const picked = mentionSuggestions[clampedMentionIndex]
                    if (picked) handleChooseMention(picked.user)
                    return
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault()
                    onDismissMentions()
                    return
                  }
                }

                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  onSend()
                }
              }}
              onKeyUp={(event) => {
                if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                  onMentionCursorChange(event.currentTarget.selectionStart ?? event.currentTarget.value.length)
                }
              }}
              placeholder={t('chat.group.mentionPlaceholder')}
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
          <p className="mt-1.5 px-1 text-[11px] font-semibold text-red-600 dark:text-red-300" id="chat-message-error">
            {error}
          </p>
        )}
      </form>
    </div>
  )
}
