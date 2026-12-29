import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Ban, Flag, MessageCircle, UserPlus, X } from 'lucide-react'

import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { ReportMessageDialog } from '@/modules/chat/components/ReportMessageDialog'
import type { ChatUserProfileDetail, ChatUserSummary } from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { ApiError, formatAvatarUrl } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

interface ChatUserProfileDialogProps {
  user: ChatUserSummary & { isDeleted?: boolean }
  conversationPath?: string
  isBlocking?: boolean
  onClose: () => void
  onBlock?: () => void
  onUnblock?: () => void
  onFriendRequestSent?: () => void | Promise<void>
}

const MODERATION_BUTTON_CLASS = 'flex min-h-9 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50 dark:text-rose-400 dark:hover:bg-rose-500/15'

const USER_TYPE_KEYS = {
  student: 'chat.profile.userType.student',
  pupil: 'chat.profile.userType.pupil',
  worker: 'chat.profile.userType.worker',
  teacher: 'chat.profile.userType.teacher',
  other: 'chat.profile.userType.other',
} as const

const GENDER_KEYS = {
  male: 'chat.profile.gender.male',
  female: 'chat.profile.gender.female',
  other: 'chat.profile.gender.other',
} as const

export function ChatUserProfileDialog({
  user,
  conversationPath,
  isBlocking = false,
  onClose,
  onBlock,
  onUnblock,
  onFriendRequestSent,
}: ChatUserProfileDialogProps) {
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const { showToast } = useToast()
  const { language, t } = useTranslation()
  const [profile, setProfile] = useState<ChatUserProfileDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isActionBusy, setIsActionBusy] = useState(false)

  useEffect(() => {
    let active = true
    void chatApi.getUserProfile(user.id)
      .then((res) => {
        if (active) setProfile(res.data.profile)
      })
      .catch(() => {
        if (active) setProfile(null)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [user.id])

  const displayUser = profile ?? user
  const avatarUrl = formatAvatarUrl(displayUser.avatarUrl)
  const resolvedConversationPath = conversationPath
    ?? (profile?.conversationId ? `/chat/conversations/${profile.conversationId}` : undefined)
  const isSelf = user.id === currentUser?.id
  const [isReporting, setIsReporting] = useState(false)

  const handleOpenSelfChat = async () => {
    if (isActionBusy) return
    setIsActionBusy(true)
    try {
      const res = await chatApi.openSelfDirectConversation()
      onClose()
      navigate(`/chat/conversations/${res.data.conversation.id}`)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.profile.openDirectError'), 'error')
    } finally {
      setIsActionBusy(false)
    }
  }

  const handleSendFriendRequest = async () => {
    if (isActionBusy) return
    setIsActionBusy(true)
    try {
      await chatApi.sendFriendRequest(displayUser.username)
      setProfile((current) => (current ? { ...current, relation: 'outgoing' } : current))
      await onFriendRequestSent?.()
      showToast(t('chat.profile.friendRequestSent', { name: displayUser.fullName }), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.profile.friendRequestError'), 'error')
    } finally {
      setIsActionBusy(false)
    }
  }

  const infoRows: Array<{ label: string; value: string }> = [
    ...(profile?.userType
      ? [{
          label: t('chat.profile.labelUserType'),
          value: profile.userType in USER_TYPE_KEYS
            ? t(USER_TYPE_KEYS[profile.userType as keyof typeof USER_TYPE_KEYS])
            : profile.userType,
        }]
      : []),
    ...(profile?.gender
      ? [{
          label: t('chat.profile.labelGender'),
          value: profile.gender in GENDER_KEYS
            ? t(GENDER_KEYS[profile.gender as keyof typeof GENDER_KEYS])
            : profile.gender,
        }]
      : []),
    ...(profile?.dateOfBirth
      ? [{ label: t('chat.profile.labelDob'), value: new Date(`${profile.dateOfBirth}T00:00:00`).toLocaleDateString(interfaceLocale(language)) }]
      : []),
    ...(profile?.organization ? [{ label: t('chat.profile.labelOrganization'), value: profile.organization }] : []),
    ...(profile?.fieldOfStudy ? [{ label: t('chat.profile.labelFieldOfStudy'), value: profile.fieldOfStudy }] : []),
    ...(profile?.email ? [{ label: 'Email', value: profile.email }] : []),
    ...(profile?.phone ? [{ label: t('chat.profile.labelPhone'), value: profile.phone }] : []),
  ]

  return (
    <>
    <div className="fixed inset-0 z-[95] grid place-items-center overflow-y-auto bg-black/55 p-3 backdrop-blur-xs sm:p-4" onMouseDown={onClose} role="presentation">
      <section aria-labelledby="chat-user-profile-title" aria-modal="true" className="auto-hide-scrollbar flex max-h-[min(40rem,calc(100dvh-1.5rem))] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-[#213352] dark:bg-[#0b1424]" onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-5 dark:border-[#192740]">
          <h2 className="text-base font-bold text-palette-950 dark:text-white" id="chat-user-profile-title">{t('chat.profile.title')}</h2>
          <button aria-label={t('chat.profile.closeAria')} className="grid size-8 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white" onClick={onClose} type="button"><X aria-hidden="true" className="size-4.5" /></button>
        </header>

        <div className="auto-hide-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
          <div className="text-center">
            {avatarUrl
              ? <img alt="" className="mx-auto size-20 rounded-full object-cover shadow-md" src={avatarUrl} />
              : <span aria-hidden="true" className="mx-auto grid size-20 place-items-center rounded-full bg-palette-100 text-2xl font-black text-palette-900 shadow-md dark:bg-palette-900/70 dark:text-white">{displayUser.fullName.trim().charAt(0).toUpperCase()}</span>}
            <h3 className="mt-3 break-words text-lg font-black text-[#052659] dark:text-white">{displayUser.fullName}</h3>
            <p className="mt-0.5 text-xs font-semibold text-slate-500 dark:text-white/60">@{displayUser.username}</p>

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {isSelf ? (
                <button
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                  disabled={isActionBusy}
                  onClick={() => void handleOpenSelfChat()}
                  type="button"
                >
                  <MessageCircle aria-hidden="true" className="size-4" />
                  {t('chat.common.selfMessages')}
                </button>
              ) : resolvedConversationPath ? (
                <button
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                  onClick={() => {
                    onClose()
                    navigate(resolvedConversationPath)
                  }}
                  type="button"
                >
                  <MessageCircle aria-hidden="true" className="size-4" />
                  {t('chat.common.messageAction')}
                </button>
              ) : profile?.relation === 'none' ? (
                <button
                  className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                  disabled={isActionBusy}
                  onClick={() => void handleSendFriendRequest()}
                  type="button"
                >
                  <UserPlus aria-hidden="true" className="size-4" />
                  {t('chat.common.addFriend')}
                </button>
              ) : profile?.relation === 'outgoing' ? (
                <span className="inline-flex min-h-9 items-center rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-600 dark:bg-[#111d33] dark:text-white/70">
                  {t('chat.profile.inviteSentLong')}
                </span>
              ) : profile?.relation === 'incoming' ? (
                <span className="inline-flex min-h-9 items-center rounded-xl bg-palette-100 px-3 text-xs font-bold text-palette-900 dark:bg-palette-900/70 dark:text-palette-200">
                  {t('chat.profile.incomingLong')}
                </span>
              ) : null}
            </div>
          </div>

          <div className="mt-5 border-t border-slate-200/80 pt-4 dark:border-[#192740]">
            <h4 className="mb-2 text-[11px] font-extrabold tracking-wide text-slate-500 uppercase dark:text-white/55">
              {t('chat.profile.basicInfo')}
            </h4>
            {isLoading ? (
              <div className="space-y-2">{[0, 1, 2].map((idx) => <div className="h-8 animate-pulse rounded-lg bg-slate-100 dark:bg-white/5" key={idx} />)}</div>
            ) : infoRows.length > 0 ? (
              <dl className="divide-y divide-slate-100 dark:divide-[#192740]/70">
                {infoRows.map((row) => (
                  <div className="flex items-start justify-between gap-3 py-2 text-xs" key={row.label}>
                    <dt className="shrink-0 text-slate-500 dark:text-white/55">{row.label}</dt>
                    <dd className="min-w-0 break-words text-right font-semibold text-[#052659] dark:text-white">{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="py-2 text-xs text-slate-500 dark:text-white/55">
                {t('chat.profile.noPublicInfo')}
              </p>
            )}
          </div>
        </div>

        {!isLoading && !isSelf && !user.isDeleted && (
          <div className="flex shrink-0 gap-1 border-t border-slate-200 p-2.5 dark:border-[#192740]">
            {(onBlock ?? onUnblock) && (
              <button
                className={MODERATION_BUTTON_CLASS}
                disabled={isBlocking}
                onClick={() => {
                  onClose()
                  if (onUnblock) onUnblock()
                  else onBlock?.()
                }}
                type="button"
              >
                <Ban aria-hidden="true" className="size-4 shrink-0" />
                {onUnblock ? t('chat.settingsPage.unblock') : t('chat.profile.blockAccount')}
              </button>
            )}
            <button className={MODERATION_BUTTON_CLASS} onClick={() => setIsReporting(true)} type="button">
              <Flag aria-hidden="true" className="size-4 shrink-0" />
              {t('chat.report.action')}
            </button>
          </div>
        )}
      </section>
    </div>
    <ReportMessageDialog
      onClose={() => setIsReporting(false)}
      target={isReporting ? { targetType: 'user', targetId: user.id, name: displayUser.fullName } : null}
    />
    </>
  )
}
