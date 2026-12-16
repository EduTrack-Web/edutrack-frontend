import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'

import { AddFriendDialog } from '@/modules/chat/components/AddFriendDialog'
import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatGroupCard } from '@/modules/chat/components/ChatGroupCard'
import { ChatPresenceAvatar } from '@/modules/chat/components/ChatPresence'
import { ChatUserProfileDialog } from '@/modules/chat/components/ChatUserProfileDialog'
import type {
  ChatGroupSummary,
  ChatMessageSearchResult,
  ChatUserSummary,
  DirectConversationSummary,
  FriendSearchResult,
} from '@/modules/chat/models/chat.types'
import {
  useChatSidebarSearchViewModel,
  type ChatSearchTab,
} from '@/modules/chat/viewmodels/useChatSidebarSearchViewModel'
import { formatAvatarUrl } from '@/shared/api/httpClient'
import { formatConversationListTime } from '@/modules/chat/models/conversationListTime'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface ChatGroupSidebarProps {
  currentUserId?: string
  groups: ChatGroupSummary[]
  directConversations: DirectConversationSummary[]
  currentGroupId?: string
  currentDirectConversationId?: string
  isLoading?: boolean
  onCreateGroup?: () => void
  onOpenSelfChat?: () => void | Promise<void>
  onFriendRequestSent?: () => void | Promise<void>
  incomingRequestCount?: number
  outgoingRequestCount?: number
  groupInvitationCount?: number
}

const searchTabs: Array<{ value: ChatSearchTab; labelKey: 'chat.sidebar.tabAll' | 'chat.sidebar.tabContacts' | 'chat.sidebar.tabMessages' }> = [
  { value: 'all', labelKey: 'chat.sidebar.tabAll' },
  { value: 'contacts', labelKey: 'chat.sidebar.tabContacts' },
  { value: 'messages', labelKey: 'chat.sidebar.tabMessages' },
]

type ConversationFilter = 'all' | 'friends' | 'groups'

const conversationFilters: Array<{ value: ConversationFilter; labelKey: 'chat.sidebar.filterAll' | 'chat.sidebar.filterFriends' | 'chat.sidebar.filterGroups' }> = [
  { value: 'all', labelKey: 'chat.sidebar.filterAll' },
  { value: 'friends', labelKey: 'chat.sidebar.filterFriends' },
  { value: 'groups', labelKey: 'chat.sidebar.filterGroups' },
]

