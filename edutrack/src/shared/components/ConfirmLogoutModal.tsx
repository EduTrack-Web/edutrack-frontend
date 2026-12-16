import { useEffect } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface ConfirmLogoutModalProps {
  isOpen: boolean
  isLoading?: boolean
  onClose: () => void
  onConfirm: () => void
}

export function ConfirmLogoutModal({
  isOpen,
  isLoading = false,
  onClose,
  onConfirm,
}: ConfirmLogoutModalProps) {
  const { t } = useTranslation()
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isLoading) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isLoading, onClose])

  if (!isOpen) return null

  return (
    <div
      aria-labelledby="confirm-logout-modal-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-palette-950/60 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
    >
      {/* Backdrop */}
      <div className="fixed inset-0" onClick={isLoading ? undefined : onClose} />

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/85 bg-white/95 p-5 shadow-2xl backdrop-blur-xl dark:border-white/12 dark:bg-[#0b1526]/95 sm:p-6">
        <div className="flex flex-col items-center text-center">
          {/* Icon Đăng xuất */}
          <span className="grid size-12 place-items-center rounded-2xl border border-rose-200/75 bg-rose-50/80 text-rose-600 shadow-xs dark:border-rose-400/20 dark:bg-rose-500/12 dark:text-rose-300">
            <Icon className="size-5.5" name="logout" />
          </span>

          <h2
            className="mt-4 text-xl font-black tracking-tight text-palette-900 dark:text-white"
            id="confirm-logout-modal-title"
          >
            {t('common.logout.title')}
          </h2>

          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {t('common.logout.description')}
          </p>

          {/* Cặp nút Hủy & Xác nhận */}
          <div className="mt-6 flex w-full flex-col-reverse gap-2.5 sm:flex-row">
            <button
              className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
              disabled={isLoading}
              onClick={onClose}
              type="button"
            >
              {t('common.logout.cancel')}
            </button>

            <button
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-rose-200/90 bg-rose-50/90 px-4 py-2 text-sm font-semibold text-rose-700 shadow-2xs transition hover:border-transparent hover:bg-rose-600 hover:text-white disabled:opacity-50 dark:border-rose-400/25 dark:bg-rose-500/15 dark:text-rose-200 dark:hover:bg-rose-500/28 dark:hover:text-white"
              disabled={isLoading}
              onClick={onConfirm}
              type="button"
            >
              {isLoading ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  <span>{t('common.logout.loading')}</span>
                </>
              ) : (
                <>
                  <Icon className="size-4" name="logout" />
                  <span>{t('common.logout.confirm')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

