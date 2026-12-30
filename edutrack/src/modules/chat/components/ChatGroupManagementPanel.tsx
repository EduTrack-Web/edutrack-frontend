import { UploadingOverlay } from '@/shared/components/UploadingOverlay'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { computeAnchoredMenuStyle, type AnchoredMenuStyle } from '@/shared/utils/floatingPopover'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatModerationButton } from '@/modules/chat/components/ChatModerationButton'
import { ChatArchivePanel } from '@/modules/chat/components/ChatArchivePanel'
import type {
  ChatArchiveResponse,
  ChatGroupDetail,
  ChatGroupHistoryVisibility,
  ChatGroupMemberItem,
  ChatGroupMemberPermissions,
  ChatGroupRole,
  ChatGroupUpdateInput,
  ChatPinnedMessageItem,
  ChatUserSummary,
  FriendSearchResult,
} from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatAvatarUrl } from '@/shared/api/httpClient'
import { ThemeSelect } from '@/shared/components/ThemeSelect'

const ROLE_KEYS = { owner: 'chat.role.owner', manager: 'chat.role.manager', member: 'chat.role.member' } as const

const MEMBER_PERMISSIONS: ReadonlyArray<{
  key: keyof ChatGroupMemberPermissions
  labelKey: 'chat.groupPanel.permissionEditName' | 'chat.groupPanel.permissionEditAvatar' | 'chat.groupPanel.permissionShareLink'
}> = [
  { key: 'editName', labelKey: 'chat.groupPanel.permissionEditName' },
  { key: 'editAvatar', labelKey: 'chat.groupPanel.permissionEditAvatar' },
  { key: 'shareLink', labelKey: 'chat.groupPanel.permissionShareLink' },
]

interface ChatGroupManagementPanelProps {
  group: ChatGroupDetail
  currentUserId: string
  friends: ChatUserSummary[]
  invite: { url: string; expiresAt: string } | null
  archive: ChatArchiveResponse
  pinnedMessages: ChatPinnedMessageItem[]
  isLoadingArchive: boolean
  isCreatingInvite: boolean
  isMutatingGroup: boolean
  onCreateInvite: () => Promise<void>
  onCopyInvite: () => Promise<void>
  onUpdateGroup: (input: ChatGroupUpdateInput) => Promise<void>
  onUploadAvatar?: (file: File) => Promise<void>
  isUploadingAvatar?: boolean
  onOpenUserProfile?: (user: ChatUserSummary) => void
  onCancelInvitation?: (invitationId: string) => Promise<void>
  onApproveJoinRequest?: (requestId: string) => Promise<void>
  onRejectJoinRequest?: (requestId: string) => Promise<void>
  onAddMembers: (participantIds: string[]) => Promise<void>
  onUpdateMemberRole: (memberId: string, role: ChatGroupRole) => Promise<void>
  onRemoveMember: (memberId: string) => Promise<void>
  onLeaveGroup: () => Promise<void>
  onReportGroup: () => void
  onClearHistory: () => void
  onJumpToMessage: (messageId: string) => void
  onUnpin: (messageId: string) => Promise<void>
}

