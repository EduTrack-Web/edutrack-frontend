import { useChatComposerGuide } from '@/modules/chat/viewmodels/useChatComposerGuide'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function ChatComposerGuide({ userId }: { userId: string }) {
  const { isVisible, dismiss } = useChatComposerGuide(userId)
  const { t } = useTranslation()
  if (!isVisible) return null

  return (
    <section aria-labelledby="chat-composer-guide-title" aria-modal="false" className="absolute right-3 bottom-[calc(100%+8px)] left-3 z-20 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xl sm:left-auto sm:w-80 dark:border-[#343740] dark:bg-[#27292E]" role="dialog">
      <p className="text-[11px] font-extrabold tracking-wide text-palette-900 uppercase dark:text-palette-200">{t('chat.composerGuide.step')}</p>
      <h2 className="mt-1 text-sm font-black text-[#052659] dark:text-white" id="chat-composer-guide-title">{t('chat.composerGuide.title')}</h2>
      <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-300">{t('chat.composerGuide.description')}</p>
      <div className="mt-3 flex justify-end gap-2">
        <button className="min-h-11 rounded-xl px-3 text-xs font-bold text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-white dark:hover:bg-white/10" onClick={dismiss} type="button">{t('chat.composerGuide.skip')}</button>
        <button className="min-h-11 rounded-xl bg-palette-900 px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-palette-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100" onClick={dismiss} type="button">{t('chat.composerGuide.understood')}</button>
      </div>
      <span aria-hidden="true" className="absolute -bottom-2 right-7 size-4 rotate-45 border-r border-b border-slate-200 bg-white dark:border-[#343740] dark:bg-[#27292E]" />
    </section>
  )
}
