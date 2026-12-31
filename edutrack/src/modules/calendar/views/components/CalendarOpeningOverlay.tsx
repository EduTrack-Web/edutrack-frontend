import { useEffect } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface CalendarOpeningOverlayProps {
  label: string
  onCancel: () => void
}

export function CalendarOpeningOverlay({ label, onCancel }: CalendarOpeningOverlayProps) {
  const { t } = useTranslation()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return (
    <div className="opening-overlay fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4 backdrop-blur-2xs">
      <div className="flex w-full max-w-xs flex-col items-center gap-4 rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-white/10 dark:bg-[#021024]">
        <span aria-hidden="true" className="size-9 animate-spin rounded-full border-[3px] border-palette-200 border-t-palette-900 dark:border-white/20 dark:border-t-palette-200" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200" role="status">{label}</p>
        <button
          className="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
          onClick={onCancel}
          type="button"
        >
          {t('calendar.common.cancel')}
        </button>
      </div>
    </div>
  )
}
