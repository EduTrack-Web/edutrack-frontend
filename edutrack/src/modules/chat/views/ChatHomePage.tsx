import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function ChatHomePage() {
  const { t } = useTranslation()
  return (
    <section className="hidden h-full place-items-center bg-slate-50/70 p-6 text-center lg:grid dark:bg-[#070e1b]">
      <div className="max-w-sm">
        <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-palette-100 text-palette-900 shadow-sm dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon className="size-7" name="message" /></span>
        <h1 className="mt-4 text-xl font-black text-[#052659] dark:text-white">{t('chat.home.title')}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-white/60">{t('chat.home.subtitle')}</p>
      </div>
    </section>
  )
}