export function ChatGroupManagementPanel({
  group,
  currentUserId,
  friends,
  invite,
  archive,
  pinnedMessages,
  isLoadingArchive,
  isCreatingInvite,
  isMutatingGroup,
  onCreateInvite,
  onCopyInvite,
  onUpdateGroup,
  onUploadAvatar,
  isUploadingAvatar = false,
  onOpenUserProfile,
  onCancelInvitation,
  onApproveJoinRequest,
  onRejectJoinRequest,
  onAddMembers,
  onUpdateMemberRole,
  onRemoveMember,
  onLeaveGroup,
  onReportGroup,
  onClearHistory,
  onJumpToMessage,
  onUnpin,
}: ChatGroupManagementPanelProps) {
  const { t } = useTranslation()
  const [isEditingGroup, setIsEditingGroup] = useState(false)
  const [nameDraft, setNameDraft] = useState(group.name)
  const [descDraft, setDescDraft] = useState(group.description)
  const [isMembersOpen, setIsMembersOpen] = useState(true)
  const [isOptionsOpen, setIsOptionsOpen] = useState(false)
  const [questionsDraft, setQuestionsDraft] = useState<string[]>(group.joinQuestions ?? [])
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false)
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [memberSearchQuery, setMemberSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<FriendSearchResult[]>([])
  const [isConfirmingLeave, setIsConfirmingLeave] = useState(false)
  const avatarInputRef = useRef<HTMLInputElement>(null)
  const searchSeqRef = useRef(0)
  const groupAvatarUrl = formatAvatarUrl(group.avatarUrl)

  const existingMemberIds = useMemo(
    () => new Set(group.members.map((member) => member.user.id)),
    [group.members],
  )
  const pendingInviteeIds = useMemo(
    () => new Set(group.invitations.map((item) => item.user.id)),
    [group.invitations],
  )
  const addableFriends = friends.filter(
    (friend) => !existingMemberIds.has(friend.id) && !pendingInviteeIds.has(friend.id),
  )

  useEffect(() => {
    const trimmed = memberSearchQuery.trim()
    if (!isAddMemberOpen || !trimmed) {
      searchSeqRef.current += 1
      return undefined
    }
    const seq = ++searchSeqRef.current
    const timer = window.setTimeout(() => {
      void chatApi.searchUsers(trimmed)
        .then((res) => {
          if (seq !== searchSeqRef.current) return
          setSearchResults(
            res.data.users.filter(
              (candidate) => candidate.id !== currentUserId
                && !existingMemberIds.has(candidate.id)
                && !pendingInviteeIds.has(candidate.id),
            ),
          )
        })
        .catch(() => {
          if (seq === searchSeqRef.current) setSearchResults([])
        })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [currentUserId, isAddMemberOpen, memberSearchQuery, existingMemberIds, pendingInviteeIds])

  const visibleCandidates: Array<{ user: ChatUserSummary; subtitle: string }> = memberSearchQuery.trim()
    ? searchResults.map((item) => ({
      user: item,
      subtitle: item.relation === 'friend' ? t('chat.common.friend') : t('chat.common.willReceiveInvite'),
    }))
    : addableFriends.map((friend) => ({ user: friend, subtitle: t('chat.common.friend') }))

  const submitGroupUpdate = async () => {
    if (!nameDraft.trim() || isMutatingGroup) return
    await onUpdateGroup({
      name: nameDraft.trim(),
      ...(group.canManageSettings ? { description: descDraft.trim() } : {}),
    })
    setIsEditingGroup(false)
  }

  const submitAddMembers = async () => {
    if (selectedUserIds.length === 0 || isMutatingGroup) return
    await onAddMembers(selectedUserIds)
    setSelectedUserIds([])
    setMemberSearchQuery('')
    setSearchResults([])
    setIsAddMemberOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="pt-1 text-center">
        <div className="relative mx-auto size-16">
          {groupAvatarUrl ? (
            <img alt={group.name} className="size-16 rounded-full object-cover" src={groupAvatarUrl} />
          ) : (
            <span className="grid size-16 place-items-center rounded-full bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200">
              <ChatActionIcon className="size-7" name="group" />
            </span>
          )}
          {isUploadingAvatar && <UploadingOverlay label={t('account.form.uploadingAvatar')} />}
          {group.canEditAvatar && onUploadAvatar && (
            <>
              <input
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (file) void onUploadAvatar(file)
                }}
                ref={avatarInputRef}
                type="file"
              />
              <button
                aria-label={t('chat.groupPanel.changeAvatarAria')}
                className="absolute -right-0.5 -bottom-0.5 grid size-6 place-items-center rounded-full border border-white bg-slate-100 text-palette-900 shadow-sm transition hover:bg-palette-50 hover:text-palette-900 dark:hover:text-white disabled:opacity-50 dark:border-[#0b1424] dark:bg-[#111d33] dark:text-white dark:hover:bg-[#172642]"
                disabled={isMutatingGroup}
                onClick={() => avatarInputRef.current?.click()}
                title={t('chat.groupPanel.changeAvatarAria')}
                type="button"
              >
                <ChatActionIcon className="size-3.5" name="camera" />
              </button>
            </>
          )}
        </div>

        {!isEditingGroup ? (
          <>
            <h2 className="mt-2.5 break-words text-base font-extrabold text-[#052659] dark:text-white">{group.name}</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-white/55">
              {t('chat.groupPanel.membersSummary', { count: group.memberCount, role: t(ROLE_KEYS[group.role]) })}
            </p>
            {group.description && (
              <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-5 text-slate-600 dark:text-slate-300">
                {group.description}
              </p>
            )}

            {(group.canManageMembers || group.canEditName || group.canShareLink) && (
              <div className="mt-3.5 flex items-start justify-center gap-5">
                {group.canManageMembers && (
                  <QuickCircleAction
                    icon="userPlus"
                    label={t('chat.groupPanel.addBtn')}
                    onClick={() => {
                      setIsMembersOpen(true)
                      setIsAddMemberOpen((open) => !open)
                    }}
                  />
                )}
                {group.canEditName && (
                  <QuickCircleAction
                    icon="pencil"
                    label={t('chat.groupPanel.renameBtn')}
                    onClick={() => {
                      setNameDraft(group.name)
                      setDescDraft(group.description)
                      setIsEditingGroup(true)
                    }}
                  />
                )}
                {group.canShareLink && group.inviteLinksEnabled && (
                  <QuickCircleAction
                    disabled={isCreatingInvite}
                    icon={invite ? 'copy' : 'link'}
                    label={invite ? t('chat.groupPanel.copyInviteBtn') : t('chat.groupPanel.inviteLinkBtn')}
                    onClick={() => {
                      if (invite) {
                        void onCopyInvite()
                      } else {
                        setIsOptionsOpen(true)
                        void onCreateInvite()
                      }
                    }}
                  />
                )}
              </div>
            )}
          </>
        ) : (
          <div className="mt-3 space-y-2 text-left">
            <input
              aria-label={t('chat.groupPanel.groupNameAria')}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-palette-900 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:focus:border-palette-500"
              maxLength={100}
              onChange={(event) => setNameDraft(event.target.value)}
              value={nameDraft}
            />
            {group.canManageSettings && (
              <textarea
                aria-label={t('chat.groupPanel.groupDescPlaceholder')}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-palette-900 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:focus:border-palette-500"
                maxLength={500}
                onChange={(event) => setDescDraft(event.target.value)}
                placeholder={t('chat.groupPanel.groupDescPlaceholder')}
                rows={2}
                value={descDraft}
              />
            )}
            <div className="flex justify-end gap-1.5">
              <button className="rounded-lg px-2.5 py-1 text-xs font-bold text-slate-500 hover:bg-black/5 dark:text-white/65" onClick={() => setIsEditingGroup(false)} type="button">{t('chat.common.cancel')}</button>
              <button className="rounded-lg bg-palette-900 px-3 py-1 text-xs font-extrabold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:ring-1 dark:ring-palette-500/45 dark:hover:brightness-125" disabled={!nameDraft.trim() || isMutatingGroup} onClick={() => void submitGroupUpdate()} type="button">{t('chat.common.save')}</button>
            </div>
          </div>
        )}
      </div>

      <div className="divide-y divide-slate-200/75 border-t border-slate-200/75 dark:divide-[#192740] dark:border-[#192740]">
        <section className="py-1">
          <button
            aria-expanded={isMembersOpen}
            className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-1.5 py-2 text-left transition hover:bg-slate-100/80 dark:hover:bg-white/6"
            onClick={() => setIsMembersOpen((open) => !open)}
            type="button"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <ChatActionIcon className="size-4 shrink-0 text-slate-600 dark:text-white/75" name="friends" />
              <span className="truncate text-xs font-bold text-[#052659] dark:text-white">
                {t('chat.groupPanel.membersHeader', { count: group.members.length })}
                {group.invitations.length > 0 ? t('chat.groupPanel.invitesSuffix', { count: group.invitations.length }) : ''}
                {group.canManageMembers && group.joinRequests.length > 0 ? t('chat.groupPanel.joinRequestsSuffix', { count: group.joinRequests.length }) : ''}
              </span>
            </span>
            <ChatActionIcon
              className="size-4 shrink-0 text-slate-400 dark:text-white/50"
              name={isMembersOpen ? 'chevronDown' : 'chevronRight'}
            />
          </button>

          {isMembersOpen && (
            <div className="mt-1 space-y-2 pb-2">
              {isAddMemberOpen && group.canManageMembers && (
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-[#213352] dark:bg-[#111d33]">
                  <input
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-palette-900 dark:border-[#1d3052] dark:bg-[#0b1424] dark:text-white dark:placeholder:text-white/45 dark:focus:border-palette-500"
                    onChange={(event) => setMemberSearchQuery(event.target.value)}
                    placeholder={t('chat.groupPanel.searchPlaceholder')}
                    value={memberSearchQuery}
                  />
                  <div className="auto-hide-scrollbar max-h-36 space-y-1 overflow-y-auto">
                    {visibleCandidates.length === 0 ? (
                      <p className="py-2 text-center text-[11px] text-slate-500 dark:text-white/55">
                        {memberSearchQuery.trim() ? t('chat.groupPanel.searchEmpty') : t('chat.groupPanel.searchPrompt')}
                      </p>
                    ) : (
                      visibleCandidates.map(({ user, subtitle }) => {
                        const checked = selectedUserIds.includes(user.id)
                        return (
                          <label className="flex cursor-pointer items-center gap-2 rounded-lg p-1.5 text-xs font-semibold hover:bg-palette-50 dark:hover:bg-white/8" key={user.id}>
                            <input
                              checked={checked}
                              className="size-4 accent-palette-900 dark:accent-palette-200"
                              onChange={() =>
                                setSelectedUserIds((current) =>
                                  checked ? current.filter((id) => id !== user.id) : [...current, user.id],
                                )
                              }
                              type="checkbox"
                            />
                            <span className="min-w-0 flex-1 truncate text-[#052659] dark:text-white">
                              {user.fullName}
                              <span className="ml-1 text-[10px] font-normal text-slate-500 dark:text-white/50">· {subtitle}</span>
                            </span>
                          </label>
                        )
                      })
                    )}
                  </div>
                  <div className="flex justify-end gap-1.5">
                    <button
                      className="rounded-lg px-2 py-1 text-[11px] font-bold text-slate-500"
                      onClick={() => {
                        setIsAddMemberOpen(false)
                        setMemberSearchQuery('')
                        setSelectedUserIds([])
                      }}
                      type="button"
                    >
                      {t('chat.common.cancel')}
                    </button>
                    <button
                      className="rounded-lg bg-palette-900 px-2.5 py-1 text-[11px] font-extrabold text-white transition hover:bg-palette-950 disabled:opacity-45 dark:ring-1 dark:ring-palette-500/45 dark:hover:brightness-125"
                      disabled={selectedUserIds.length === 0 || isMutatingGroup}
                      onClick={() => void submitAddMembers()}
                      type="button"
                    >
                      {t('chat.groupPanel.addInviteCount', { count: selectedUserIds.length })}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-0.5">
                {group.members.map((member) => (
                  <MemberCard
                    canManageMembers={group.canManageMembers}
                    currentUserId={currentUserId}
                    currentUserRole={group.role}
                    isMutating={isMutatingGroup}
                    key={member.user.id}
                    member={member}
                    onOpenProfile={onOpenUserProfile}
                    onRemove={() => void onRemoveMember(member.user.id)}
                    onRoleChange={(nextRole) => void onUpdateMemberRole(member.user.id, nextRole)}
                  />
                ))}
              </div>

              {group.invitations.length > 0 && (
                <div className="pt-1.5">
                  <p className="px-1.5 pb-1 text-[11px] font-extrabold text-slate-500 uppercase dark:text-white/55">
                    {t('chat.groupPanel.invitedListTitle', { count: group.invitations.length })}
                  </p>
                  <div className="space-y-0.5">
                    {group.invitations.map((invitation) => (
                      <MemberCard
                        currentUserId={currentUserId}
                        currentUserRole={group.role}
                        isMutating={isMutatingGroup}
                        key={invitation.id}
                        member={{ role: 'member', joinedAt: invitation.createdAt, user: invitation.user }}
                        onCancelInvitation={group.canManageInvites && onCancelInvitation ? () => void onCancelInvitation(invitation.id) : undefined}
                        onOpenProfile={onOpenUserProfile}
                        pending
                      />
                    ))}
                  </div>
                </div>
              )}

              {group.canManageMembers && group.joinRequests.length > 0 && (
                <div className="pt-1.5">
                  <p className="px-1.5 pb-1 text-[11px] font-extrabold text-amber-600 uppercase dark:text-amber-300">
                    {t('chat.groupPanel.pendingApprovalTitle', { count: group.joinRequests.length })}
                  </p>
                  <div className="space-y-1.5">
                    {group.joinRequests.map((req) => {
                      const reqAvatar = formatAvatarUrl(req.user.avatarUrl)
                      return (
                        <article
                          className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2 dark:border-[#213352] dark:bg-[#111d33]/70"
                          key={req.id}
                        >
                          <button
                            className="flex w-full min-w-0 items-center gap-2 text-left"
                            onClick={() => onOpenUserProfile?.(req.user)}
                            type="button"
                          >
                            {reqAvatar
                              ? <img alt="" className="size-8 shrink-0 rounded-full object-cover" src={reqAvatar} />
                              : <span className="grid size-8 shrink-0 place-items-center rounded-full bg-palette-100 text-xs font-black text-palette-900 dark:bg-palette-900/70 dark:text-white">{req.user.fullName.charAt(0).toUpperCase()}</span>}
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-bold text-[#052659] dark:text-white">{req.user.fullName}</span>
                              <span className="block truncate text-[11px] text-slate-500 dark:text-white/55">@{req.user.username}</span>
                            </span>
                          </button>

                          {req.answers.length > 0 && (
                            <div className="space-y-1 rounded-lg bg-white px-2 py-1.5 text-[11px] dark:bg-[#0b1424]">
                              {req.answers.map((item) => (
                                <div key={item.question}>
                                  <p className="font-semibold text-slate-500 dark:text-white/55">{item.question}</p>
                                  <p className="break-words text-[#052659] dark:text-white">{item.answer}</p>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex justify-end gap-1.5">
                            <button
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-slate-100 dark:hover:bg-white/15 disabled:opacity-50 dark:border-[#1d3052] dark:bg-[#0b1424] dark:text-white/75"
                              disabled={isMutatingGroup}
                              onClick={() => void onRejectJoinRequest?.(req.id)}
                              type="button"
                            >
                              {t('chat.groupPanel.reject')}
                            </button>
                            <button
                              className="rounded-lg bg-palette-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:ring-1 dark:ring-palette-500/45 dark:hover:brightness-125"
                              disabled={isMutatingGroup}
                              onClick={() => void onApproveJoinRequest?.(req.id)}
                              type="button"
                            >
                              {t('chat.groupPanel.approve')}
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {(group.canShareLink || group.canManageSettings) && (
          <section className="py-1">
            <button
              aria-expanded={isOptionsOpen}
              className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-1.5 py-2 text-left transition hover:bg-slate-100/80 dark:hover:bg-white/6"
              onClick={() => {
                if (!isOptionsOpen) setQuestionsDraft(group.joinQuestions ?? [])
                setIsOptionsOpen((open) => !open)
              }}
              type="button"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <ChatActionIcon className="size-4 shrink-0 text-slate-600 dark:text-white/75" name="settings" />
                <span className="truncate text-xs font-bold text-[#052659] dark:text-white">
                  {t('chat.groupPanel.settingsSectionTitle')}
                </span>
              </span>
              <ChatActionIcon
                className="size-4 shrink-0 text-slate-400 dark:text-white/50"
                name={isOptionsOpen ? 'chevronDown' : 'chevronRight'}
              />
            </button>

            {isOptionsOpen && (
              <div className="mt-1 space-y-2.5 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-[#111d33]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600 dark:text-white/75">{t('chat.groupPanel.historyLabel')}</span>
                  {group.canManageSettings ? (
                    <ThemeSelect
                      ariaLabel={t('chat.groupPanel.historyLabel')}
                      disabled={isMutatingGroup}
                      onChange={(nextValue) => void onUpdateGroup({ historyVisibility: nextValue as ChatGroupHistoryVisibility })}
                      options={[
                        { value: 'all', label: t('chat.groupPanel.historyAll') },
                        { value: 'from_join', label: t('chat.groupPanel.historyFromJoin') },
                      ]}
                      size="compact"
                      value={group.historyVisibility}
                    />
                  ) : (
                    <span className="font-bold text-[#052659] dark:text-white">
                      {group.historyVisibility === 'all' ? t('chat.groupPanel.historyAll') : t('chat.groupPanel.historyFromJoin')}
                    </span>
                  )}
                </div>

                {group.canManageSettings && (
                  <div className="space-y-2.5">
                    <SettingSwitch
                      checked={group.inviteLinksEnabled}
                      disabled={isMutatingGroup}
                      label={t('chat.groupPanel.joinByLinkLabel')}
                      onChange={(checked) => void onUpdateGroup({ inviteLinksEnabled: checked })}
                    />

                    <SettingSwitch
                      checked={group.requireJoinApproval}
                      disabled={isMutatingGroup}
                      label={t('chat.groupPanel.approvalRequiredLabel')}
                      onChange={(checked) => void onUpdateGroup({ requireJoinApproval: checked })}
                    />

                    {group.requireJoinApproval && (
                      <div className="space-y-2 border-t border-slate-200/80 pt-2 dark:border-[#213352]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#052659] dark:text-white">{t('chat.groupPanel.questionsTitle')}</span>
                          {questionsDraft.length < 3 && (
                            <button
                              className="text-[11px] font-bold text-palette-900 hover:underline dark:text-palette-200"
                              onClick={() => setQuestionsDraft((current) => [...current, ''])}
                              type="button"
                            >
                              {t('chat.groupPanel.addQuestion')}
                            </button>
                          )}
                        </div>
                        {questionsDraft.map((q, index) => (
                          <div className="flex items-center gap-1.5" key={index}>
                            <input
                              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-palette-900 dark:border-[#1d3052] dark:bg-[#0b1424] dark:text-white dark:focus:border-palette-500"
                              maxLength={200}
                              onChange={(event) => {
                                const val = event.target.value
                                setQuestionsDraft((current) => current.map((item, idx) => (idx === index ? val : item)))
                              }}
                              placeholder={t('chat.groupPanel.questionPlaceholder', { index: index + 1 })}
                              value={q}
                            />
                            <button
                              aria-label={t('chat.groupPanel.removeQuestionAria')}
                              className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-600"
                              onClick={() => setQuestionsDraft((current) => current.filter((_, idx) => idx !== index))}
                              type="button"
                            >
                              <ChatActionIcon className="size-3.5" name="trash" />
                            </button>
                          </div>
                        ))}
                        <div className="flex justify-end">
                          <button
                            className="rounded-lg bg-palette-900 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:ring-1 dark:ring-palette-500/45 dark:hover:brightness-125"
                            disabled={isMutatingGroup}
                            onClick={() =>
                              void onUpdateGroup({
                                joinQuestions: questionsDraft.map((item) => item.trim()).filter(Boolean),
                              })
                            }
                            type="button"
                          >
                            {t('chat.groupPanel.saveQuestions')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {group.canManagePermissions && (
                  <div className="space-y-2.5 border-t border-slate-200/80 pt-2 dark:border-[#213352]">
                    <p className="font-bold text-[#052659] dark:text-white">{t('chat.groupPanel.memberPermissionsTitle')}</p>
                    {MEMBER_PERMISSIONS.map(({ key, labelKey }) => (
                      <SettingSwitch
                        checked={group.memberPermissions[key]}
                        disabled={isMutatingGroup}
                        key={key}
                        label={t(labelKey)}
                        onChange={(checked) => void onUpdateGroup({ memberPermissions: { [key]: checked } })}
                      />
                    ))}
                  </div>
                )}

                {group.canShareLink && group.inviteLinksEnabled && (
                  <div className="space-y-1.5 border-t border-slate-200/80 pt-2 dark:border-[#213352]">
                    {invite ? (
                      <div className="flex items-center gap-1.5">
                        <p className="min-w-0 flex-1 truncate rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-700 dark:border-[#1d3052] dark:bg-[#0b1424] dark:text-white/85">
                          {invite.url}
                        </p>
                        <button
                          aria-label={t('chat.groupPanel.copyLinkAria')}
                          className="grid size-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-palette-900 hover:bg-palette-50 dark:border-[#1d3052] dark:bg-[#0b1424] dark:text-white dark:hover:bg-white/10"
                          onClick={() => void onCopyInvite()}
                          title={t('chat.groupPanel.copyLinkAria')}
                          type="button"
                        >
                          <ChatActionIcon className="size-3.5" name="copy" />
                        </button>
                        <button
                          aria-label={t('chat.groupPanel.newLinkAria')}
                          className="grid size-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-palette-900 hover:bg-palette-50 disabled:opacity-50 dark:border-[#1d3052] dark:bg-[#0b1424] dark:text-palette-200 dark:hover:bg-white/10"
                          disabled={isCreatingInvite}
                          onClick={() => void onCreateInvite()}
                          title={t('chat.groupPanel.newLinkAria')}
                          type="button"
                        >
                          <ChatActionIcon className="size-3.5" name="refresh" />
                        </button>
                      </div>
                    ) : (
                      <button
                        className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-palette-900 px-3 text-xs font-bold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:ring-1 dark:ring-palette-500/45 dark:hover:brightness-125"
                        disabled={isCreatingInvite}
                        onClick={() => void onCreateInvite()}
                        type="button"
                      >
                        <ChatActionIcon className="size-3.5" name="link" />
                        {isCreatingInvite ? t('chat.groupPanel.creatingLink') : t('chat.groupPanel.createInviteLink')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        <ChatArchivePanel
          archive={archive}
          canManagePins={group.canManagePins}
          isLoading={isLoadingArchive}
          onJumpToMessage={onJumpToMessage}
          onUnpin={onUnpin}
          pinnedMessages={pinnedMessages}
        />

        <section className="pt-2">
          <ChatModerationButton icon="trash" label={t('chat.clearHistory.groupAction')} onClick={onClearHistory} />
          {group.role !== 'owner' && (<>
            <ChatModerationButton icon="flag" label={t('chat.report.groupAction')} onClick={onReportGroup} />
            {!isConfirmingLeave ? (
              <ChatModerationButton icon="logOut" label={t('chat.group.leaveGroup')} onClick={() => setIsConfirmingLeave(true)} />
            ) : (
              <div className="space-y-2 rounded-xl border border-rose-300 bg-rose-50 p-3 dark:border-rose-500/40 dark:bg-rose-950/40">
                <p className="text-xs font-bold text-rose-800 dark:text-rose-200">{t('chat.group.leaveConfirm')}</p>
                <div className="flex justify-end gap-2">
                  <button className="rounded-lg px-2.5 py-1 text-xs font-bold text-slate-600 dark:text-slate-300" onClick={() => setIsConfirmingLeave(false)} type="button">{t('chat.common.cancel')}</button>
                  <button className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-extrabold text-white disabled:opacity-50" disabled={isMutatingGroup} onClick={() => void onLeaveGroup()} type="button">{t('chat.groupPanel.confirmLeave')}</button>
                </div>
              </div>
            )}
          </>)}
        </section>
      </div>
    </div>
  )
}

function SettingSwitch({ label, checked, disabled, onChange }: {
  label: string
  checked: boolean
  disabled: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-slate-600 dark:text-white/75">{label}</span>
      <button
        aria-checked={checked}
        aria-label={label}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
          checked ? 'bg-palette-900 dark:bg-palette-500' : 'bg-slate-300 dark:bg-white/20'
        }`}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        role="switch"
        type="button"
      >
        <span className={`size-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : 'translate-x-0'}`} />
      </button>
    </div>
  )
}

function QuickCircleAction({
  icon,
  label,
  disabled = false,
  onClick,
}: {
  icon: 'userPlus' | 'pencil' | 'link' | 'copy'
  label: string
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      className="group flex flex-col items-center gap-1 text-[11px] font-medium text-slate-600 transition hover:text-[#052659] disabled:opacity-50 dark:text-white/75 dark:hover:text-white"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <span className="grid size-9 place-items-center rounded-full bg-slate-100 text-palette-900 transition group-hover:bg-palette-50 group-hover:text-palette-900 dark:group-hover:text-white dark:bg-[#111d33] dark:text-white dark:group-hover:bg-[#172642]">
        <ChatActionIcon className="size-4" name={icon} />
      </span>
      <span>{label}</span>
    </button>
  )
}

function MemberCard({
  member,
  pending = false,
  currentUserId,
  currentUserRole,
  canManageMembers = false,
  isMutating = false,
  onOpenProfile,
  onCancelInvitation,
  onRoleChange,
  onRemove,
}: {
  member: ChatGroupMemberItem
  pending?: boolean
  currentUserId: string
  currentUserRole: ChatGroupRole
  canManageMembers?: boolean
  isMutating?: boolean
  onOpenProfile?: (user: ChatUserSummary) => void
  onCancelInvitation?: () => void
  onRoleChange?: (role: ChatGroupRole) => void
  onRemove?: () => void
}) {
  const { t } = useTranslation()
  const avatarUrl = formatAvatarUrl(member.user.avatarUrl)
  const isSelf = member.user.id === currentUserId
  const canRemove = !pending && !isSelf && canManageMembers && member.role !== 'owner' && !(currentUserRole === 'manager' && member.role === 'manager')
  const canChangeRole = !pending && !isSelf && currentUserRole === 'owner' && onRoleChange
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [menuPosition, setMenuPosition] = useState<AnchoredMenuStyle>({
    left: 12,
    top: 12,
    width: 210,
    maxHeight: 260,
  })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!isMenuOpen) return undefined
    const raf = window.requestAnimationFrame(() => {
      const rect = buttonRef.current?.getBoundingClientRect()
      if (!rect) return
      setMenuPosition(
        computeAnchoredMenuStyle(rect, menuRef.current, {
          align: 'right',
          minWidth: 204,
          maxWidth: 236,
          maxHeight: 260,
          margin: 12,
          gap: 6,
        }),
      )
    })
    return () => window.cancelAnimationFrame(raf)
  }, [isMenuOpen])

  useEffect(() => {
    if (!isMenuOpen) return undefined
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!buttonRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setIsMenuOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }
    const closeOnViewport = () => setIsMenuOpen(false)
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    window.addEventListener('resize', closeOnViewport)
    window.addEventListener('scroll', closeOnViewport, true)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('resize', closeOnViewport)
      window.removeEventListener('scroll', closeOnViewport, true)
    }
  }, [isMenuOpen])

  const openMenu = () => {
    if (isMenuOpen) {
      setIsMenuOpen(false)
      return
    }
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect) {
      setMenuPosition(
        computeAnchoredMenuStyle(rect, null, {
          align: 'right',
          minWidth: 204,
          maxWidth: 236,
          maxHeight: 260,
          margin: 12,
          gap: 6,
        }),
      )
    }
    setIsMenuOpen(true)
  }

  return (
    <article className="flex min-w-0 items-center gap-2 rounded-xl px-1.5 py-1.5 transition hover:bg-slate-100/80 dark:hover:bg-white/6">
      <button
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700"
        onClick={() => onOpenProfile?.(member.user)}
        type="button"
      >
        {avatarUrl ? (
          <img alt="" className="size-9 shrink-0 rounded-full object-cover" src={avatarUrl} />
        ) : (
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-palette-100 text-xs font-black text-palette-900 dark:bg-palette-900/70 dark:text-white">
            {member.user.fullName.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block break-words text-xs leading-snug font-bold text-[#052659] dark:text-white">
            {member.user.fullName}
          </span>
          <span className="block truncate text-[11px] text-slate-500 dark:text-white/55">
            {pending ? t('chat.role.pending') : t(ROLE_KEYS[member.role])}
          </span>
        </span>
      </button>

      <button
        aria-expanded={isMenuOpen}
        aria-haspopup="menu"
        aria-label={t('chat.groupPanel.memberOptionsAria', { name: member.user.fullName })}
        className="grid size-8 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-200/70 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white"
        disabled={isMutating}
        onClick={openMenu}
        ref={buttonRef}
        type="button"
      >
        <ChatActionIcon className="size-4" name="more" />
      </button>

      {isMenuOpen && createPortal(
        <div
          className="auto-hide-scrollbar fixed z-[96] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-[#213352] dark:bg-[#111d33]"
          ref={menuRef}
          role="menu"
          style={menuPosition}
        >
          <button
            className="flex min-h-9 w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-bold text-[#052659] transition hover:bg-palette-50 dark:text-white dark:hover:bg-white/10"
            onClick={() => {
              setIsMenuOpen(false)
              onOpenProfile?.(member.user)
            }}
            role="menuitem"
            type="button"
          >
            {t('chat.groupPanel.viewProfile')}
          </button>

          {canChangeRole && member.role !== 'manager' && (
            <button
              className="flex min-h-9 w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-palette-50 dark:text-white/85 dark:hover:bg-white/10"
              onClick={() => {
                setIsMenuOpen(false)
                onRoleChange('manager')
              }}
              role="menuitem"
              type="button"
            >
              {t('chat.groupPanel.promoteManager')}
            </button>
          )}

          {canChangeRole && member.role !== 'member' && (
            <button
              className="flex min-h-9 w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-palette-50 dark:text-white/85 dark:hover:bg-white/10"
              onClick={() => {
                setIsMenuOpen(false)
                onRoleChange('member')
              }}
              role="menuitem"
              type="button"
            >
              {t('chat.groupPanel.demoteMember')}
            </button>
          )}

          {canChangeRole && (
            <button
              className="flex min-h-9 w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-semibold text-palette-900 transition hover:bg-palette-50 dark:text-palette-200 dark:hover:bg-white/10"
              onClick={() => {
                setIsMenuOpen(false)
                onRoleChange('owner')
              }}
              role="menuitem"
              type="button"
            >
              {t('chat.groupPanel.transferOwner')}
            </button>
          )}

          {canRemove && onRemove && (
            <button
              className="flex min-h-9 w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              onClick={() => {
                setIsMenuOpen(false)
                onRemove()
              }}
              role="menuitem"
              type="button"
            >
              {t('chat.groupPanel.removeMember')}
            </button>
          )}

          {pending && onCancelInvitation && (
            <button
              className="flex min-h-9 w-full items-center gap-2 rounded-xl px-2.5 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              onClick={() => {
                setIsMenuOpen(false)
                onCancelInvitation()
              }}
              role="menuitem"
              type="button"
            >
              {t('chat.groupPanel.cancelInvite')}
            </button>
          )}
        </div>,
        document.body,
      )}
    </article>
  )
}
