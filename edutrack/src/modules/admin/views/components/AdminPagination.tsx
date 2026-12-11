interface AdminPaginationProps {
  page: number
  totalPages: number
  summaryText: string
  prevLabel: string
  nextLabel: string
  isLoading: boolean
  onPageChange: (nextPage: number) => void
}

export function AdminPagination({
  page,
  totalPages,
  summaryText,
  prevLabel,
  nextLabel,
  isLoading,
  onPageChange,
}: AdminPaginationProps) {
  if (totalPages <= 1) return null

  return (
    <div className="flex flex-col gap-3 border-t border-palette-950/10 px-4 py-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <p className="text-xs text-palette-950/70 dark:text-palette-100/75">{summaryText}</p>
      <div className="flex items-center gap-2">
        <button
          className="min-h-11 rounded-xl border border-palette-950/15 px-4 py-2 text-xs font-semibold text-palette-950 transition hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
          disabled={page <= 1 || isLoading}
          onClick={() => onPageChange(page - 1)}
          type="button"
        >
          {prevLabel}
        </button>
        <button
          className="min-h-11 rounded-xl border border-palette-950/15 px-4 py-2 text-xs font-semibold text-palette-950 transition hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
          disabled={page >= totalPages || isLoading}
          onClick={() => onPageChange(page + 1)}
          type="button"
        >
          {nextLabel}
        </button>
      </div>
    </div>
  )
}
