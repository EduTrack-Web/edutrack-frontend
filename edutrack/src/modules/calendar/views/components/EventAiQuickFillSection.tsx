import { Icon } from '@/shared/components/Icon'
import type { CalendarTranslateFn } from '@/modules/calendar/models/calendarViewUtils'

interface EventAiQuickFillSectionProps {
  aiPrompt: string
  aiError: string | null
  aiNotice: string | null
  isFromMessage: boolean
  isLongMessage: boolean
  isParsingAi: boolean
  onChangeAiPrompt: (value: string) => void
  onParseWithAi: () => void
  t: CalendarTranslateFn
}

export function EventAiQuickFillSection({
  aiPrompt,
  aiError,
  aiNotice,
  isFromMessage,
  isLongMessage,
  isParsingAi,
  onChangeAiPrompt,
  onParseWithAi,
  t,
}: EventAiQuickFillSectionProps) {
  return (
    <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-3 dark:border-blue-900/50 dark:bg-blue-950/25">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-blue-200/80 bg-white px-2.5 py-1.5 focus-within:border-palette-700 dark:focus-within:border-palette-500 dark:border-white/10 dark:bg-white/10">
          <Icon className="size-4 shrink-0 text-blue-600 dark:text-blue-400" name="sparkles" />
          <textarea
            aria-label={t('calendar.event.aiInputAria')}
            className="gcal-scrollbar block max-h-24 w-full resize-none [field-sizing:content] bg-transparent text-xs leading-5 text-slate-800 placeholder:text-slate-400 outline-hidden dark:text-white"
            disabled={isParsingAi}
            maxLength={500}
            onChange={(e) => onChangeAiPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                onParseWithAi()
              }
            }}
            placeholder={t('calendar.event.aiInputPlaceholder')}
            rows={isFromMessage ? 2 : 1}
            value={aiPrompt}
          />
        </div>
        <button
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-blue-700 disabled:opacity-60"
          disabled={isParsingAi}
          onClick={onParseWithAi}
          type="button"
        >
          <Icon className="size-3.5" name="sparkles" />
          <span>{isParsingAi ? t('calendar.event.aiAnalyzing') : t('calendar.event.aiFillButton')}</span>
        </button>
      </div>
      {isLongMessage && (
        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{t('calendar.event.aiLongMessage')}</p>
      )}
      <p aria-live="polite" className={aiNotice ? 'mt-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300' : 'sr-only'}>{aiNotice}</p>
      {aiError && (
        <p className="mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">{aiError}</p>
      )}
    </div>
  )
}
