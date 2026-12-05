import type { ReactNode } from 'react'
import { Icon } from '../../../../shared/components/Icon'
import type { IconName } from '../../../../shared/components/Icon'

interface CalendarConfirmDialogProps {
  isOpen: boolean
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel: string
  iconName?: IconName
  tone?: 'danger' | 'primary'
  isSubmitting?: boolean
  zIndexClass?: string
  onCancel: () => void
  onConfirm: () => void
}

export function CalendarConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel,
  iconName = 'trash',
  tone = 'danger',
  isSubmitting = false,
  zIndexClass = 'z-70',
  onCancel,
  onConfirm,
}: CalendarConfirmDialogProps) {
  if (!isOpen) return null

  const iconToneClass =
    tone === 'danger'
      ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
      : 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400'

  const confirmToneClass =
    tone === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700'
      : 'bg-blue-600 hover:bg-blue-700'

  return (
    <div
      aria-modal="true"
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-2xs`}
      onClick={() => {
        if (!isSubmitting) onCancel()
      }}
      role="dialog"
    >
      <div
        className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-white/10 dark:bg-[#021024]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className={`grid size-10 shrink-0 place-items-center rounded-xl ${iconToneClass}`}>
            <Icon className="size-5" name={iconName} />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h4>
            <div className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {description}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-2 dark:border-white/10">
          <button
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
          >
            {cancelLabel}
          </button>
          <button
            className={`rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors disabled:opacity-50 ${confirmToneClass}`}
            disabled={isSubmitting}
            onClick={onConfirm}
            type="button"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
