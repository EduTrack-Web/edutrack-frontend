import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatUserCard } from '@/modules/chat/components/ChatUserCard'
import { ChatUserProfileDialog } from '@/modules/chat/components/ChatUserProfileDialog'
import { FriendRequestTime } from '@/modules/chat/components/FriendRequestTime'
import { useChatUnread } from '@/modules/chat/viewmodels/chatUnreadContext'
import { useChatLayout } from '@/modules/chat/viewmodels/useChatLayout'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ChatEmptyState, ChatSectionHeader } from '@/modules/chat/views/ChatPage'

type RequestSection = 'received' | 'sent'

const primaryButtonClass = 'inline-flex min-h-9 items-center justify-center rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-palette-950 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100'
const secondaryButtonClass = 'inline-flex min-h-9 items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:bg-[#172642]'
const revokeButtonClass = 'inline-flex min-h-9 items-center justify-center rounded-xl border border-palette-200/80 bg-palette-50/80 px-3.5 py-1.5 text-xs font-semibold text-palette-900 transition hover:bg-palette-100 disabled:opacity-50 dark:border-[#213352] dark:bg-[#15243d] dark:text-white dark:hover:bg-[#172642]'

export function ChatRequestsPage() {
  const { t } = useTranslation()
  const { vm } = useChatLayout()
  const navigate = useNavigate()
  const [section, setSection] = useState<RequestSection>('received')
  const { unseenRequestCount, markRequestsSeen } = useChatUnread()
  const hasUnseenRequests = unseenRequestCount > 0
  const seenInvitationCountRef = useRef<number | null>(null)
  useEffect(() => {
    if (!hasUnseenRequests && seenInvitationCountRef.current === vm.groupInvitationCount) return
    seenInvitationCountRef.current = vm.groupInvitationCount
    void markRequestsSeen()
  }, [hasUnseenRequests, markRequestsSeen, vm.groupInvitationCount])
  const profileTarget = vm.profileTarget
  const profileConversation = profileTarget
    ? vm.directConversations.find((conversation) => conversation.participant.id === profileTarget.id && !conversation.isStranger)
    : undefined
  const receivedTotalCount = vm.incomingRequestCount + vm.groupInvitationCount
  const hasAnyReceived = vm.groupInvitations.length > 0 || vm.incomingRequests.length > 0

  return (
    <main className="flex h-full min-h-0 flex-col bg-slate-50/70 dark:bg-[#070e1b]">
      <ChatSectionHeader description={t('chat.requestsPage.description')} icon="requests" title={t('chat.requestsPage.title')} />

      <div className="shrink-0 border-b border-slate-200 bg-white px-2 sm:px-4 dark:border-white/10 dark:bg-[#070e1b]">
        <div className="flex gap-2" role="tablist" aria-label={t('chat.requestsPage.tabsAria')}>
          <RequestTab active={section === 'received'} count={receivedTotalCount} label={t('chat.requestsPage.tabReceived')} onClick={() => setSection('received')} />
          <RequestTab active={section === 'sent'} count={vm.outgoingRequestCount} label={t('chat.requestsPage.tabSent')} onClick={() => setSection('sent')} />
        </div>
      </div>

      <section className="auto-hide-scrollbar min-h-0 flex-1 overflow-y-auto p-2 sm:p-4" role="tabpanel">
        {vm.isLoading ? (
          <div className="grid gap-2 2xl:grid-cols-2">{[0, 1, 2, 3].map((item) => <div className="h-[76px] animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" key={item} />)}</div>
        ) : section === 'received' ? (
          hasAnyReceived ? (
            <div className="space-y-5">
              {vm.groupInvitations.length > 0 && (
                <div className="space-y-2">
                  <h2 className="px-1 text-xs font-extrabold tracking-wide text-slate-500 uppercase dark:text-white/55">
                    {t('chat.requestsPage.groupInvitesTitle', { count: vm.groupInvitations.length })}
                  </h2>
                  <div className="grid gap-2 2xl:grid-cols-2">
                    {vm.groupInvitations.map((invitation) => (
                      <article
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-[#0b1526]"
                        key={invitation.id}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200">
                            <ChatActionIcon name="group" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-extrabold text-[#052659] dark:text-white">
                              {invitation.group.name}
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-white/60">
                              {t('chat.requestsPage.invitedByMeta', { name: invitation.invitedBy.fullName, count: invitation.group.memberCount })} · <FriendRequestTime createdAt={invitation.createdAt} />
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            className={primaryButtonClass}
                            disabled={Boolean(vm.busyId)}
                            onClick={() => {
                              void vm.acceptGroupInvitation(invitation).then((joined) => {
                                if (joined) navigate(`/chat/groups/${joined.id}`)
                              })
                            }}
                            type="button"
                          >
                            {t('chat.invitePage.joinGroup')}
                          </button>
                          <button
                            className={secondaryButtonClass}
                            disabled={Boolean(vm.busyId)}
                            onClick={() => void vm.declineGroupInvitation(invitation)}
                            type="button"
                          >
                            {t('chat.groupPanel.reject')}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {vm.incomingRequests.length > 0 && (
                <div className="space-y-2">
                  <h2 className="px-1 text-xs font-extrabold tracking-wide text-slate-500 uppercase dark:text-white/55">
                    {t('chat.requestsPage.friendRequestsTitle', { count: vm.incomingRequests.length })}
                  </h2>
                  <div className="grid gap-2 2xl:grid-cols-2">
                    {vm.incomingRequests.map((request) => (
                      <ChatUserCard
                        actions={
                          <>
                            <button className={primaryButtonClass} disabled={Boolean(vm.busyId)} onClick={() => void vm.acceptRequest(request)} type="button">{t('chat.requestsPage.accept')}</button>
                            <button className={secondaryButtonClass} disabled={Boolean(vm.busyId)} onClick={() => void vm.declineRequest(request)} type="button">{t('chat.groupPanel.reject')}</button>
                          </>
                        }
                        description={<>{t('chat.profile.incomingLong')} · <FriendRequestTime createdAt={request.createdAt} /></>}
                        key={request.id}
                        onViewProfile={() => vm.openProfile(request.user)}
                        user={request.user}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <ChatEmptyState icon="requests" message={t('chat.requestsPage.receivedEmpty')} />
          )
        ) : (
          vm.outgoingRequests.length > 0
            ? <div className="grid gap-2 2xl:grid-cols-2">{vm.outgoingRequests.map((request) => <ChatUserCard actions={<button className={revokeButtonClass} disabled={Boolean(vm.busyId)} onClick={() => void vm.revokeRequest(request)} type="button">{t('chat.requestsPage.revokeInvite')}</button>} description={<>{t('chat.requestsPage.sentMeta')} · <FriendRequestTime createdAt={request.createdAt} /></>} key={request.id} onViewProfile={() => vm.openProfile(request.user)} user={request.user} />)}</div>
            : <ChatEmptyState icon="send" message={t('chat.requestsPage.sentEmpty')} />
        )}
      </section>

      {profileTarget && <ChatUserProfileDialog conversationPath={profileConversation ? `/chat/conversations/${profileConversation.id}` : undefined} isBlocking={Boolean(vm.busyId)} {...vm.blockActions(profileTarget)} onClose={vm.closeProfile} onFriendRequestSent={vm.reload} user={profileTarget} />}
    </main>
  )
}

function RequestTab({ active, count, label, onClick }: { active: boolean; count: number; label: string; onClick: () => void }) {
  return (
    <button aria-selected={active} className={`inline-flex min-h-11 items-center gap-2 border-b-2 px-2 text-sm font-extrabold transition ${active ? 'border-palette-900 text-palette-900 dark:border-palette-200 dark:text-white' : 'border-transparent text-slate-500 hover:text-palette-900 dark:text-white/55 dark:hover:text-white'}`} onClick={onClick} role="tab" type="button">
      {label}
      {count > 0 && <span className={`grid min-w-5 place-items-center rounded-full px-1 text-[11px] leading-5 ${active ? 'bg-palette-100 text-palette-900 dark:bg-[#15243d] dark:text-white' : 'bg-slate-100 text-slate-600 dark:bg-[#111d33] dark:text-white/70'}`}>{count}</span>}
    </button>
  )
}
