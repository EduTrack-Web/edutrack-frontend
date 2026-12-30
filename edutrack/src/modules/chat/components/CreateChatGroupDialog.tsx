import { useRef } from 'react'
import { Check, LoaderCircle, X } from 'lucide-react'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import type { ChatGroupDetail, ChatUserSummary, FriendSearchResult } from '@/modules/chat/models/chat.types'
import { CHAT_GROUP_NAME_MAX_LENGTH } from '@/modules/chat/models/chatGroupValidation'
import { useCreateChatGroupViewModel } from '@/modules/chat/viewmodels/useCreateChatGroupViewModel'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatAvatarUrl } from '@/shared/api/httpClient'

interface CreateChatGroupDialogProps {
  friends: ChatUserSummary[]
  onClose: () => void
  onCreated?: (group: ChatGroupDetail) => void
}

export function CreateChatGroupDialog({ friends, onClose, onCreated }: CreateChatGroupDialogProps) {
  const { t } = useTranslation()
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const vm = useCreateChatGroupViewModel(friends, (group) => {
    onCreated?.(group)
    onClose()
  })
  const selectedIds = new Set(vm.selectedUsers.map((user) => user.id))
  const fieldClass = (field: string) => `min-h-10 w-full rounded-xl border bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none transition dark:bg-[#111d33] dark:text-white ${vm.fieldErrors[field] ? 'border-rose-500 focus:ring-2 focus:ring-rose-500/20' : 'border-slate-200 focus:border-palette-700 focus:ring-2 focus:ring-palette-200/40 dark:border-[#213352] dark:focus:border-palette-200'}`

  return (
    <div className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-slate-900/50 p-2 backdrop-blur-2xs sm:p-4" onMouseDown={() => { if (!vm.isSubmitting) onClose() }} role="presentation">
      <section aria-labelledby="create-chat-group-title" aria-modal="true" className="my-auto flex h-[min(42rem,calc(100dvh-1.5rem))] max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl min-h-0 flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-0 shadow-2xl dark:border-[#213352] dark:bg-[#0b1424]" onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <div className="flex shrink-0 items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-[#192740]">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-palette-100 text-palette-900 dark:bg-[#15243d] dark:text-palette-200"><ChatActionIcon className="size-4.5" name="group" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base leading-tight font-bold text-palette-950 sm:text-lg dark:text-white" id="create-chat-group-title">{t('chat.createGroup.title')}</h2>
          </div>
          <button aria-label={t('chat.common.close')} className="grid size-9 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white" disabled={vm.isSubmitting} onClick={onClose} type="button"><X aria-hidden="true" className="size-4.5" /></button>
        </div>

        <form className="flex min-h-0 flex-1 flex-col overflow-hidden" id="create-chat-group-form" noValidate onSubmit={(event) => void vm.submit(event)}>
          <div className="shrink-0 px-4 pt-3 sm:px-5">
            <div className="flex items-start gap-3">
              <div className="pt-5">
                <input
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    if (file) void vm.selectAvatar(file)
                  }}
                  ref={avatarInputRef}
                  type="file"
                />
                <button
                  aria-label={t('chat.createGroup.selectAvatarAria')}
                  className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-slate-600 transition hover:border-palette-700 hover:bg-palette-50 dark:hover:bg-white/15 hover:text-palette-900 dark:hover:text-white dark:border-[#213352] dark:bg-[#111d33] dark:text-white/75 dark:hover:border-palette-500"
                  disabled={vm.isSubmitting}
                  onClick={() => avatarInputRef.current?.click()}
                  title={t('chat.createGroup.selectAvatarAria')}
                  type="button"
                >
                  {vm.avatarPreviewUrl ? (
                    <img alt={t('chat.createGroup.avatarPreviewAlt')} className="size-full rounded-full object-cover" src={vm.avatarPreviewUrl} />
                  ) : (
                    <ChatActionIcon className="size-5" name="camera" />
                  )}
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <label className="text-xs font-extrabold text-[#052659] sm:text-sm dark:text-white" htmlFor="chat-group-name">{t('chat.createGroup.nameLabel')}</label>
                <input aria-describedby={vm.fieldErrors.name ? 'chat-group-name-error' : undefined} aria-invalid={Boolean(vm.fieldErrors.name)} className={`${fieldClass('name')} mt-1`} id="chat-group-name" maxLength={CHAT_GROUP_NAME_MAX_LENGTH} onChange={(event) => vm.setName(event.target.value)} placeholder={t('chat.createGroup.namePlaceholder')} value={vm.name} />
                {vm.fieldErrors.name && <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-300" id="chat-group-name-error">{vm.fieldErrors.name}</p>}
              </div>
            </div>

            <div className="mt-2.5">
              <label className="text-xs font-extrabold text-[#052659] sm:text-sm dark:text-white" htmlFor="chat-group-member-search">{t('chat.createGroup.addMembersLabel')}</label>
              <div className="mt-1">
                <div className="relative">
                  <ChatActionIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500 dark:text-slate-300" name="search" />
                  <input aria-describedby={vm.fieldErrors.participantQuery ? 'chat-group-search-error' : undefined} aria-invalid={Boolean(vm.fieldErrors.participantQuery)} className={`${fieldClass('participantQuery')} pr-10 pl-9`} id="chat-group-member-search" onChange={(event) => vm.setParticipantQuery(event.target.value)} placeholder={t('chat.createGroup.searchPlaceholder')} value={vm.participantQuery} />
                  {vm.isSearching && <LoaderCircle aria-label={t('chat.common.searching')} className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-palette-900 dark:text-palette-200" />}
                  {vm.searchResults.length > 0 && <div className="gcal-scrollbar absolute top-[calc(100%+4px)] right-0 left-0 z-20 max-h-56 space-y-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-[#213352] dark:bg-[#111d33]">
                    {vm.searchResults.map((user) => <MemberOption isSelected={selectedIds.has(user.id)} key={user.id} onToggle={() => vm.toggleUser(user)} subtitle={t(user.relation === 'friend' ? 'chat.common.friend' : 'chat.common.willReceiveInvite')} user={user} />)}
                  </div>}
                </div>
                {vm.fieldErrors.participantQuery && <p className="mt-1 text-xs font-normal text-red-600 dark:text-red-300" id="chat-group-search-error">{vm.fieldErrors.participantQuery}</p>}
              </div>
            </div>
          </div>

          <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden px-4 pb-3 sm:px-5">
            <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-2.5 md:grid-cols-[minmax(0,1fr)_minmax(14rem,0.65fr)] md:grid-rows-[minmax(0,1fr)] md:gap-3">
              <div className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-slate-50/70 p-2 dark:border-[#213352] dark:bg-[#070d18]">
                <div className="flex shrink-0 items-center justify-between gap-2 px-2 py-1">
                  <h3 className="text-xs font-extrabold tracking-wide text-[#052659] uppercase dark:text-white">{t('chat.createGroup.friendsHeader')}</h3>
                </div>
                <div className="gcal-scrollbar mt-1 min-h-0 flex-1 space-y-0.5 overflow-y-auto">
                  {vm.visibleFriends.map((friend) => <MemberOption isSelected={selectedIds.has(friend.id)} key={friend.id} onToggle={() => vm.toggleUser(friend)} subtitle={t('chat.common.friend')} user={friend} />)}
                  {vm.visibleFriends.length === 0 && <p className="px-2 py-5 text-center text-xs leading-5 text-slate-500 dark:text-white/55">{t(friends.length === 0 ? 'chat.createGroup.noFriends' : 'chat.createGroup.noMatchingFriends')}</p>}
                </div>
              </div>

              <div className="flex max-h-36 min-h-0 flex-col rounded-2xl border border-slate-200 bg-palette-50/60 p-2 md:max-h-none dark:border-[#213352] dark:bg-[#070d18]">
                <div className="flex shrink-0 items-center justify-between gap-2 px-2 py-1">
                  <h3 className="text-xs font-extrabold tracking-wide text-[#052659] uppercase dark:text-white">{t('chat.createGroup.selectedHeader')}</h3>
                  <span className="flex items-center gap-1.5">
                    <span className="rounded-full bg-palette-100 px-2 py-0.5 text-xs font-black text-palette-900 dark:bg-palette-900/70 dark:text-white">{vm.selectedUsers.length}</span>
                    {vm.selectedUsers.length > 0 && <button className="rounded-lg px-2 py-1 text-[11px] font-bold text-palette-900 transition hover:bg-palette-100 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-palette-200 dark:hover:bg-white/10" onClick={vm.clearSelectedUsers} type="button">{t('chat.createGroup.clearAll')}</button>}
                  </span>
                </div>
                <div className="mt-1 md:hidden">
                  {vm.selectedUsers.length === 0
                    ? <p className="px-2 py-3 text-center text-xs leading-5 text-slate-500 dark:text-slate-300">{t('chat.createGroup.emptyShort')}</p>
                    : <div className="gcal-scrollbar flex max-h-24 flex-wrap gap-1.5 overflow-y-auto px-1 py-1">
                        {vm.selectedUsers.map((user) => <SelectedMemberAvatar key={user.id} onRemove={() => vm.removeUser(user.id)} removeAriaLabel={t('chat.createGroup.removeMemberAria', { name: user.fullName })} user={user} />)}
                      </div>
                  }
                </div>
                <div className="gcal-scrollbar mt-1 hidden min-h-0 flex-1 space-y-0.5 overflow-y-auto md:block">
                  {vm.selectedUsers.map((user) => <SelectedMember key={user.id} onRemove={() => vm.removeUser(user.id)} removeAriaLabel={t('chat.createGroup.removeMemberAria', { name: user.fullName })} user={user} />)}
                  {vm.selectedUsers.length === 0 && <p className="px-2 py-5 text-center text-xs leading-5 text-slate-500 dark:text-slate-300">{t('chat.createGroup.emptyMembers')}</p>}
                </div>
              </div>
            </div>
            {vm.fieldErrors.participantIds && <p className="mt-1.5 shrink-0 text-xs font-semibold text-red-600 dark:text-red-300" data-form-error>{vm.fieldErrors.participantIds}</p>}
          </div>
        </form>

        <div className="flex shrink-0 flex-row items-center justify-end gap-2.5 border-t border-slate-200 bg-white px-5 py-3.5 dark:border-[#192740] dark:bg-[#0b1424]">
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10" disabled={vm.isSubmitting} onClick={onClose} type="button">{t('chat.common.cancel')}</button>
          <button className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100" disabled={vm.isSubmitting} form="create-chat-group-form" type="submit"><ChatActionIcon className="size-4" name="plus" />{vm.isSubmitting ? t(vm.avatarPreviewUrl ? 'account.form.uploadingAvatar' : 'chat.createGroup.creating') : t('chat.createGroup.submit')}</button>
        </div>
      </section>
      {vm.cropDialog}
    </div>
  )
}

function MemberOption({ user, subtitle, isSelected, onToggle }: { user: ChatUserSummary | FriendSearchResult; subtitle: string; isSelected: boolean; onToggle: () => void }) {
  const avatarUrl = formatAvatarUrl(user.avatarUrl)
  return (
    <button aria-pressed={isSelected} className={`flex min-h-11 w-full min-w-0 items-center gap-2 rounded-xl px-2 py-1 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 ${isSelected ? 'bg-palette-50 dark:bg-[#15243d]' : 'hover:bg-slate-100 dark:hover:bg-white/8'}`} onClick={onToggle} type="button">
      <span className={`grid size-4 shrink-0 place-items-center rounded-full border ${isSelected ? 'border-palette-900 bg-palette-900 text-white dark:border-palette-200 dark:bg-palette-200 dark:text-palette-950' : 'border-slate-300 bg-white dark:border-[#213352] dark:bg-[#111d33]'}`}>{isSelected && <Check aria-hidden="true" className="size-3" strokeWidth={3} />}</span>
      {avatarUrl ? <img alt="" className="size-9 shrink-0 rounded-full object-cover" src={avatarUrl} /> : <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-palette-100 text-xs font-black text-palette-900 dark:bg-palette-900/70 dark:text-white">{user.fullName.charAt(0).toUpperCase()}</span>}
      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold text-[#052659] dark:text-white">{user.fullName}</span><span className="block truncate text-xs text-slate-500 dark:text-white/55">@{user.username} · {subtitle}</span></span>
    </button>
  )
}

function SelectedMember({ user, onRemove, removeAriaLabel }: { user: ChatUserSummary; onRemove: () => void; removeAriaLabel: string }) {
  const avatarUrl = formatAvatarUrl(user.avatarUrl)
  return <div className="flex min-h-11 min-w-0 items-center gap-2 rounded-xl bg-slate-100 pl-2 dark:bg-[#111d33]">
    {avatarUrl ? <img alt="" className="size-8 shrink-0 rounded-full object-cover" src={avatarUrl} /> : <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-palette-100 text-xs font-black text-palette-900 dark:bg-palette-900/70 dark:text-white">{user.fullName.charAt(0).toUpperCase()}</span>}
    <span className="min-w-0 flex-1 truncate text-xs font-bold text-[#052659] dark:text-white">{user.fullName}</span>
    <button aria-label={removeAriaLabel} className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-palette-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white" onClick={onRemove} type="button"><X aria-hidden="true" className="size-4" /></button>
  </div>
}

function SelectedMemberAvatar({ user, onRemove, removeAriaLabel }: { user: ChatUserSummary; onRemove: () => void; removeAriaLabel: string }) {
  const avatarUrl = formatAvatarUrl(user.avatarUrl)
  return (
    <div className="relative">
      {avatarUrl
        ? <img alt={user.fullName} className="size-10 rounded-full object-cover ring-2 ring-white dark:ring-[#0b1424]" src={avatarUrl} title={user.fullName} />
        : <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-palette-100 text-xs font-black text-palette-900 ring-2 ring-white dark:bg-palette-900/70 dark:text-white dark:ring-[#0b1424]" title={user.fullName}>{user.fullName.charAt(0).toUpperCase()}</span>
      }
      <button
        aria-label={removeAriaLabel}
        className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-palette-900 text-white transition hover:bg-palette-950 focus-visible:outline-2 focus-visible:outline-palette-700 dark:ring-1 dark:ring-palette-500/45 dark:hover:brightness-125"
        onClick={onRemove}
        type="button"
      >
        <X aria-hidden="true" className="size-2.5" />
      </button>
    </div>
  )
}
