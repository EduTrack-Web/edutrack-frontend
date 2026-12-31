import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { LoaderCircle, Search, UserPlus, X } from 'lucide-react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type {
  ChatUserSummary,
  DirectConversationSummary,
  FriendSearchResult,
} from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { ApiError, formatAvatarUrl } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

interface AddFriendDialogProps {
  directConversations: DirectConversationSummary[]
  onClose: () => void
  onOpenSelfChat: () => Promise<void>
  onOpenUserProfile?: (user: ChatUserSummary) => void
  onFriendRequestSent?: () => void | Promise<void>
}

const formatDisplayName = (fullName: string): string => {
  const trimmed = fullName.trim()
  return trimmed.length > 30 ? `${trimmed.slice(0, 30).trimEnd()}...` : trimmed
}

export function AddFriendDialog({
  directConversations,
  onClose,
  onOpenSelfChat,
  onOpenUserProfile,
  onFriendRequestSent,
}: AddFriendDialogProps) {
  const { showToast } = useToast()
  const { t, tApi } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<FriendSearchResult[]>([])
  const [hasSearched, setHasSearched] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [busyUserId, setBusyUserId] = useState<string | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = query.trim()
    if (trimmed.length < 2) {
      setErrorMessage(t('chat.addFriend.minQueryError'))
      return
    }
    setErrorMessage(null)
    setIsSearching(true)
    setHasSearched(true)
    try {
      const response = await chatApi.searchUsers(trimmed)
      setResults(response.data.users)
    } catch (error) {
      setResults([])
      setErrorMessage(error instanceof ApiError ? error.message : t('chat.addFriend.searchError'))
    } finally {
      setIsSearching(false)
    }
  }

  const handleSendFriendRequest = async (user: FriendSearchResult) => {
    if (busyUserId) return
    setBusyUserId(user.id)
    try {
      const response = await chatApi.sendFriendRequest(user.username)
      setResults((current) =>
        current.map((item) => (item.id === user.id ? { ...item, relation: 'outgoing' } : item)),
      )
      showToast(tApi(response.message, 'chat.addFriend.requestSent'), 'success')
      await onFriendRequestSent?.()
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.addFriend.requestSendError'), 'error')
    } finally {
      setBusyUserId(null)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[95] flex justify-center overflow-y-auto bg-slate-900/50 p-2 backdrop-blur-2xs sm:p-4"
      onMouseDown={onClose}
      role="presentation"
    >
      <section
        aria-labelledby="add-friend-dialog-title"
        aria-modal="true"
        className="my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-[#213352] dark:bg-[#0b1424]"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-[#192740]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-palette-100 text-palette-900 dark:bg-[#15243d] dark:text-palette-200">
              <UserPlus aria-hidden="true" className="size-4" />
            </span>
            <h2 className="truncate text-lg font-bold text-palette-950 dark:text-white" id="add-friend-dialog-title">
              {t('chat.addFriend.title')}
            </h2>
          </div>
          <button
            aria-label={t('chat.common.close')}
            className="grid size-8 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-[#052659] dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </header>

        <form className="shrink-0 space-y-2 border-b border-slate-100 px-4 py-3 dark:border-[#192740]" noValidate onSubmit={(event) => void handleSearch(event)}>
          <label className="block text-xs font-bold text-slate-600 dark:text-white/70" htmlFor="add-friend-search-input">
            {t('chat.addFriend.hint')}
          </label>
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input
                aria-invalid={Boolean(errorMessage)}
                className={`min-h-10 w-full rounded-xl border bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 dark:bg-[#111d33] dark:text-white dark:placeholder:text-white/45 ${errorMessage ? 'border-rose-500' : 'border-slate-200 focus:border-palette-700 dark:border-[#213352] dark:focus:border-palette-200'}`}
                id="add-friend-search-input"
                maxLength={254}
                onChange={(event) => {
                  setQuery(event.target.value)
                  if (errorMessage) setErrorMessage(null)
                }}
                placeholder={t('chat.addFriend.placeholder')}
                ref={inputRef}
                value={query}
              />
            </div>
            <button
              className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
              disabled={isSearching}
              type="submit"
            >
              {isSearching ? <LoaderCircle aria-label={t('chat.common.searching')} className="size-4 animate-spin" /> : t('chat.common.search')}
            </button>
          </div>
          {errorMessage && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-300">{errorMessage}</p>
          )}
        </form>

        <div className="auto-hide-scrollbar min-h-40 flex-1 overflow-y-auto p-3">
          {!hasSearched ? (
            <p className="py-10 text-center text-xs leading-5 text-slate-500 dark:text-white/55">
              {t('chat.addFriend.emptyPrompt')}
            </p>
          ) : isSearching ? (
            <div className="space-y-2">
              {[0, 1].map((item) => (
                <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" key={item} />
              ))}
            </div>
          ) : results.length === 0 ? (
            <p className="py-10 text-center text-xs leading-5 text-slate-500 dark:text-white/55">
              {t('chat.addFriend.emptyNotFound')}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {results.map((user) => {
                const avatarUrl = formatAvatarUrl(user.avatarUrl)
                const directConversation = directConversations.find(
                  (item) => item.participant.id === user.id,
                )
                return (
                  <li
                    className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 transition hover:bg-slate-100/80 dark:border-[#192740] dark:bg-[#111d33]/70 dark:hover:bg-[#111d33]"
                    key={user.id}
                  >
                    <button
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      onClick={() => onOpenUserProfile?.(user)}
                      type="button"
                    >
                      {avatarUrl ? (
                        <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={avatarUrl} />
                      ) : (
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-palette-100 text-xs font-black text-palette-900 dark:bg-palette-900/70 dark:text-white">
                          {user.fullName.trim().charAt(0).toUpperCase()}
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-sm leading-snug font-extrabold text-[#052659] dark:text-white">
                          {formatDisplayName(user.fullName)}
                        </span>
                        <span className="block truncate text-xs text-slate-500 dark:text-white/55">
                          @{user.username}
                        </span>
                      </span>
                    </button>

                    {user.relation === 'self' ? (
                      <button
                        className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl bg-palette-50 px-3 py-1.5 text-xs font-semibold text-palette-900 transition hover:bg-palette-100 dark:bg-[#15243d] dark:text-white dark:hover:bg-[#172642]"
                        onClick={() => {
                          onClose()
                          void onOpenSelfChat()
                        }}
                        type="button"
                      >
                        {t('chat.common.selfMessages')}
                      </button>
                    ) : user.relation === 'friend' && directConversation ? (
                      <Link
                        className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl border border-palette-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-palette-900 transition hover:bg-palette-50 dark:hover:bg-white/15 dark:border-[#213352] dark:bg-[#15243d] dark:text-white"
                        onClick={onClose}
                        to={`/chat/conversations/${directConversation.id}`}
                      >
                        {t('chat.common.messageAction')}
                      </Link>
                    ) : user.relation === 'none' ? (
                      <button
                        className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl bg-palette-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                        disabled={busyUserId === user.id}
                        onClick={() => void handleSendFriendRequest(user)}
                        type="button"
                      >
                        {busyUserId === user.id ? t('chat.common.sending') : t('chat.common.addFriend')}
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-lg bg-slate-200/70 px-2 py-1 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-white/75">
                        {t(
                          user.relation === 'incoming'
                            ? 'chat.common.incomingRequest'
                            : 'chat.common.inviteSent',
                        )}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>
    </div>,
    document.body,
  )
}
