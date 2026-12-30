import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import {
  formatNotificationTimeAgo,
  localizeNotification,
} from '@/modules/notifications/models/notificationI18n'
import { useNotifications } from '@/modules/notifications/viewmodels/useNotifications'
import { formatAvatarUrl } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import { ConfirmLogoutModal } from '@/shared/components/ConfirmLogoutModal'
import { Icon } from '@/shared/components/Icon'
import { HeaderControls } from '@/shared/components/layout/HeaderControls'

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'U'

interface HeaderProps {
  onOpenSidebar: () => void
}

export function Header({ onOpenSidebar }: HeaderProps) {
  const { user, logout } = useAuth()
  const { language, t } = useTranslation()
  const { notifications, unreadCount, refresh, markAsRead, markAllAsRead, respondInvitation, respondJoinRequest } =
    useNotifications()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [menuOpen, setMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const menuRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const todayText = new Date().toLocaleDateString(language === 'EN' ? 'en-US' : 'vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'numeric',
  })

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true)
    try {
      await logout()
      showToast(t('header.account.logoutSuccess'), 'success')
      navigate('/login')
    } catch {
      showToast(t('header.account.logoutError'), 'error')
    } finally {
      setIsLoggingOut(false)
      setIsLogoutModalOpen(false)
    }
  }

  return (
    <>
      <header className="glass-header sticky top-3 z-30 mx-3 mt-3 flex min-h-16 items-center rounded-[22px] px-4 sm:mx-4 sm:px-6">
        <button
          aria-label={t('header.sidebar.open')}
          className="mr-3 grid size-11 shrink-0 place-items-center rounded-2xl text-palette-950 transition hover:bg-palette-100/70 dark:text-palette-100 dark:hover:bg-white/10 md:hidden"
          type="button"
          onClick={onOpenSidebar}
        >
          <Icon name="menu" />
        </button>

        <div className="hidden min-w-0 sm:block">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-extrabold text-palette-950 dark:text-white">
              {t('header.workspace.title')}
            </p>
            <span className="hidden rounded-full border border-palette-500/20 bg-palette-100/70 px-2 py-0.5 text-[10px] font-bold text-palette-700 capitalize lg:inline-block dark:border-white/10 dark:bg-white/10 dark:text-palette-200">
              {todayText}
            </span>
          </div>
          <p className="truncate text-xs text-palette-700 dark:text-palette-200">
            {t('header.workspace.greeting', { name: user?.fullName ?? t('header.workspace.guestName') })}
          </p>
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <div className="sm:relative" ref={notifRef}>
            <button
              aria-expanded={notifOpen}
              aria-label={t('header.notifications.ariaLabel')}
              className="glass-icon-button relative size-11"
              type="button"
              onClick={() => {
                setNotifOpen((prev) => {
                  const nextState = !prev
                  if (nextState) {
                    void refresh()
                  }
                  return nextState
                })
                setMenuOpen(false)
              }}
            >
              <Icon className="size-5 text-palette-900 dark:text-palette-100" name="bell" />
              {unreadCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-rose-600 text-[10px] font-black text-white ring-2 ring-white shadow-xs dark:ring-[#091222]">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="glass-panel absolute inset-x-0 top-[calc(100%+0.5rem)] rounded-2xl p-3 animate-in fade-in zoom-in-95 duration-150 sm:inset-x-auto sm:top-14 sm:right-0 sm:w-88">
                <div className="flex items-center justify-between border-b border-palette-200/70 px-2 pb-2.5 dark:border-white/10">
                  <span className="text-xs font-black tracking-wider text-palette-900 uppercase dark:text-white">
                    {t('header.notifications.title')}
                  </span>
                  {unreadCount > 0 && (
                    <button
                      className="text-[11px] font-bold text-palette-700 hover:underline dark:text-palette-200"
                      type="button"
                      onClick={markAllAsRead}
                    >
                      {t('header.notifications.markAllRead')}
                    </button>
                  )}
                </div>

                <div className="mt-2 max-h-80 space-y-1.5 overflow-y-auto pr-0.5">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-300">
                      {t('header.notifications.empty')}
                    </div>
                  ) : (
                    notifications.map((item) => {
                      const isCalendarNotif = item.type.startsWith('event_') || Boolean(item.eventId)
                      const isPriorityMention = item.type === 'chat_mention' || item.metadata?.priority === 'high'
                      const localized = localizeNotification(item, language, t)
                      return (
                        <div
                          className={`flex cursor-pointer flex-col gap-2 rounded-xl border p-2.5 transition ${!item.isRead
                              ? 'border-palette-200/80 bg-palette-50/95 hover:bg-palette-100/70 dark:border-palette-500/25 dark:bg-palette-500/12 dark:hover:bg-palette-500/18'
                              : 'border-transparent hover:bg-slate-100/75 dark:hover:bg-white/[0.06]'
                            }`}
                          key={item.id}
                          onClick={() => {
                            if (!item.isRead) void markAsRead(item.id)
                            setNotifOpen(false)
                            if ((item.type === 'event_invitation' || item.type === 'event_join_request') && item.eventId) {
                              navigate(`/calendar?linkedEventId=${encodeURIComponent(item.eventId)}`)
                            } else if (item.link) {
                              navigate(item.link)
                            } else if (isCalendarNotif) {
                              navigate('/calendar')
                              window.dispatchEvent(new CustomEvent('edutrack-calendar-refresh'))
                            }
                          }}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${isPriorityMention
                                ? 'bg-amber-500/20 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300'
                                : 'bg-palette-100 text-palette-700 dark:bg-white/10 dark:text-palette-200'
                              }`}>
                              <Icon
                                className="size-3.5"
                                name={item.type === 'event_invitation' || item.type === 'friend_request'
                                  ? 'account'
                                  : item.type === 'chat_mention' || item.type === 'group_invitation' ? 'chat' : 'clock'}
                              />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="min-w-0 flex-1 text-xs leading-tight font-bold text-palette-950 dark:text-white">
                                  {localized.title}
                                </p>
                                {isPriorityMention && (
                                  <span className="shrink-0 rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-400/20 dark:text-amber-200">
                                    {t('chat.mention.priorityBadge')}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600 dark:text-slate-300">
                                {localized.message}
                              </p>
                              <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                                {formatNotificationTimeAgo(item.createdAt, language, t)}
                              </p>
                            </div>
                            {!item.isRead && (
                              <span className="mt-1 size-2 shrink-0 rounded-full bg-palette-700 dark:bg-palette-200" />
                            )}
                          </div>

                          {item.type === 'event_invitation' && item.eventId && (
                            <div className="ml-9 flex items-center gap-2 pt-1">
                              {item.metadata?.status === 'accepted' ? (
                                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                  {t('header.notifications.invitationAccepted')}
                                </span>
                              ) : item.metadata?.status === 'declined' ? (
                                <span className="text-[11px] font-bold text-rose-500">
                                  {t('header.notifications.invitationDeclined')}
                                </span>
                              ) : (
                                <>
                                  <button
                                    className="rounded-lg bg-palette-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-palette-950 active:scale-95 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      void respondInvitation(item.id, item.eventId!, 'accepted')
                                    }}
                                  >
                                    {t('header.notifications.accept')}
                                  </button>
                                  <button
                                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-palette-900 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/10 dark:text-palette-200 dark:hover:bg-white/15"
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      void respondInvitation(item.id, item.eventId!, 'declined')
                                    }}
                                  >
                                    {t('header.notifications.decline')}
                                  </button>
                                </>
                              )}
                            </div>
                          )}

                          {item.type === 'event_join_request' && item.eventId && typeof item.metadata?.requestId === 'string' && (
                            <div className="ml-9 flex items-center gap-2 pt-1">
                              {item.metadata?.status === 'approved' ? (
                                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                  {t('header.notifications.joinApproved')}
                                </span>
                              ) : item.metadata?.status === 'rejected' ? (
                                <span className="text-[11px] font-bold text-rose-500">
                                  {t('header.notifications.joinRejected')}
                                </span>
                              ) : (
                                <>
                                  <button
                                    className="rounded-lg bg-palette-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-palette-950 active:scale-95 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      void respondJoinRequest(
                                        item.id,
                                        item.eventId!,
                                        String(item.metadata!.requestId),
                                        'approved',
                                      )
                                    }}
                                  >
                                    {t('header.notifications.approve')}
                                  </button>
                                  <button
                                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-palette-900 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/10 dark:text-palette-200 dark:hover:bg-white/15"
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      void respondJoinRequest(
                                        item.id,
                                        item.eventId!,
                                        String(item.metadata!.requestId),
                                        'rejected',
                                      )
                                    }}
                                  >
                                    {t('header.notifications.reject')}
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    }))}
                </div>

                <div className="mt-2 border-t border-palette-200/70 pt-2 text-center dark:border-white/10">
                  <Link
                    className="text-xs font-bold text-palette-700 hover:underline dark:text-palette-200"
                    to="/calendar"
                    onClick={() => setNotifOpen(false)}
                  >
                    {t('header.notifications.viewAllCalendar')}
                  </Link>
                </div>
              </div>
            )}
          </div>

          <HeaderControls />

          <div className="relative" ref={menuRef}>
            <button
              aria-expanded={menuOpen}
              aria-label={t('header.account.openMenu')}
              className="avatar-button relative"
              type="button"
              onClick={() => {
                setMenuOpen((prev) => !prev)
                setNotifOpen(false)
              }}
            >
              {user?.avatarUrl ? (
                <img
                  alt={t('header.account.avatarAlt', { name: user.fullName })}
                  className="size-full rounded-full object-cover"
                  referrerPolicy="no-referrer"
                  src={formatAvatarUrl(user.avatarUrl)}
                />
              ) : (
                <span>{initials(user?.fullName ?? 'User')}</span>
              )}
            </button>

            {menuOpen && (
              <div className="glass-panel absolute right-0 top-14 w-60 rounded-2xl p-2 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
                <div className="border-b border-palette-200/70 px-3 py-3 dark:border-white/10">
                  <div className="flex items-center justify-between">
                    <p className="truncate text-sm font-black text-palette-950 dark:text-white">
                      {user?.fullName}
                    </p>
                    <span className="rounded-full bg-palette-100 px-2 py-0.5 text-[9px] font-black uppercase text-palette-700 dark:bg-white/10 dark:text-palette-200">
                      {user?.role === 'admin'
                        ? 'Admin'
                        : t(
                          user?.userType === 'pupil'
                            ? 'header.userType.pupil'
                            : user?.userType === 'worker'
                              ? 'header.userType.worker'
                              : user?.userType === 'teacher'
                                ? 'header.userType.teacher'
                                : user?.userType === 'other'
                                  ? 'header.userType.other'
                                  : 'header.userType.student',
                        )}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                    @{user?.username}
                  </p>
                </div>

                <div className="py-1">
                  <Link
                    className="account-menu-item"
                    to="/account"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon name="account" />
                    <span>{t('header.account.profile')}</span>
                  </Link>
                  <Link
                    className="account-menu-item"
                    to="/calendar"
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon name="calendar" />
                    <span>{t('header.account.calendar')}</span>
                  </Link>
                  {user?.role === 'admin' && (
                    <Link
                      className="account-menu-item"
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Icon name="admin" />
                      <span>{t('admin.page.title')}</span>
                    </Link>
                  )}
                </div>

                <div className="border-t border-palette-200/70 pt-1 dark:border-white/10">
                  <button
                    className="account-menu-item account-menu-item-danger w-full"
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      setIsLogoutModalOpen(true)
                    }}
                  >
                    <Icon name="logout" />
                    <span>{t('header.account.logout')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <ConfirmLogoutModal
        isLoading={isLoggingOut}
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </>
  )
}
