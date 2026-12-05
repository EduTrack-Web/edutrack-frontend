import { Link } from 'react-router-dom'
import type { ChatMessageAttachment } from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { Icon } from '@/shared/components/Icon'

interface ChatMessageContentProps {
  content: string
  attachment?: ChatMessageAttachment
  isOwnMessage?: boolean
}

const SHARED_EVENT_PATH_REGEX = /(?:https?:\/\/[^\s]+)?(\/calendar\/shared\/([A-Za-z0-9_-]+))/

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const getFileBadge = (fileName: string): string => {
  const dotIdx = fileName.lastIndexOf('.')
  const ext = dotIdx >= 0 ? fileName.slice(dotIdx + 1).toUpperCase() : 'FILE'
  return ext.slice(0, 4) || 'FILE'
}

export function ChatMessageContent({
  content,
  attachment,
  isOwnMessage = false,
}: ChatMessageContentProps) {
  const match = content.match(SHARED_EVENT_PATH_REGEX)
  const sharePath = match?.[1]
  const textWithoutLink = match ? content.replace(match[0], '').trim() : content

  return (
    <div className="space-y-2">
      {textWithoutLink && (
        <p className="whitespace-pre-wrap break-words text-sm leading-6">{textWithoutLink}</p>
      )}

      {attachment && (
        attachment.kind === 'image' ? (
          <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/15">
            <a
              href={chatApi.getAttachmentUrl(attachment.id)}
              rel="noopener noreferrer"
              target="_blank"
            >
              <img
                alt={attachment.originalName}
                className="max-h-64 w-full object-cover"
                loading="lazy"
                src={chatApi.getAttachmentUrl(attachment.id)}
              />
            </a>
            <div
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] ${isOwnMessage
                  ? 'bg-black/20 text-white/90'
                  : 'bg-slate-50 text-slate-600 dark:bg-white/5 dark:text-slate-300'
                }`}
            >
              <span className="truncate">{attachment.originalName}</span>
              <a
                className="shrink-0 font-bold underline-offset-2 hover:underline"
                download={attachment.originalName}
                href={chatApi.getAttachmentUrl(attachment.id, true)}
              >
                Tải về
              </a>
            </div>
          </div>
        ) : (
          <a
            className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition ${isOwnMessage
                ? 'border-white/25 bg-white/15 text-white hover:bg-white/25'
                : 'border-palette-200/80 bg-palette-50/70 text-slate-900 hover:bg-palette-100/70 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10'
              }`}
            download={attachment.originalName}
            href={chatApi.getAttachmentUrl(attachment.id, true)}
          >
            <span
              className={`grid h-9 min-w-9 shrink-0 place-items-center rounded-lg px-1.5 text-[10px] font-black tracking-wide ${isOwnMessage
                  ? 'bg-white/20 text-white'
                  : 'bg-blue-600 text-white'
                }`}
            >
              {getFileBadge(attachment.originalName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold">{attachment.originalName}</p>
              <p
                className={`text-[11px] ${isOwnMessage ? 'text-white/80' : 'text-slate-500 dark:text-slate-300'
                  }`}
              >
                {formatFileSize(attachment.sizeBytes)} • Nhấn để tải xuống
              </p>
            </div>
          </a>
        )
      )}

      {match && sharePath && (
        <Link
          className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition ${isOwnMessage
              ? 'border-white/25 bg-white/15 text-white hover:bg-white/25'
              : 'border-blue-200 bg-blue-50/70 text-slate-900 hover:bg-blue-100/70 dark:border-blue-800/50 dark:bg-blue-950/40 dark:text-white dark:hover:bg-blue-950/60'
            }`}
          to={sharePath}
        >
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-lg ${isOwnMessage ? 'bg-white/20 text-white' : 'bg-blue-600 text-white'
              }`}
          >
            <Icon className="size-4" name="calendar" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold">Sự kiện được chia sẻ</p>
            <p
              className={`truncate text-[11px] ${isOwnMessage ? 'text-white/80' : 'text-blue-700 dark:text-blue-300'
                }`}
            >
              Nhấn để mở sự kiện &amp; xin tham gia →
            </p>
          </div>
        </Link>
      )}
    </div>
  )
}
