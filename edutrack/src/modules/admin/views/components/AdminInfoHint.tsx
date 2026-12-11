import { useId } from 'react'

interface AdminInfoHintProps {
  text: string
  label?: string
}

export function AdminInfoHint({ text, label = 'Ghi chú' }: AdminInfoHintProps) {
  const tooltipId = useId()

  return (
    <span className="group relative ml-1.5 inline-flex align-middle">
      <button
        aria-describedby={tooltipId}
        aria-label={`${label}: ${text}`}
        className="inline-flex size-5 items-center justify-center rounded-full bg-palette-950/10 text-[11px] font-bold text-palette-900 transition hover:bg-palette-950/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:bg-white/15 dark:text-palette-100 dark:hover:bg-white/25"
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
