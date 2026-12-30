import { useId } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface InfoTooltipProps {
  text: string
  label?: string
  centerBelowLg?: boolean
}

export function InfoTooltip({ text, label, centerBelowLg = false }: InfoTooltipProps) {
  const tooltipId = useId()
  const { t } = useTranslation()
  const resolvedLabel = label ?? t('account.tooltip.defaultLabel')

  return (
    <span className="group relative inline-flex shrink-0 items-center">
      <button
        aria-describedby={tooltipId}
        aria-label={`${resolvedLabel}: ${text}`}
        className="inline-flex size-5 items-center justify-center rounded-full text-slate-400 transition hover:bg-palette-100 hover:text-palette-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-palette-200"
        type="button"
      >
        <Icon className="size-3.5" name="info" />
      </button>
      <span
        className={`pointer-events-none invisible absolute bottom-full z-30 ${centerBelowLg ? 'left-1/2 -translate-x-1/2 lg:left-0 lg:translate-x-0' : 'left-0'} mb-2 w-64 max-w-[calc(100vw-3rem)] rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2 text-left text-[11px] font-medium normal-case tracking-normal leading-relaxed text-white opacity-0 shadow-lg transition duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 dark:border-white/15 dark:bg-slate-800`}
        id={tooltipId}
        role="tooltip"
      >
        {text}
      </span>
    </span>
  )
}
