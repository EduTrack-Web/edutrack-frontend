import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatImage } from '@/modules/chat/components/ChatImage'
import type { ChatArchiveResponse, ChatPinnedMessageItem } from '@/modules/chat/models/chat.types'
import { formatFileSize, getFileBadge } from '@/modules/chat/models/chatAttachmentDisplay'
import { formatChatPreview } from '@/modules/chat/models/chatMessagePreview'
import { chatApi } from '@/modules/chat/services/chatApi'
import { useChatImageViewer } from '@/modules/chat/viewmodels/chatImageViewerContext'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

type ArchiveSectionName = 'pinned' | 'images' | 'files' | 'links'

const PREVIEW_COUNT: Record<'images' | 'files', number> = { images: 9, files: 5 }

interface ChatArchivePanelProps {
  archive: ChatArchiveResponse
  pinnedMessages: ChatPinnedMessageItem[]
  isLoading: boolean
  canManagePins: boolean
  onJumpToMessage: (messageId: string) => void
  onUnpin: (messageId: string) => Promise<void>
}

export function ChatArchivePanel({
  archive,
  pinnedMessages,
  isLoading,
  canManagePins,
  onJumpToMessage,
  onUnpin,
}: ChatArchivePanelProps) {
  const { t } = useTranslation()
  const openImage = useChatImageViewer()
  const [openSection, setOpenSection] = useState<ArchiveSectionName | null>(null)
  const [isShowingAll, setIsShowingAll] = useState(false)

  const sectionProps = (name: ArchiveSectionName) => ({
    isLoading,
    isOpen: openSection === name,
    onToggle: () => {
      setOpenSection((current) => (current === name ? null : name))
      setIsShowingAll(false)
    },
  })
  const visible = <T,>(items: T[], name: 'images' | 'files'): T[] =>
    isShowingAll ? items : items.slice(0, PREVIEW_COUNT[name])
  const showAllButton = (total: number, name: 'images' | 'files') => total > PREVIEW_COUNT[name] && (
    <button
      className="min-h-9 w-full rounded-xl text-xs font-bold text-palette-900 transition hover:bg-slate-100/80 dark:text-palette-200 dark:hover:bg-white/6"
      onClick={() => setIsShowingAll((current) => !current)}
      type="button"
    >
      {isShowingAll ? t('chat.archive.showLess') : t('chat.archive.showAll', { count: total })}
    </button>
  )

  return (
    <div className="divide-y divide-slate-200/75 dark:divide-[#192740]">
      <ArchiveSection count={pinnedMessages.length} icon="pin" label={t('chat.archive.tabPinned')} {...sectionProps('pinned')}>
        {pinnedMessages.map((item) => {
          const preview = formatChatPreview(item.content, item.attachment, t)
          return (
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
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-white/75">{preview}</p>
              </button>
              {canManagePins && (
                <button
                  aria-label={`${t('chat.pin.unpinAction')}: ${preview.slice(0, 24)}`}
                  className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:text-white/60 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                  onClick={() => void onUnpin(item.id)}
                  title={t('chat.pin.unpinAction')}
                  type="button"
                >
                  <ChatActionIcon className="size-3.5" name="pinOff" />
                </button>
              )}
            </div>
          )
        })}
      </ArchiveSection>

      <ArchiveSection count={archive.images.length} icon="image" label={t('chat.archive.images')} {...sectionProps('images')}>
        <div className="grid grid-cols-3 gap-1.5">
          {visible(archive.images, 'images').map(({ attachment }) => (
            <div className="aspect-square overflow-hidden rounded-xl bg-slate-100 dark:bg-[#111d33]" key={attachment.id}>
              <ChatImage
                alt={attachment.originalName}
                frameClassName="relative block size-full"
                imageClassName="size-full object-cover transition hover:opacity-90"
                onOpen={() => openImage(attachment)}
                url={chatApi.getAttachmentUrl(attachment.id)}
              />
            </div>
          ))}
        </div>
        {showAllButton(archive.images.length, 'images')}
      </ArchiveSection>

      <ArchiveSection count={archive.files.length} icon="file" label={t('chat.archive.files')} {...sectionProps('files')}>
        {visible(archive.files, 'files').map(({ attachment, sender }) => (
          <a
            className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-2.5 py-2 transition hover:bg-slate-100 dark:bg-[#111d33] dark:hover:bg-[#172642]"
            download={attachment.originalName}
            href={chatApi.getAttachmentUrl(attachment.id, true)}
            key={attachment.id}
            title={`${t('chat.content.download')}: ${attachment.originalName}`}
          >
            <span className="grid h-8 min-w-8 shrink-0 place-items-center rounded-lg bg-palette-900 px-1 text-[9px] font-black text-white dark:ring-1 dark:ring-palette-500/40">
              {getFileBadge(attachment.originalName)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-bold text-[#052659] dark:text-white">{attachment.originalName}</span>
              <span className="block truncate text-[10px] text-slate-500 dark:text-white/55">
                {formatFileSize(attachment.sizeBytes)} · {sender.fullName}
              </span>
            </span>
          </a>
        ))}
        {showAllButton(archive.files.length, 'files')}
      </ArchiveSection>

      <ArchiveSection count={archive.links.length} icon="link" label={t('chat.archive.links')} {...sectionProps('links')}>
        {archive.links.map((entry, idx) => (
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
        ))}
      </ArchiveSection>
    </div>
  )
}

function ArchiveSection({
  icon,
  label,
  count,
  isOpen,
  isLoading,
  onToggle,
  children,
}: {
  icon: 'pin' | 'image' | 'file' | 'link'
  label: string
  count: number
  isOpen: boolean
  isLoading: boolean
  onToggle: () => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <section className="py-1">
      <button
        aria-expanded={isOpen}
        className="flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-1.5 py-2 text-left transition hover:bg-slate-100/80 dark:hover:bg-white/6"
        onClick={onToggle}
        type="button"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <ChatActionIcon className="size-4 shrink-0 text-slate-600 dark:text-white/75" name={icon} />
          <span className="truncate text-xs font-bold text-[#052659] dark:text-white">{label} ({count})</span>
        </span>
        <ChatActionIcon
          className="size-4 shrink-0 text-slate-400 dark:text-white/50"
          name={isOpen ? 'chevronDown' : 'chevronRight'}
        />
      </button>

      {isOpen && (
        <div className="mt-1 space-y-1.5 pb-2">
          {isLoading ? (
            <div className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />
          ) : count === 0 ? (
            <p className="py-3 text-center text-xs text-slate-500 dark:text-white/50">{t('chat.archive.empty')}</p>
          ) : children}
        </div>
      )}
    </section>
  )
}
