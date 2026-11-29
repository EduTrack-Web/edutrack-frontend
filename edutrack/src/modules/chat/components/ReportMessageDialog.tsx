import type { ChatReportReasonCategory } from '@/modules/chat/models/chat.types'
import {
  type ReportMessageTarget,
  useReportMessageViewModel,
} from '@/modules/chat/viewmodels/useReportMessageViewModel'
import { Icon } from '@/shared/components/Icon'

interface ReportMessageDialogProps {
  target: ReportMessageTarget | null
  onClose: () => void
}

const reasonOptions: ReadonlyArray<{ value: ChatReportReasonCategory; label: string }> = [
  { value: 'spam', label: 'Spam hoặc quảng cáo rác' },
  { value: 'harassment', label: 'Quấy rối, xúc phạm hoặc công kích' },
  { value: 'inappropriate', label: 'Nội dung phản cảm / không phù hợp' },
  { value: 'other', label: 'Lý do khác' },
]

export function ReportMessageDialog({ target, onClose }: ReportMessageDialogProps) {
  const vm = useReportMessageViewModel(target, onClose)

  if (!target) return null

  return (
    <div
      aria-labelledby="report-message-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs"
      role="dialog"
    >
      <form
        className="glass-panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6"
        noValidate
        onSubmit={(event) => void vm.handleSubmit(event)}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id="report-message-title"
            >
              Báo cáo tin nhắn vi phạm
            </h3>
            <p className="mt-1 text-xs text-palette-950/70 dark:text-palette-100/75">
              Người gửi: <span className="font-semibold">{target.senderName}</span>
            </p>
          </div>
          <button
            aria-label="Đóng hộp thoại báo cáo"
            className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-palette-950/70 hover:bg-palette-950/10 dark:text-palette-100/80 dark:hover:bg-white/10"
            disabled={vm.isSubmitting}
            onClick={vm.handleClose}
            type="button"
          >
            <Icon className="size-5" name="close" />
          </button>
        </div>

        <blockquote className="mt-3 line-clamp-3 rounded-2xl border border-palette-950/10 bg-palette-950/5 p-3 text-xs text-palette-950/80 dark:border-white/10 dark:bg-white/5 dark:text-palette-100/80">
          {target.contentPreview}
        </blockquote>

        <div className="mt-4 space-y-3">
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-palette-950 dark:text-white">
              Lý do báo cáo
            </legend>
            {reasonOptions.map((option) => (
              <label
                key={option.value}
                className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-2xl border border-palette-950/10 px-3 py-2 text-sm text-palette-950 hover:bg-palette-950/5 dark:border-white/10 dark:text-white dark:hover:bg-white/5"
              >
                <input
                  checked={vm.reasonCategory === option.value}
                  className="size-4 accent-palette-900 dark:accent-palette-400"
                  name="reasonCategory"
                  onChange={() => vm.handleReasonChange(option.value)}
                  type="radio"
                  value={option.value}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </fieldset>

          <div className="space-y-1.5">
            <label
              className="block text-sm font-semibold text-palette-950 dark:text-white"
              htmlFor="report-message-description"
            >
              Mô tả thêm{' '}
              {vm.reasonCategory === 'other' ? <span className="text-rose-500">*</span> : '(tùy chọn)'}
            </label>
            <textarea
              aria-describedby={vm.descriptionError ? 'report-message-description-error' : undefined}
              aria-invalid={Boolean(vm.descriptionError)}
              className={`min-h-24 w-full rounded-2xl border bg-white/80 px-3.5 py-2.5 text-sm text-palette-950 outline-none transition dark:bg-palette-950/60 dark:text-white ${
                vm.descriptionError
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/25'
                  : 'border-palette-950/15 focus:border-palette-600 focus:ring-2 focus:ring-palette-400/30 dark:border-white/15'
              }`}
              id="report-message-description"
              maxLength={500}
              onChange={(event) => vm.handleDescriptionChange(event.target.value)}
              placeholder="Mô tả ngắn gọn vấn đề bạn gặp phải..."
              value={vm.description}
            />
            {vm.descriptionError && (
              <p
                className="text-xs font-medium text-rose-600 dark:text-rose-400"
                id="report-message-description-error"
              >
                {vm.descriptionError}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            className="min-h-11 rounded-2xl border border-palette-950/15 px-4 py-2 text-sm font-semibold text-palette-950 hover:bg-palette-950/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            disabled={vm.isSubmitting}
            onClick={vm.handleClose}
            type="button"
          >
            Hủy
          </button>
          <button
            className="min-h-11 rounded-2xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            disabled={vm.isSubmitting}
            type="submit"
          >
            {vm.isSubmitting ? 'Đang gửi...' : 'Gửi báo cáo'}
          </button>
        </div>
      </form>
    </div>
  )
}
