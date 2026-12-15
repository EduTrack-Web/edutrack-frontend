import { useRef } from 'react'
import { Icon } from '@/shared/components/Icon'
import { CHAT_ATTACHMENT_ACCEPT } from '@/modules/chat/models/chatMessageValidation'

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface ChatAttachmentButtonProps {
  disabled?: boolean
  onSelectFile: (file: File | null) => boolean
}

export function ChatAttachmentButton({ disabled = false, onSelectFile }: ChatAttachmentButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <input
        accept={CHAT_ATTACHMENT_ACCEPT}
        aria-label="Chọn tệp đính kèm"
        className="hidden"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null
          onSelectFile(file)
          event.target.value = ''
        }}
        ref={inputRef}
        type="file"
      />
      <button
        aria-label="Đính kèm tệp"
        className="grid size-11 shrink-0 place-items-center rounded-full text-slate-600 transition hover:bg-palette-100/70 hover:text-palette-900 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        title="Đính kèm ảnh, PDF, DOCX hoặc PPTX (tối đa 25MB)"
        type="button"
      >
        <Icon className="size-4.5" name="link" />
      </button>
    </>
  )
}

interface ChatAttachmentPreviewProps {
  selectedFile: File | null
  previewUrl: string | null
  attachmentError: string | null
  disabled?: boolean
  onClear: () => void
}

export function ChatAttachmentPreview({
  selectedFile,
  previewUrl,
  attachmentError,
  disabled = false,
  onClear,
}: ChatAttachmentPreviewProps) {
  if (!selectedFile && !attachmentError) return null

  return (
    <div className="mb-2 space-y-1.5">
      {selectedFile && (
        <div className="flex items-center gap-2.5 rounded-xl border border-palette-200/80 bg-white/90 p-2 shadow-2xs dark:border-white/15 dark:bg-white/10">
          {previewUrl ? (
            <img
              alt={selectedFile.name}
              className="size-12 shrink-0 rounded-lg object-cover"
              src={previewUrl}
            />
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200">
              <Icon className="size-4.5" name="notes" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-palette-950 dark:text-white">
              {selectedFile.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-300">
              {formatFileSize(selectedFile.size)}
            </p>
          </div>
          <button
            aria-label="Hủy tệp đính kèm"
            className="grid size-8 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            disabled={disabled}
            onClick={onClear}
            type="button"
          >
            <Icon className="size-4" name="close" />
          </button>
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
