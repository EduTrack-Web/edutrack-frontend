import { useEffect, useMemo, useRef, useState } from 'react'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import type { ChatPinnedMessageItem } from '@/modules/chat/models/chat.types'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface ChatPinnedBannerProps {
  pinnedMessages: ChatPinnedMessageItem[]
  canManagePins: boolean
  onJumpToMessage: (messageId: string) => void
  onUnpin: (messageId: string) => Promise<void>
  onOpenPinnedList?: () => void
}

export function ChatPinnedBanner({
  pinnedMessages,
  canManagePins,
  onJumpToMessage,
  onUnpin,
}: ChatPinnedBannerProps) {
  const { t } = useTranslation()
  const [activeIndex, setActiveIndex] = useState(0)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isDropdownOpen) return undefined
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsDropdownOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isDropdownOpen])

  const filteredPins = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase()
    if (!normalized) return pinnedMessages
    return pinnedMessages.filter((item) => {
      const contentMatch = item.content.toLowerCase().includes(normalized)
      const senderMatch = item.sender.fullName.toLowerCase().includes(normalized)
      const pinnedByMatch = item.pinnedBy?.fullName.toLowerCase().includes(normalized) ?? false
      return contentMatch || senderMatch || pinnedByMatch
    })
  }, [pinnedMessages, searchQuery])

  if (pinnedMessages.length === 0) return null

  const clampedIndex = activeIndex % pinnedMessages.length
  const current = pinnedMessages[clampedIndex]!
  const preview = formatChatPreview(current.content, current.attachment, t)

  return (
    <div ref={rootRef} className="relative z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-[#192740] dark:bg-[#0b1424]">
      <div className="flex items-center gap-2 px-3 py-1.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200">
          <ChatActionIcon className="size-3.5" name="pin" />
        </span>

        <button
          className="min-w-0 flex-1 text-left transition hover:opacity-85"
          onClick={() => {
            onJumpToMessage(current.id)
            if (pinnedMessages.length > 1) {
              setActiveIndex((idx) => (idx + 1) % pinnedMessages.length)
            }
          }}
          type="button"
        >
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#052659] dark:text-white">
            <span className="shrink-0 whitespace-nowrap">{t('chat.pin.bannerTitle')}</span>
            {pinnedMessages.length > 1 && (
              <span className="shrink-0 rounded-full bg-palette-100 px-1.5 py-0.2 text-[10px] text-palette-900 dark:bg-palette-900/70 dark:text-palette-200">
                {clampedIndex + 1}/{pinnedMessages.length}
              </span>
            )}
            <span className="hidden truncate font-semibold text-slate-500 sm:inline dark:text-white/60">
              · {current.pinnedBy
                ? t('chat.pin.pinnedBy', { name: current.pinnedBy.fullName })
                : current.sender.fullName}
            </span>
          </p>
          <p className="truncate text-xs text-slate-700 dark:text-white/85">{preview}</p>
        </button>

        <button
          aria-expanded={isDropdownOpen}
          aria-label={t('chat.pin.listToggle')}
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-palette-900 transition hover:border-palette-500/60 hover:bg-palette-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:border-palette-500/60 dark:hover:bg-[#172642]"
          onClick={() => setIsDropdownOpen((open) => !open)}
          title={t('chat.pin.listToggle')}
          type="button"
        >
          <span className="hidden sm:inline">{t('chat.pin.listToggle')}</span>
          <span>({pinnedMessages.length})</span>
          <ChatActionIcon
            className={`size-3.5 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
            name="chevronDown"
          />
        </button>
      </div>

      {isDropdownOpen && (
        <div className="absolute inset-x-0 top-full z-30 border-b border-slate-200 bg-white px-3 py-2.5 shadow-xl dark:border-[#192740] dark:bg-[#0b1424]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#052659] dark:text-white">
              {t('chat.pin.listToggle')} ({pinnedMessages.length})
            </p>
            <button
              aria-label={t('chat.pinned.closeAria')}
              className="grid size-7 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 dark:text-white/60 dark:hover:bg-white/10"
              onClick={() => setIsDropdownOpen(false)}
              title={t('chat.pinned.closeTitle')}
              type="button"
            >
              <ChatActionIcon className="size-3.5" name="close" />
            </button>
          </div>

          <label className="relative mb-2 block">
            <span className="pointer-events-none absolute inset-y-0 left-2.5 flex items-center text-slate-400 dark:text-white/45">
              <ChatActionIcon className="size-3.5" name="search" />
            </span>
            <input
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-8 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-palette-900 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:placeholder:text-white/45 dark:focus:border-palette-500"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t('chat.pin.searchPlaceholder')}
              type="search"
              value={searchQuery}
            />
          </label>

          <div className="auto-hide-scrollbar max-h-64 space-y-1.5 overflow-y-auto">
            {filteredPins.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500 dark:text-white/50">
                {t('chat.pin.noMatches')}
              </p>
            ) : (
              filteredPins.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-2.5 py-2 transition hover:border-palette-500/60 hover:bg-palette-50/80 dark:border-[#213352] dark:bg-[#111d33] dark:hover:border-palette-500/50 dark:hover:bg-[#142139]"
                >
                  <button
                    className="min-w-0 flex-1 text-left"
                    onClick={() => {
                      onJumpToMessage(item.id)
                      setIsDropdownOpen(false)
                    }}
                    type="button"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-extrabold text-[#052659] dark:text-white">
                        {item.sender.fullName}
                      </span>
                      {item.pinnedBy && (
                        <span className="hidden truncate text-[10px] text-slate-500 sm:inline dark:text-white/55">
                          · {t('chat.pin.pinnedBy', { name: item.pinnedBy.fullName })}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-700 dark:text-white/80">
                      {formatChatPreview(item.content, item.attachment, t)}
                    </p>
                  </button>

                  {canManagePins && (
                    <button
                      aria-label={`${t('chat.pin.unpinAction')}: ${item.content.slice(0, 24)}`}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-[#1d3052] dark:bg-[#0b1424] dark:text-white/75 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                      onClick={() => void onUnpin(item.id)}
                      type="button"
                    >
                      <ChatActionIcon className="size-3" name="pinOff" />
                      <span>{t('chat.pin.unpinAction')}</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
