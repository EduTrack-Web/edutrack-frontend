import type { ReactNode } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface NoteConfirmDialogProps {
  confirmLabel: string
  description: string
  icon: ReactNode
  isBusy: boolean
  onCancel: () => void
  onConfirm: () => void
  title: string
}

export function NoteConfirmDialog({
  confirmLabel,
  description,
  icon,
  isBusy,
  onCancel,
  onConfirm,
  title,
}: NoteConfirmDialogProps) {
  const { t } = useTranslation()

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-palette-900/50 p-4 backdrop-blur-sm" role="presentation" onMouseDown={() => { if (!isBusy) onCancel() }}>
      <section aria-describedby="note-confirm-description" aria-labelledby="note-confirm-title" aria-modal="true" className="content-card w-full max-w-md p-5 sm:p-6" onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:text-rose-300">{icon}</span>
        <h2 className="mt-4 text-center text-lg font-bold text-palette-900 dark:text-white" id="note-confirm-title">{title}</h2>
        <p className="mt-2 text-center text-sm leading-6 text-slate-600 dark:text-slate-300" id="note-confirm-description">{description}</p>
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10" disabled={isBusy} onClick={onCancel} type="button">{t('notes.confirm.cancel')}</button>
          <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60" disabled={isBusy} onClick={onConfirm} type="button">
            {icon}
            {isBusy ? t('notes.confirm.processing') : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
