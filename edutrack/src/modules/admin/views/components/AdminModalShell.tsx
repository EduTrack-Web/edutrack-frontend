import { type ReactNode, useEffect } from 'react'

import { Icon } from '@/shared/components/Icon'

interface AdminModalShellProps {
  isOpen: boolean
  titleId: string
  title: string
  subtitle?: string
  closeLabel: string
  maxWidthClass?: string
  zIndexClass?: string
  isBusy?: boolean
  onClose: () => void
  children: ReactNode
}

export function AdminModalShell({
  isOpen,
  titleId,
  title,
  subtitle,
  closeLabel,
  maxWidthClass = 'max-w-lg',
  zIndexClass = 'z-50',
  isBusy = false,
  onClose,
  children,
}: AdminModalShellProps) {
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) {
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isBusy, isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      aria-labelledby={titleId}
      aria-modal="true"
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-palette-950/50 p-4 backdrop-blur-xs`}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isBusy) {
          onClose()
        }
      }}
      role="dialog"
    >
      <div
        className={`max-h-[90dvh] w-full ${maxWidthClass} overflow-y-auto rounded-3xl border border-slate-200/80 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#343740] dark:bg-[#1C1D20]`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              className="text-lg font-bold text-palette-950 dark:text-white"
              id={titleId}
            >
              {title}
            </h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-palette-950/70 dark:text-palette-100/75">
                {subtitle}
              </p>
            )}
          </div>
          <button
            aria-label={closeLabel}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-palette-950/70 transition hover:bg-palette-950/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:text-palette-100/80 dark:hover:bg-white/10"
            disabled={isBusy}
            onClick={onClose}
            type="button"
          >
            <Icon className="size-5" name="close" />
          </button>
        </div>

        {children}
      </div>
    </div>
  )
}
