import { useId } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface AdminInfoHintProps {
  text: string
  label?: string
}

export function AdminInfoHint({ text, label }: AdminInfoHintProps) {
  const tooltipId = useId()
  const { t } = useTranslation()
  const resolvedLabel = label ?? t('admin.infoHint.defaultLabel')

  return (
    <span className="group relative ml-0.5 inline-flex align-super">
      <button
        aria-describedby={tooltipId}
        aria-label={`${resolvedLabel}: ${text}`}
        className="inline-flex cursor-help items-center px-0.5 text-xs font-bold leading-none text-palette-700/85 transition hover:text-palette-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:text-palette-300 dark:hover:text-white"
        type="button"
      >
        *
      </button>
      <span
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-30 mb-2 w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl bg-palette-950 px-3 py-2 text-left text-[11px] font-medium leading-relaxed text-white opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 dark:bg-palette-900"
        id={tooltipId}
        role="tooltip"
      >
        {text}
      </span>
    </span>
  )
}
