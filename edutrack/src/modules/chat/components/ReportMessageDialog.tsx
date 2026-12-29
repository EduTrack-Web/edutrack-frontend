import { useRef } from 'react'
import { createPortal } from 'react-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { ChatReportReasonCategory } from '@/modules/chat/models/chat.types'
import {
  type ReportMessageTarget,
  useReportMessageViewModel,
} from '@/modules/chat/viewmodels/useReportMessageViewModel'
import { Icon } from '@/shared/components/Icon'
import { useTopLayer } from '@/shared/viewmodels/useTopLayer'

interface ReportMessageDialogProps {
  target: ReportMessageTarget | null
  onClose: () => void
}

const reasonOptions: ReadonlyArray<{
  value: ChatReportReasonCategory
  labelKey:
    | 'chat.report.reason.spam'
    | 'chat.report.reason.harassment'
    | 'chat.report.reason.inappropriate'
    | 'chat.report.reason.other'
}> = [
  { value: 'spam', labelKey: 'chat.report.reason.spam' },
  { value: 'harassment', labelKey: 'chat.report.reason.harassment' },
  { value: 'inappropriate', labelKey: 'chat.report.reason.inappropriate' },
  { value: 'other', labelKey: 'chat.report.reason.other' },
]

const TITLE_KEYS = {
  group_message: 'chat.report.title',
  direct_message: 'chat.report.title',
  user: 'chat.report.userTitle',
  group: 'chat.report.groupTitle',
} as const

export function ReportMessageDialog({ target, onClose }: ReportMessageDialogProps) {
  return target && <ReportDialogBody onClose={onClose} target={target} />
}

function ReportDialogBody({ target, onClose }: { target: ReportMessageTarget; onClose: () => void }) {
  const { t } = useTranslation()
  const vm = useReportMessageViewModel(target, onClose)
  const dialogRef = useRef<HTMLDivElement>(null)
  useTopLayer(dialogRef, vm.handleClose)

  return createPortal(
    <div
      aria-labelledby="report-message-title"
      aria-modal="true"
      className="fixed inset-0 z-[98] flex items-center justify-center bg-black/55 p-4 outline-none backdrop-blur-xs"
      onMouseDown={(event) => event.stopPropagation()}
      ref={dialogRef}
      role="dialog"
      tabIndex={-1}
    >
      <form
        className="glass-panel max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6"
        noValidate
        onSubmit={(event) => void vm.handleSubmit(event)}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              className="text-lg font-bold text-[#052659] dark:text-white"
              id="report-message-title"
            >
              {t(TITLE_KEYS[target.targetType])}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-white/60">
              {'messageId' in target && `${t('chat.report.senderLabel')} `}
              <span className="font-semibold">{'messageId' in target ? target.senderName : target.name}</span>
            </p>
          </div>
          <button
            aria-label={t('chat.report.closeAria')}
            className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-slate-500 hover:bg-palette-50 dark:text-white/70 dark:hover:bg-white/10"
            disabled={vm.isSubmitting}
            onClick={vm.handleClose}
            type="button"
          >
            <Icon className="size-5" name="close" />
          </button>
        </div>

        {'messageId' in target && (
          <blockquote className="mt-3 line-clamp-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-[#213352] dark:bg-[#111d33] dark:text-white/80">
            {target.contentPreview}
          </blockquote>
        )}

        <div className="mt-4 space-y-3">
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold text-[#052659] dark:text-white">
              {t('chat.report.reasonLabel')}
            </legend>
            {reasonOptions.map((option) => (
              <label
                key={option.value}
                className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-2xl border border-slate-200 px-3 py-2 text-sm text-slate-900 hover:bg-palette-50/70 dark:border-[#213352] dark:text-white dark:hover:bg-white/5"
              >
                <input
                  checked={vm.reasonCategory === option.value}
                  className="size-4 accent-palette-900 dark:accent-palette-200"
                  name="reasonCategory"
                  onChange={() => vm.handleReasonChange(option.value)}
                  type="radio"
                  value={option.value}
                />
                <span>{t(option.labelKey)}</span>
              </label>
            ))}
          </fieldset>

          <div className="space-y-1.5">
            <label
              className="block text-sm font-semibold text-[#052659] dark:text-white"
              htmlFor="report-message-description"
            >
              {t('chat.report.detailsLabel')}{' '}
              {vm.reasonCategory === 'other' ? <span className="text-rose-500">*</span> : t('chat.report.optionalHint')}
            </label>
            <textarea
              aria-describedby={vm.descriptionError ? 'report-message-description-error' : undefined}
              aria-invalid={Boolean(vm.descriptionError)}
              className={`min-h-24 w-full rounded-2xl border bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition dark:bg-[#111d33] dark:text-white ${
                vm.descriptionError
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/25'
                  : 'border-slate-200 focus:border-palette-900 focus:ring-2 focus:ring-palette-200/70 dark:border-[#213352] dark:focus:border-palette-500'
              }`}
              id="report-message-description"
              maxLength={500}
              onChange={(event) => vm.handleDescriptionChange(event.target.value)}
              placeholder={t('chat.report.detailsPlaceholder')}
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

        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:bg-white/10"
            disabled={vm.isSubmitting}
            onClick={vm.handleClose}
            type="button"
          >
            {t('chat.common.cancel')}
          </button>
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
            disabled={vm.isSubmitting}
            type="submit"
          >
            {vm.isSubmitting ? t('chat.report.sending') : t('chat.report.submit')}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  )
}
