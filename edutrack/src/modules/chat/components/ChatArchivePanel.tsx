import { useState } from 'react'
import { Link } from 'react-router-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import type { ChatArchiveResponse, ChatPinnedMessageItem } from '@/modules/chat/models/chat.types'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface ChatArchivePanelProps {
  archive: ChatArchiveResponse
  pinnedMessages: ChatPinnedMessageItem[]
  isLoading: boolean
  canManagePins: boolean
  onJumpToMessage: (messageId: string) => void
  onUnpin: (messageId: string) => Promise<void>
  defaultOpenSection?: 'pinned' | 'links' | null
}

export function ChatArchivePanel({
  archive,
  pinnedMessages,
  isLoading,
  canManagePins,
  onJumpToMessage,
  onUnpin,
  defaultOpenSection = null,
}: ChatArchivePanelProps) {
  const { t } = useTranslation()
  const [openSection, setOpenSection] = useState<'pinned' | 'links' | null>(defaultOpenSection)

  const toggleSection = (section: 'pinned' | 'links') => {
    setOpenSection((current) => (current === section ? null : section))
  }

  return (
    <div className="divide-y divide-slate-200/75 dark:divide-[#192740]">
      <section className="py-1">
        <button
          aria-expanded={openSection === 'pinned'}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-1.5 py-2 text-left transition hover:bg-slate-100/80 dark:hover:bg-white/6"
          onClick={() => toggleSection('pinned')}
          type="button"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <ChatActionIcon className="size-4 shrink-0 text-slate-600 dark:text-white/75" name="pin" />
            <span className="truncate text-xs font-bold text-[#052659] dark:text-white">
              {t('chat.archive.tabPinned')} ({pinnedMessages.length})
            </span>
          </span>
          <ChatActionIcon
            className="size-4 shrink-0 text-slate-400 dark:text-white/50"
            name={openSection === 'pinned' ? 'chevronDown' : 'chevronRight'}
          />
        </button>

        {openSection === 'pinned' && (
          <div className="mt-1 space-y-1.5 pb-2">
            {isLoading ? (
              <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />
            ) : pinnedMessages.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-500 dark:text-white/50">{t('chat.archive.empty')}</p>
            ) : (
              pinnedMessages.map((item) => (
                <div
                  className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-2 dark:bg-[#111d33]"
                  key={item.id}
                >
                  <button
                    className="min-w-0 flex-1 text-left"
                    onClick={() => onJumpToMessage(item.id)}
                    type="button"
                  >
                    <p className="truncate text-xs font-extrabold text-[#052659] dark:text-white">{item.sender.fullName}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-white/75">
                      {item.content.trim()}
                    </p>
                  </button>
                  {canManagePins && (
                    <button
                      aria-label={`${t('chat.pin.unpinAction')}: ${item.content.slice(0, 24)}`}
                      className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:text-white/60 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                      onClick={() => void onUnpin(item.id)}
                      title={t('chat.pin.unpinAction')}
                      type="button"
                    >
                      <ChatActionIcon className="size-3.5" name="pinOff" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </section>

      <section className="py-1">
        <button
          aria-expanded={openSection === 'links'}
          className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-1.5 py-2 text-left transition hover:bg-slate-100/80 dark:hover:bg-white/6"
          onClick={() => toggleSection('links')}
          type="button"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <ChatActionIcon className="size-4 shrink-0 text-slate-600 dark:text-white/75" name="link" />
            <span className="truncate text-xs font-bold text-[#052659] dark:text-white">
              {t('chat.archive.links')} ({archive.links.length})
            </span>
          </span>
          <ChatActionIcon
            className="size-4 shrink-0 text-slate-400 dark:text-white/50"
            name={openSection === 'links' ? 'chevronDown' : 'chevronRight'}
          />
        </button>

        {openSection === 'links' && (
          <div className="mt-1 space-y-1.5 pb-2">
            {isLoading ? (
              <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />
            ) : archive.links.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-500 dark:text-white/50">{t('chat.archive.empty')}</p>
            ) : (
              archive.links.map((entry, idx) => (
                <div
                  className="rounded-xl bg-slate-50 px-2.5 py-2 dark:bg-[#111d33]"
                  key={`${entry.messageId}-${idx}`}
                >
                  {entry.isSharedEvent ? (
                    <Link
                      className="block truncate text-xs font-bold text-palette-900 hover:underline dark:text-palette-200"
                      to={entry.url.replace(/^https?:\/\/[^/]+/, '')}
                    >
                      📅 {entry.url}
                    </Link>
                  ) : (
                    <a
                      className="block truncate text-xs font-bold text-palette-900 hover:underline dark:text-palette-200"
                      href={entry.url}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {entry.url}
                    </a>
                  )}
                  <p className="mt-0.5 text-[10px] text-slate-500 dark:text-white/55">{entry.sender.fullName}</p>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  )
}
