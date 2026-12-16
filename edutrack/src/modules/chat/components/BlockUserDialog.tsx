import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { ChatUserSummary } from '@/modules/chat/models/chat.types'

interface BlockUserDialogProps {
  user: ChatUserSummary
  isSaving: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function BlockUserDialog({ user, isSaving, onCancel, onConfirm }: BlockUserDialogProps) {
  const { t } = useTranslation()
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm" onMouseDown={onCancel} role="presentation">
      <section aria-labelledby="block-user-title" aria-modal="true" className="content-card w-full max-w-md p-5 sm:p-6" onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <h2 className="text-lg font-bold text-palette-950 dark:text-white" id="block-user-title">
          {t('chat.blockDialog.title', { name: user.fullName })}
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
          {t('chat.blockDialog.desc1')}
        </p>
        <p className="mt-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
          {t('chat.blockDialog.desc2')}
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:bg-[#172642]" disabled={isSaving} onClick={onCancel} type="button">{t('chat.common.cancel')}</button>
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50" disabled={isSaving} onClick={onConfirm} type="button">{isSaving ? t('chat.blockDialog.blocking') : t('chat.blockDialog.confirm')}</button>
        </div>
      </section>
    </div>
  )
}
