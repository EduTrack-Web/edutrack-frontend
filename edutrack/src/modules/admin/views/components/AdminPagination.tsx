import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface AdminPaginationProps {
  page: number
  limit: number
  totalItems: number
  totalPages: number
  unitLabel: string
  isLoading: boolean
  onPageChange: (nextPage: number) => void
  onLimitChange?: (nextLimit: number) => void
}

const PAGE_SIZE_OPTIONS = [10, 15, 25, 50] as const

const buildPageTokens = (
  currentPage: number,
  totalPages: number,
): ReadonlyArray<number | 'ellipsis-left' | 'ellipsis-right'> => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const tokens: Array<number | 'ellipsis-left' | 'ellipsis-right'> = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) {
    tokens.push('ellipsis-left')
  }
  for (let p = start; p <= end; p += 1) {
    tokens.push(p)
  }
  if (end < totalPages - 1) {
    tokens.push('ellipsis-right')
  }

  tokens.push(totalPages)
  return tokens
}

export function AdminPagination({
  page,
  limit,
  totalItems,
  totalPages,
  unitLabel,
  isLoading,
  onPageChange,
  onLimitChange,
}: AdminPaginationProps) {
  const { t } = useTranslation()

  if (totalItems <= 0) return null

  const safeTotalPages = Math.max(1, totalPages)
  const from = (page - 1) * limit + 1
  const to = Math.min(page * limit, totalItems)
  const pageTokens = buildPageTokens(page, safeTotalPages)

  return (
    <div className="flex flex-col gap-3 border-t border-palette-950/10 px-4 py-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-xs text-palette-950/70 dark:text-palette-100/75">
          {t('admin.common.paginationRange', {
            from,
            to,
            totalItems,
            unit: unitLabel,
          })}
        </p>

        {onLimitChange && (
          <select
            aria-label={t('admin.common.perPageLabel')}
            className="min-h-9 rounded-lg border border-palette-950/15 bg-white/80 px-2.5 text-xs font-medium text-palette-950 outline-none dark:border-white/15 dark:bg-palette-950/60 dark:text-white"
            disabled={isLoading}
            onChange={(event) => onLimitChange(Number(event.target.value))}
            value={limit}
          >
            {PAGE_SIZE_OPTIONS.map((size) => (
              <option key={size} value={size}>
                {t('admin.common.perPage', { count: size })}
              </option>
            ))}
          </select>
        )}
      </div>

      <nav aria-label={t('admin.common.paginationNav')} className="flex flex-wrap items-center gap-1.5">
        <button
          className="min-h-9 rounded-lg border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 transition hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
          disabled={page <= 1 || isLoading}
          onClick={() => onPageChange(page - 1)}
          type="button"
        >
          {t('admin.common.prev')}
        </button>

        {pageTokens.map((token) =>
          typeof token === 'string' ? (
            <span
              key={token}
              className="px-1 text-xs font-semibold text-palette-950/50 dark:text-palette-100/50"
            >
              …
            </span>
          ) : (
            <button
              key={token}
              aria-current={token === page ? 'page' : undefined}
              className={`min-h-9 min-w-9 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                token === page
                  ? 'bg-palette-900 text-white shadow-xs dark:bg-palette-200 dark:text-palette-950'
                  : 'border border-palette-950/15 text-palette-950 hover:bg-palette-950/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10'
              }`}
              disabled={isLoading || token === page}
              onClick={() => onPageChange(token)}
              type="button"
            >
              {token}
            </button>
          ),
        )}

        <button
          className="min-h-9 rounded-lg border border-palette-950/15 px-3 py-1.5 text-xs font-semibold text-palette-950 transition hover:bg-palette-950/5 disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
          disabled={page >= safeTotalPages || isLoading}
          onClick={() => onPageChange(page + 1)}
          type="button"
        >
          {t('admin.common.next')}
        </button>
      </nav>
    </div>
  )
}
