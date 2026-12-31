import { useRef } from 'react'

import type { ClearHistoryTarget } from '@/modules/chat/models/clearHistoryTarget'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useTopLayer } from '@/shared/viewmodels/useTopLayer'

interface ClearHistoryDialogProps {
  target: ClearHistoryTarget
  isSaving: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ClearHistoryDialog({ target, isSaving, onCancel, onConfirm }: ClearHistoryDialogProps) {
  const { t } = useTranslation()
  const cancelRef = useRef<HTMLButtonElement>(null)
  useTopLayer(cancelRef, onCancel)
  const isGroup = target.conversationType === 'group'
  const name = target.name
  const lines = isGroup
    ? [t('chat.clearHistory.groupDesc'), t('chat.clearHistory.groupKeep')]
    : target.isSelf
      ? [t('chat.clearHistory.selfDesc')]
      : [t('chat.clearHistory.directDesc', { name }), t('chat.clearHistory.directKeep')]
  return (
    <div className="fixed inset-0 z-[95] grid grid-cols-1 place-items-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm" onMouseDown={onCancel} role="presentation">
      <section
        aria-labelledby="clear-history-title"
        aria-modal="true"
        className="dialog-panel w-full max-w-md p-5 sm:p-6"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <h2 className="text-lg font-bold break-words text-palette-950 dark:text-white" id="clear-history-title">
          {t(isGroup ? 'chat.clearHistory.groupTitle' : 'chat.clearHistory.directTitle', { name })}
        </h2>
        {lines.map((line) => <p className="mt-3 text-sm leading-6 break-words text-slate-600 dark:text-slate-300" key={line}>{line}</p>)}
        <div className="mt-6 flex justify-end gap-2.5">
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:bg-[#172642]" disabled={isSaving} onClick={onCancel} ref={cancelRef} type="button">{t('chat.common.cancel')}</button>
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50" disabled={isSaving} onClick={onConfirm} type="button">{t(isSaving ? 'chat.clearHistory.deleting' : 'chat.clearHistory.confirm')}</button>
        </div>
      </section>
    </div>
  )
}
