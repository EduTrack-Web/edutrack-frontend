import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function ChatStrangerTag() {
  const { t } = useTranslation()
  return (
    <span className="shrink-0 rounded bg-slate-500 px-1.5 py-0.5 text-[9px] leading-3 font-extrabold tracking-wide text-white uppercase dark:bg-slate-600">
      {t('chat.stranger.tag')}
    </span>
  )
}
