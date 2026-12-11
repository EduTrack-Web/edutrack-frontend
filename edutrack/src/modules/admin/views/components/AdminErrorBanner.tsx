import { Icon } from '@/shared/components/Icon'

interface AdminErrorBannerProps {
  message: string
  retryLabel: string
  onRetry: () => void
}

export function AdminErrorBanner({ message, retryLabel, onRetry }: AdminErrorBannerProps) {
  return (
    <div className="glass-panel flex flex-col gap-3 rounded-3xl border border-rose-500/30 p-4 text-sm text-rose-700 dark:text-rose-300 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2">
        <Icon className="size-5 shrink-0" name="error" />
        <span>{message}</span>
      </div>
      <button
        className="min-h-11 rounded-xl bg-rose-500/15 px-4 py-2 text-xs font-bold transition hover:bg-rose-500/25"
        onClick={onRetry}
        type="button"
      >
        {retryLabel}
      </button>
    </div>
  )
}