export function ChatGroupSidebar({
  currentUserId = '',
  groups,
  directConversations,
  currentGroupId,
  currentDirectConversationId,
  isLoading = false,
  onCreateGroup,
  onOpenSelfChat,
  onFriendRequestSent,
  incomingRequestCount = 0,
  outgoingRequestCount = 0,
  groupInvitationCount = 0,
}: ChatGroupSidebarProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const sidebarRef = useRef<HTMLElement>(null)
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const moreMenuRef = useRef<HTMLDivElement>(null)
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false)
  const [isAddFriendOpen, setIsAddFriendOpen] = useState(false)
  const [profileUser, setProfileUser] = useState<ChatUserSummary | null>(null)
  const [moreMenuPosition, setMoreMenuPosition] = useState({ left: 8, top: 8, width: 240 })
  const [conversationFilter, setConversationFilter] = useState<ConversationFilter>('all')
  const search = useChatSidebarSearchViewModel({
    groups,
    directConversations,
    onFriendRequestSent,
  })
  const invitationCount = incomingRequestCount + outgoingRequestCount + groupInvitationCount
  const activeSection = location.pathname.startsWith('/chat/contacts')
    ? 'contacts'
    : location.pathname.startsWith('/chat/requests')
      ? 'requests'
      : location.pathname.startsWith('/chat/settings')
        ? 'settings'
        : 'conversations'

  useEffect(() => {
    if (!isMoreMenuOpen) return undefined
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!moreButtonRef.current?.contains(target) && !moreMenuRef.current?.contains(target)) setIsMoreMenuOpen(false)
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

  const toggleMoreMenu = () => {
    if (isMoreMenuOpen) {
      setIsMoreMenuOpen(false)
      return
    }

    const buttonRect = moreButtonRef.current?.getBoundingClientRect()
    const sidebarRect = sidebarRef.current?.getBoundingClientRect()
    if (buttonRect && sidebarRect) {
      const margin = 8
      const gap = 8
      const estimatedHeight = 148
      const width = Math.min(240, window.innerWidth - margin * 2)
      const left = Math.min(
        Math.max(margin, sidebarRect.right - width - margin),
        window.innerWidth - width - margin,
      )
      const preferredTop = buttonRect.bottom + gap
      const top = preferredTop + estimatedHeight <= window.innerHeight - margin
        ? preferredTop
        : Math.max(margin, buttonRect.top - estimatedHeight - gap)
      setMoreMenuPosition({ left, top, width })
    }
    setIsMoreMenuOpen(true)
  }

  return (
    <aside className="flex h-full min-h-0 flex-col border-b border-slate-200 bg-white lg:border-r lg:border-b-0 dark:border-white/10 dark:bg-[#070e1b]" aria-label={t('chat.sidebar.ariaLabel')} ref={sidebarRef}>
      <div className="flex h-14 shrink-0 items-center justify-between gap-2 px-3.5">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-black text-[#052659] dark:text-white">{t('chat.sidebar.title')}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <div>
            <button aria-expanded={isMoreMenuOpen} aria-haspopup="menu" aria-label={t('chat.sidebar.moreAria')} className="grid size-9 place-items-center rounded-xl text-slate-700 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:text-white/85 dark:hover:bg-white/10" onClick={toggleMoreMenu} ref={moreButtonRef} title={t('chat.sidebar.moreTitle')} type="button"><ChatActionIcon name="more" /></button>
            {isMoreMenuOpen && createPortal(
              <div className="fixed z-[90] rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-[#213352] dark:bg-[#111d33]" ref={moreMenuRef} role="menu" style={moreMenuPosition}>
                <Link className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold text-palette-900 transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10" onClick={() => setIsMoreMenuOpen(false)} role="menuitem" to="/chat/settings#activity"><ChatActionIcon className="size-4" name="activity" />{t('chat.settings.activityTitle')}</Link>
                <Link className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold text-palette-900 transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10" onClick={() => setIsMoreMenuOpen(false)} role="menuitem" to="/chat/settings#blocked"><ChatActionIcon className="size-4" name="block" />{t('chat.sidebar.blockedList')}</Link>
                <Link className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold text-palette-900 transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10" onClick={() => setIsMoreMenuOpen(false)} role="menuitem" to="/chat/settings"><ChatActionIcon className="size-4" name="settings" />{t('chat.sidebar.chatSettings')}</Link>
              </div>,
              document.body,
            )}
          </div>
          <button aria-label={t('chat.sidebar.addFriendAria')} className="grid size-9 place-items-center rounded-xl text-slate-700 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:text-white/85 dark:hover:bg-white/10 dark:hover:text-white" onClick={() => setIsAddFriendOpen(true)} title={t('chat.sidebar.addFriendTitle')} type="button"><ChatActionIcon className="size-5" name="userPlus" /></button>
          {onCreateGroup && <button aria-label={t('chat.sidebar.createGroupAria')} className="grid size-9 place-items-center rounded-xl text-slate-700 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:text-white/85 dark:hover:bg-white/10 dark:hover:text-white" onClick={onCreateGroup} title={t('chat.sidebar.createGroupTitle')} type="button"><ChatActionIcon className="size-5" name="groupPlus" /></button>}
        </div>
      </div>

      <nav aria-label={t('chat.sidebar.navAria')} className="mx-3 mb-1.5 grid grid-cols-[1.2fr_1fr_1fr] gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 dark:border-white/10 dark:bg-white/[0.03]">
        <SidebarNavLink active={activeSection === 'conversations'} icon="message" label={t('chat.sidebar.navConversations')} to="/chat" />
        <SidebarNavLink active={activeSection === 'contacts'} icon="contacts" label={t('chat.sidebar.navContacts')} to="/chat/contacts" />
        <SidebarNavLink active={activeSection === 'requests'} badge={invitationCount} icon="requests" label={t('chat.sidebar.navRequests')} to="/chat/requests" />
      </nav>

      <div className="px-3 pb-1.5">
        <label className="relative block">
          <span className="sr-only">{t('chat.sidebar.searchLabel')}</span>
          <ChatActionIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500 dark:text-white/45" name="search" />
          <input
            aria-describedby={search.queryError ? 'chat-search-error' : undefined}
            aria-invalid={Boolean(search.queryError)}
            className={`min-h-9 w-full rounded-xl border bg-slate-50 py-1.5 pr-9 pl-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-3 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-white/45 ${search.queryError ? 'border-red-500 focus:ring-red-200/40' : 'border-slate-200 focus:border-palette-900 focus:ring-palette-200/60 dark:border-white/12 dark:focus:border-[#7da0ca]/60 dark:focus:ring-[#7da0ca]/20'}`}
            maxLength={254}
            onChange={(event) => search.setQuery(event.target.value)}
            placeholder={t('chat.common.search')}
            value={search.query}
          />
          {search.query && <button aria-label={t('chat.sidebar.clearSearchAria')} className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-full text-lg font-bold text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white" onClick={search.clearQuery} type="button">×</button>}
        </label>
        {search.queryError && <p className="mt-1.5 px-1 text-xs font-normal leading-5 text-red-600 dark:text-red-300" id="chat-search-error">{search.queryError}</p>}
      </div>

      {search.isSearchMode && !search.queryError && (
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 dark:border-[#192740]" role="tablist">
          {searchTabs.map((tab) => <button aria-selected={search.activeTab === tab.value} className={`min-h-10 shrink-0 border-b-2 px-2 text-xs font-extrabold transition ${search.activeTab === tab.value ? 'border-palette-900 text-palette-900 dark:border-palette-200 dark:text-white' : 'border-transparent text-slate-500 hover:text-palette-900 dark:text-white/55 dark:hover:text-white'}`} key={tab.value} onClick={() => search.setActiveTab(tab.value)} role="tab" type="button">{t(tab.labelKey)}</button>)}
        </div>
      )}

      {!search.isSearchMode && (
        <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-3 dark:border-[#192740]" role="tablist" aria-label={t('chat.sidebar.filterTabsAria')}>
          {conversationFilters.map((filter) => <button aria-selected={conversationFilter === filter.value} className={`min-h-9 shrink-0 border-b-2 px-2 text-xs font-extrabold transition ${conversationFilter === filter.value ? 'border-palette-900 text-palette-900 dark:border-palette-200 dark:text-white' : 'border-transparent text-slate-500 hover:text-palette-900 dark:text-white/55 dark:hover:text-white'}`} key={filter.value} onClick={() => setConversationFilter(filter.value)} role="tab" type="button">{t(filter.labelKey)}</button>)}
        </div>
      )}

      <div className="auto-hide-scrollbar min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
        {search.isSearchMode
          ? <SearchResults
            activeTab={search.activeTab}
            accountResults={search.accountResults}
            busyUserId={search.busyUserId}
            currentDirectConversationId={currentDirectConversationId}
            currentGroupId={currentGroupId}
            currentUserId={currentUserId}
            directConversations={search.matchedDirectConversations}
            availableDirectConversations={directConversations}
            groups={search.matchedGroups}
            hasResults={search.hasResults}
            isSearching={search.isSearching}
            messageResults={search.messageResults}
            noResultMessage={search.noResultMessage}
            onOpenProfile={setProfileUser}
            onOpenSelfChat={onOpenSelfChat}
            onSendFriendRequest={search.sendFriendRequest}
            queryError={search.queryError}
          />
          : <ConversationList
            currentDirectConversationId={currentDirectConversationId}
            currentGroupId={currentGroupId}
            currentUserId={currentUserId}
            directConversations={directConversations}
            filter={conversationFilter}
            groups={groups}
            isLoading={isLoading}
          />}
      </div>

      {isAddFriendOpen && (
        <AddFriendDialog
          directConversations={directConversations}
          onClose={() => setIsAddFriendOpen(false)}
          onFriendRequestSent={onFriendRequestSent}
          onOpenSelfChat={async () => { await onOpenSelfChat?.() }}
          onOpenUserProfile={(user) => {
            setIsAddFriendOpen(false)
            setProfileUser(user)
          }}
        />
      )}

      {profileUser && (
        <ChatUserProfileDialog
          conversationPath={(() => {
            const matched = directConversations.find((item) => item.participant.id === profileUser.id)
            return matched ? `/chat/conversations/${matched.id}` : undefined
          })()}
          onClose={() => setProfileUser(null)}
          onFriendRequestSent={onFriendRequestSent}
          user={profileUser}
        />
      )}
    </aside>
  )
}

function SidebarNavLink({ active, badge = 0, icon, label, to }: { active: boolean; badge?: number; icon: 'message' | 'contacts' | 'requests'; label: string; to: string }) {
  return (
    <Link
      aria-current={active ? 'page' : undefined}
      className={`relative inline-flex min-h-9 min-w-0 items-center justify-center gap-1 rounded-lg px-1.5 text-[11px] font-extrabold transition ${active ? 'bg-palette-900 text-white shadow-sm dark:border dark:border-[#7da0ca]/28 dark:bg-[#7da0ca]/18 dark:text-white' : 'text-slate-700 hover:bg-white dark:text-white/75 dark:hover:bg-white/8'}`}
      to={to}
    >
      <ChatActionIcon className="size-3.5 shrink-0" name={icon} />
      <span className="whitespace-nowrap">{label}</span>
      {badge > 0 && <span className={`grid min-w-4 place-items-center rounded-full px-1 text-[10px] leading-4 ${active ? 'bg-white/25 text-white' : 'bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200'}`}>{badge > 99 ? '99+' : badge}</span>}
    </Link>
  )
}

interface ConversationListProps {
  currentUserId: string
  groups: ChatGroupSummary[]
  directConversations: DirectConversationSummary[]
  currentGroupId?: string
  currentDirectConversationId?: string
  isLoading: boolean
  filter: ConversationFilter
}

function ConversationList({ currentUserId, groups, directConversations, currentGroupId, currentDirectConversationId, isLoading, filter }: ConversationListProps) {
  const { t } = useTranslation()
  if (isLoading) return <>{[0, 1, 2, 3].map((item) => <div className="mx-1 h-16 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" key={item} />)}</>
  if (directConversations.length === 0 && groups.length === 0) return <EmptySearchState message={t('chat.sidebar.emptyAll')} />
  const items = [
    ...(filter === 'groups' ? [] : directConversations.map((conversation) => ({ kind: 'friend' as const, item: conversation, updatedAt: conversation.updatedAt }))),
    ...(filter === 'friends' ? [] : groups.map((group) => ({ kind: 'group' as const, item: group, updatedAt: group.updatedAt }))),
  ].sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))

  if (items.length === 0) {
    return <EmptySearchState message={filter === 'friends' ? t('chat.sidebar.emptyFriends') : t('chat.sidebar.emptyGroups')} />
  }

  return <div className="space-y-0.5 pt-1">
    {items.map((entry) => entry.kind === 'friend'
      ? <DirectConversationCard active={entry.item.id === currentDirectConversationId} conversation={entry.item} isSelf={entry.item.participant.id === currentUserId} key={`friend-${entry.item.id}`} />
      : <ChatGroupCard active={entry.item.id === currentGroupId} group={entry.item} key={`group-${entry.item.id}`} />)}
  </div>
}

interface SearchResultsProps {
  currentUserId: string
  activeTab: ChatSearchTab
  directConversations: DirectConversationSummary[]
  availableDirectConversations: DirectConversationSummary[]
  groups: ChatGroupSummary[]
  accountResults: FriendSearchResult[]
  messageResults: ChatMessageSearchResult[]
  currentGroupId?: string
  currentDirectConversationId?: string
  isSearching: boolean
  hasResults: boolean
  queryError: string | null
  noResultMessage: string
  busyUserId: string | null
  onOpenProfile: (user: ChatUserSummary) => void
  onOpenSelfChat?: () => void | Promise<void>
  onSendFriendRequest: (user: FriendSearchResult) => Promise<void>
}

function SearchResults(props: SearchResultsProps) {
  const { t } = useTranslation()
  if (props.queryError) return null
  if (props.isSearching && !props.hasResults) return <div className="space-y-2 pt-2">{[0, 1, 2].map((item) => <div className="h-16 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" key={item} />)}</div>
  if (!props.hasResults) return <EmptySearchState message={props.noResultMessage} />
  const showContacts = props.activeTab === 'all' || props.activeTab === 'contacts'
  const showMessages = props.activeTab === 'all' || props.activeTab === 'messages'

  return <>
    {showContacts && props.directConversations.length > 0 && <ResultSection title={t('chat.sidebar.sectionContacts')}>
      {props.directConversations.map((conversation) => <DirectConversationCard active={conversation.id === props.currentDirectConversationId} conversation={conversation} isSelf={conversation.participant.id === props.currentUserId} key={conversation.id} />)}
    </ResultSection>}
    {props.activeTab === 'all' && props.groups.length > 0 && <ResultSection title={t('chat.sidebar.sectionGroups')}>
      {props.groups.map((group) => <ChatGroupCard active={group.id === props.currentGroupId} group={group} key={group.id} />)}
    </ResultSection>}
    {showContacts && props.accountResults.length > 0 && <ResultSection title={t('chat.sidebar.sectionAccounts')}>
      {props.accountResults.map((user) => <AccountSearchCard busy={props.busyUserId === user.id} conversationId={props.availableDirectConversations.find((conversation) => conversation.participant.id === user.id)?.id} key={user.id} onOpenProfile={props.onOpenProfile} onOpenSelfChat={props.onOpenSelfChat} onSendFriendRequest={props.onSendFriendRequest} user={user} />)}
    </ResultSection>}
    {showMessages && props.messageResults.length > 0 && <ResultSection title={t('chat.sidebar.sectionMessages')}>
      {props.messageResults.map((message) => <MessageSearchCard key={`${message.conversationType}-${message.messageId}`} message={message} />)}
    </ResultSection>}
  </>
}

function ResultSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-1 pt-2"><h2 className="px-3 py-1 text-[11px] font-extrabold tracking-wide text-slate-500 uppercase dark:text-slate-400">{title}</h2>{children}</section>
}

const formatSearchDisplayName = (fullName: string): string => {
  const trimmed = fullName.trim()
  return trimmed.length > 30 ? `${trimmed.slice(0, 30).trimEnd()}...` : trimmed
}

function AccountSearchCard({
  user,
  busy,
  conversationId,
  onOpenProfile,
  onOpenSelfChat,
  onSendFriendRequest,
}: {
  user: FriendSearchResult
  busy: boolean
  conversationId?: string
  onOpenProfile: (user: ChatUserSummary) => void
  onOpenSelfChat?: () => void | Promise<void>
  onSendFriendRequest: (user: FriendSearchResult) => Promise<void>
}) {
  const { t } = useTranslation()
  const avatarUrl = formatAvatarUrl(user.avatarUrl)
  const relationLabel = user.relation === 'incoming'
    ? t('chat.common.incomingRequest')
    : user.relation === 'outgoing'
      ? t('chat.common.inviteSent')
      : user.relation === 'friend' ? t('chat.common.friend') : null
  return (
    <article className="flex min-h-14 items-center gap-2 rounded-2xl px-2.5 py-2 transition hover:bg-slate-100/80 dark:hover:bg-white/6">
      <button
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700"
        onClick={() => onOpenProfile(user)}
        type="button"
      >
        {avatarUrl
          ? <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={avatarUrl} />
          : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-palette-100 text-xs font-black text-palette-900 dark:bg-palette-900/70 dark:text-white">{user.fullName.charAt(0).toUpperCase()}</span>}
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm leading-snug font-extrabold text-[#052659] dark:text-white">{formatSearchDisplayName(user.fullName)}</span>
          <span className="block truncate text-xs text-slate-500 dark:text-white/55">@{user.username}</span>
        </span>
      </button>
      {user.relation === 'self'
        ? <button className="shrink-0 rounded-lg border border-palette-200 bg-palette-50 px-2.5 py-1 text-[11px] font-bold text-palette-900 transition hover:bg-palette-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:border-[#213352] dark:bg-palette-900/70 dark:text-white dark:hover:bg-palette-900" onClick={() => void onOpenSelfChat?.()} type="button">{t('chat.common.selfMessages')}</button>
        : user.relation === 'friend' && conversationId
          ? <Link className="inline-flex shrink-0 items-center rounded-lg border border-palette-200 bg-palette-50 px-2.5 py-1 text-[11px] font-bold text-palette-900 transition hover:bg-palette-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:border-[#213352] dark:bg-palette-900/70 dark:text-white dark:hover:bg-palette-900" to={`/chat/conversations/${conversationId}`}>{t('chat.common.messageAction')}</Link>
          : user.relation === 'none'
            ? <button className="shrink-0 rounded-lg bg-palette-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-900 dark:ring-1 dark:ring-palette-500/45 dark:hover:brightness-125" disabled={busy} onClick={() => void onSendFriendRequest(user)} type="button">{t('chat.common.addFriend')}</button>
            : relationLabel && <span className="max-w-22 shrink-0 text-right text-[10px] font-semibold leading-4 text-slate-500 dark:text-white/55">{relationLabel}</span>}
    </article>
  )
}

function MessageSearchCard({ message }: { message: ChatMessageSearchResult }) {
  const path = message.conversationType === 'direct'
    ? `/chat/conversations/${message.conversationId}`
    : `/chat/groups/${message.conversationId}`
  return <Link className="block rounded-2xl px-3 py-2.5 transition hover:bg-slate-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:hover:bg-white/6" to={`${path}?message=${encodeURIComponent(message.messageId)}`}>
    <span className="flex items-center gap-2"><ChatActionIcon className="size-4 shrink-0 text-palette-900 dark:text-palette-200" name="message" /><span className="truncate text-xs font-extrabold text-[#052659] dark:text-white">{message.conversationName}</span></span>
    <span className="mt-1 line-clamp-2 block text-xs leading-5 text-slate-600 dark:text-white/65"><strong>{message.sender.fullName}:</strong> {message.content}</span>
  </Link>
}

function EmptySearchState({ message }: { message: string }) {
  const [title, detail] = message.includes('. ')
    ? message.split(/\. (.+)/).filter(Boolean)
    : [message, '']
  return <div className="flex min-h-64 flex-col items-center justify-center px-5 py-8 text-center">
    <span className="grid size-20 place-items-center text-palette-900 dark:text-palette-200"><ChatActionIcon className="size-16" name="search" /></span>
    <p className="mt-7 text-sm font-normal leading-5 text-[#052659] dark:text-white">{title}</p>
    {detail && <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-white/55">{detail}</p>}
  </div>
}

function DirectConversationCard({ conversation, active, isSelf = false }: { conversation: DirectConversationSummary; active: boolean; isSelf?: boolean }) {
  const { language, t } = useTranslation()
  const lastMessage = conversation.lastMessage
  const preview = lastMessage
    ? `${lastMessage.isOwn ? (language === 'VI' ? 'Bạn: ' : 'You: ') : ''}${lastMessage.content}`
    : (isSelf ? t('chat.common.selfStorageSubtitle') : (language === 'VI' ? 'Chưa có tin nhắn' : 'No messages yet'))
  const hasUnread = !isSelf && !active && conversation.unreadCount > 0
  const displayName = isSelf ? t('chat.common.selfMessages') : conversation.participant.fullName

  return (
    <Link
      aria-current={active ? 'page' : undefined}
      className={`flex min-w-0 items-center gap-2.5 rounded-xl px-2.5 py-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 ${active ? 'bg-palette-100/75 ring-1 ring-palette-500/40 dark:bg-white/[0.08] dark:ring-[#7da0ca]/28' : 'hover:bg-slate-100/80 dark:hover:bg-white/6'}`}
      to={`/chat/conversations/${conversation.id}`}
    >
      <ChatPresenceAvatar size="compact" user={conversation.participant} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-sm ${hasUnread ? 'font-extrabold text-[#052659] dark:text-white' : 'font-semibold text-slate-700 dark:text-white/70'}`}>{displayName}</span>
          {lastMessage && <time className={`shrink-0 text-[10px] ${hasUnread ? 'font-extrabold text-[#052659] dark:text-white' : 'font-normal text-slate-400 dark:text-white/45'}`} dateTime={lastMessage.createdAt}>{formatConversationListTime(lastMessage.createdAt, language)}</time>}
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1.5">
          <span className={`min-w-0 flex-1 truncate text-xs ${hasUnread ? 'font-bold text-[#052659] dark:text-white' : 'font-normal text-slate-500 dark:text-white/45'}`} title={preview}>{preview}</span>
          {hasUnread && (
            <span aria-label={t('chat.groupCard.unreadMessagesAria', { count: conversation.unreadCount })} className="grid min-w-5 shrink-0 place-items-center rounded-full bg-palette-900 px-1.5 text-[10px] font-black leading-5 text-white dark:bg-palette-900 dark:ring-1 dark:ring-palette-500/45">
              {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
            </span>
          )}
        </span>
      </span>
    </Link>
  )
}
