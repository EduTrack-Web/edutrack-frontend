import { Icon } from '@/shared/components/Icon'

interface AdminErrorBannerProps {
  message: string
  retryLabel: string
  onRetry: () => void
}

export function AdminErrorBanner({ message, retryLabel, onRetry }: AdminErrorBannerProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/85 p-4 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2">
        <Icon className="size-5 shrink-0" name="error" />
        <span>{message}</span>
      </div>
      <button
        className="min-h-10 rounded-xl bg-rose-500/15 px-4 py-2 text-sm font-bold transition hover:bg-rose-500/25"
        onClick={onRetry}
        type="button"
      >
        {retryLabel}
      </button>
    </div>
  )
}
