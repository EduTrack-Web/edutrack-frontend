import { Link } from 'react-router-dom'

import { BlockUserDialog } from '@/modules/chat/components/BlockUserDialog'
import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatUserProfileDialog } from '@/modules/chat/components/ChatUserProfileDialog'
import type { ChatUserSummary, DirectConversationSummary } from '@/modules/chat/models/chat.types'
import { useChatLayout } from '@/modules/chat/viewmodels/useChatLayout'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatAvatarUrl } from '@/shared/api/httpClient'

const messageButtonClass = 'inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl border border-palette-200/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:bg-[#172642]'

export function ChatPage() {
  const { t } = useTranslation()
  const { vm } = useChatLayout()
  const conversationByParticipantId = new Map(
    vm.directConversations.map((conversation) => [conversation.participant.id, conversation]),
  )
  const profileTarget = vm.profileTarget
  const profileConversation = profileTarget
    ? conversationByParticipantId.get(profileTarget.id)
    : undefined

  const jumpToInitial = (initial: string) => {
    document.getElementById(`contact-section-${initial}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  return (
    <main className="flex h-full min-h-0 flex-col bg-slate-50/70 dark:bg-[#070e1b]">
      <ChatSectionHeader description={t('chat.contactsPage.description', { count: vm.friends.length })} icon="contacts" title={t('chat.contactsPage.title')} />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <section aria-label={t('chat.contactsPage.listAria')} className="auto-hide-scrollbar min-h-0 flex-1 overflow-y-auto p-2 sm:p-4">
          {vm.isLoading ? (
            <div className="w-full space-y-2">{[0, 1, 2, 3, 4].map((item) => <div className="h-16 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" key={item} />)}</div>
          ) : vm.contactSections.length > 0 ? (
            <div className="w-full space-y-3">
              {vm.contactSections.map((section) => (
                <section className="scroll-mt-2" id={`contact-section-${section.initial}`} key={section.initial}>
                  <h2 className="mb-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-palette-100 px-2 text-xs font-black text-palette-900 dark:bg-palette-900/70 dark:text-palette-200">
                    {section.initial}
                  </h2>
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#0b1526]">
                    {section.users.map((friend, index) => (
                      <ContactRow
                        conversation={conversationByParticipantId.get(friend.id)}
                        isLast={index === section.users.length - 1}
                        key={friend.id}
                        onViewProfile={() => vm.openProfile(friend)}
                        user={friend}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <ChatEmptyState icon="friends" message={t('chat.contactsPage.empty')} />
          )}
        </section>

        {!vm.isLoading && vm.contactSections.length > 0 && (
          <nav
            aria-label={t('chat.contactsPage.indexAria')}
            className="auto-hide-scrollbar flex w-7 shrink-0 flex-col items-center justify-center gap-0.5 overflow-y-auto py-2 pr-1 select-none"
          >
            {vm.contactSections.map((section) => (
              <button
                aria-label={t('chat.contactsPage.jumpToAria', { initial: section.initial })}
                className="grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-slate-500 transition hover:bg-palette-100 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-white/60 dark:hover:bg-palette-900/70 dark:hover:text-palette-200"
                key={section.initial}
                onClick={() => jumpToInitial(section.initial)}
                type="button"
              >
                {section.initial}
              </button>
            ))}
          </nav>
        )}
      </div>

      {profileTarget && (
        <ChatUserProfileDialog
          conversationPath={profileConversation ? `/chat/conversations/${profileConversation.id}` : undefined}
          isBlocking={Boolean(vm.busyId)}
          onBlock={() => vm.requestBlock(profileTarget)}
          onClose={vm.closeProfile}
          onFriendRequestSent={vm.reload}
          user={profileTarget}
        />
      )}
      {vm.blockTarget && (
        <BlockUserDialog
          isSaving={vm.busyId === vm.blockTarget.id}
          onCancel={vm.cancelBlock}
          onConfirm={() => void vm.confirmBlock()}
          user={vm.blockTarget}
        />
      )}
    </main>
  )
}

export function ChatSectionHeader({ title, description, icon }: { title: string; description: string; icon: 'contacts' | 'requests' | 'settings' }) {
  const { t } = useTranslation()
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-2 sm:gap-3 sm:px-4 dark:border-white/10 dark:bg-[#070e1b]">
      <Link aria-label={t('chat.contactsPage.backAria')} className="grid size-9 shrink-0 place-items-center rounded-full text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-palette-700 lg:hidden dark:text-white dark:hover:bg-white/10" to="/chat"><ChatActionIcon name="back" /></Link>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon className="size-4.5" name={icon} /></span>
      <div className="min-w-0">
        <h1 className="truncate text-base font-black text-[#052659] dark:text-white">{title}</h1>
        <p className="truncate text-[11px] text-slate-500 dark:text-white/55">{description}</p>
      </div>
    </header>
  )
}

function ContactRow({ user, conversation, isLast, onViewProfile }: { user: ChatUserSummary; conversation?: DirectConversationSummary; isLast: boolean; onViewProfile: () => void }) {
  const { t } = useTranslation()
  const avatarUrl = formatAvatarUrl(user.avatarUrl)

  return (
    <article className={`flex min-w-0 items-center gap-2 px-3 py-2 ${isLast ? '' : 'border-b border-slate-200/80 dark:border-[#192740]'}`}>
      <button aria-label={t('chat.userCard.viewProfileAria', { name: user.fullName })} className="flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700" onClick={onViewProfile} type="button">
        {avatarUrl
          ? <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={avatarUrl} />
          : <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-palette-100 text-sm font-black text-palette-900 dark:bg-palette-900/70 dark:text-white">{user.fullName.trim().charAt(0).toUpperCase()}</span>}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-extrabold text-[#052659] dark:text-white">{user.fullName}</span>
          <span className="block truncate text-xs text-slate-500 dark:text-white/55">@{user.username}</span>
        </span>
      </button>
      {conversation && <Link className={messageButtonClass} to={`/chat/conversations/${conversation.id}`}>{t('chat.common.messageAction')}</Link>}
    </article>
  )
}

export function ChatEmptyState({ icon, message }: { icon: 'friends' | 'requests' | 'send' | 'block' | 'settings'; message: string }) {
  return (
    <div className="flex flex-col items-center py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon name={icon} /></span>
      <p className="mt-3 max-w-md text-sm text-slate-600 dark:text-white/65">{message}</p>
    </div>
  )
}
