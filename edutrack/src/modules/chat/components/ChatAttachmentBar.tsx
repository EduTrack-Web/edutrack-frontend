import { useRef } from 'react'

import {
  CHAT_ATTACHMENT_ACCEPT,
  CHAT_ATTACHMENT_MAX_COUNT,
  CHAT_ATTACHMENT_MAX_TOTAL_BYTES,
} from '@/modules/chat/models/chatMessageValidation'
import type { ChatAttachmentDraftItem } from '@/modules/chat/viewmodels/useChatAttachmentDraft'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface ChatAttachmentButtonProps {
  disabled?: boolean
  onSelectFiles: (files: FileList | null) => boolean
}

export function ChatAttachmentButton({ disabled = false, onSelectFiles }: ChatAttachmentButtonProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <input
        accept={CHAT_ATTACHMENT_ACCEPT}
        aria-label={t('chat.attachment.selectAria')}
        className="hidden"
        disabled={disabled}
        multiple
        onChange={(event) => {
          onSelectFiles(event.target.files)
          event.target.value = ''
        }}
        ref={inputRef}
        type="file"
      />
      <button
        aria-label={t('chat.attachment.attachAria')}
        className="grid size-11 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:opacity-45 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        title={t('chat.attachment.attachTitle')}
        type="button"
      >
        <Icon className="size-4.5" name="link" />
      </button>
    </>
  )
}

interface ChatAttachmentPreviewProps {
  previews: ChatAttachmentDraftItem[]
  totalBytes: number
  attachmentError: string | null
  disabled?: boolean
  onRemove: (index: number) => void
  onClearAll: () => void
}

export function ChatAttachmentPreview({
  previews,
  totalBytes,
  attachmentError,
  disabled = false,
  onRemove,
  onClearAll,
}: ChatAttachmentPreviewProps) {
  const { t } = useTranslation()
  if (previews.length === 0 && !attachmentError) return null

  return (
    <div className="mb-2 space-y-1.5">
      {previews.length > 0 && (
        <div className="rounded-xl border border-palette-200/80 bg-white/90 p-2 shadow-2xs dark:border-white/12 dark:bg-white/[0.04]">
          <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t('chat.attachment.summary', {
                count: previews.length,
                max: CHAT_ATTACHMENT_MAX_COUNT,
                total: formatFileSize(totalBytes),
                maxTotal: formatFileSize(CHAT_ATTACHMENT_MAX_TOTAL_BYTES),
              })}
            </span>
            <button
              className="text-[11px] font-bold text-rose-600 transition hover:underline disabled:opacity-50 dark:text-rose-300"
              disabled={disabled}
              onClick={onClearAll}
              type="button"
            >
              {t('chat.attachment.clearAll')}
            </button>
          </div>

          <div className="gcal-scrollbar grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
            {previews.map((item, index) => (
              <div
                className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 p-1.5 dark:border-white/10 dark:bg-[#0b1526]"
                key={item.key}
              >
                {item.previewUrl ? (
                  <img
                    alt={item.file.name}
                    className="size-10 shrink-0 rounded-md object-cover"
                    src={item.previewUrl}
                  />
                ) : (
                  <span className="grid size-10 shrink-0 place-items-center rounded-md bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200">
                    <Icon className="size-4" name="notes" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-palette-950 dark:text-white">
                    {item.file.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-300">
                    {formatFileSize(item.file.size)}
                  </p>
                </div>
                <button
                  aria-label={t('chat.attachment.removeFileAria', { name: item.file.name })}
                  className="grid size-8 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-200/80 hover:text-slate-800 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                  disabled={disabled}
                  onClick={() => onRemove(index)}
                  type="button"
                >
                  <Icon className="size-3.5" name="close" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {attachmentError && (
        <p className="px-1 text-[11px] font-semibold text-red-600 dark:text-red-300">
          {attachmentError}
        </p>
      )}
    </div>
  )
}
