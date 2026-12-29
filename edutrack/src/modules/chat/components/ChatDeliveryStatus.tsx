import type { OutgoingState } from '@/modules/chat/models/chatOutbox'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface ChatDeliveryStatusProps {
  outgoing?: OutgoingState
  isSeen?: boolean
  onRetry: () => void
  onDiscard: () => void
}

export function ChatDeliveryStatus({ outgoing, isSeen = false, onRetry, onDiscard }: ChatDeliveryStatusProps) {
  const { t } = useTranslation()
  if (outgoing?.status === 'failed') {
    return (
      <div className="-mt-1 flex flex-wrap items-center justify-end gap-x-2 pr-1 text-right text-[11px] font-semibold text-red-600 dark:text-red-300" role="alert">
        <span>{t('chat.outbox.failed')}{outgoing.errorMessage ? ` ${outgoing.errorMessage}` : ''}</span>
        <button className="min-h-8 font-extrabold underline underline-offset-2" onClick={onRetry} type="button">{t('chat.outbox.retry')}</button>
        <button className="min-h-8 font-extrabold underline underline-offset-2" onClick={onDiscard} type="button">{t('chat.outbox.discard')}</button>
      </div>
    )
  }
  return (
    <p className={`-mt-1.5 pr-1 text-right text-[10px] font-bold ${isSeen ? 'text-palette-900 dark:text-palette-200' : 'text-slate-500 dark:text-slate-400'}`}>
      {t(outgoing ? 'chat.common.sending' : isSeen ? 'chat.read.seen' : 'chat.outbox.sent')}
    </p>
  )
}
