import { useEffect } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface ConfirmUnlinkGoogleModalProps {
  isOpen: boolean
  isLoading: boolean
  hasPassword?: boolean
  onClose: () => void
  onConfirm: () => void
  onOpenChangePassword: () => void
}

export function ConfirmUnlinkGoogleModal({
  isOpen,
  isLoading,
  hasPassword = true,
  onClose,
  onConfirm,
  onOpenChangePassword,
}: ConfirmUnlinkGoogleModalProps) {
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
      aria-labelledby="confirm-unlink-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-palette-900/60 backdrop-blur-sm transition-opacity"
        onClick={() => {
          if (!isLoading) onClose()
        }}
      />

      {/* Modal card */}
      <div className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-palette-200/80 bg-white/95 p-5 shadow-2xl backdrop-blur-xl dark:border-white/10 dark:bg-palette-900/95 sm:p-6 animate-in fade-in zoom-in-95 duration-200">
        <button
          aria-label={t('account.unlinkGoogle.closeAria')}
          className="absolute right-4 top-4 grid size-8 place-items-center rounded-xl text-slate-400 transition hover:bg-palette-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          disabled={isLoading}
          onClick={onClose}
          type="button"
        >
          <Icon className="size-5" name="close" />
        </button>

        {!hasPassword ? (
          /* Trường hợp chưa có mật khẩu: Không cho phép hủy liên kết */
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <span className="grid size-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-600 dark:bg-rose-400/20 dark:text-rose-300">
                <Icon className="size-6" name="warning" />
              </span>
              <div>
                <h2
                  className="text-lg font-black tracking-tight text-palette-900 dark:text-white"
                  id="confirm-unlink-title"
                >
                  {t('account.unlinkGoogle.blockedTitle')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('account.unlinkGoogle.blockedSubtitle')}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-rose-500/20 bg-rose-50/70 p-4 text-xs font-medium leading-relaxed text-rose-900 dark:border-rose-400/20 dark:bg-rose-950/40 dark:text-rose-200">
              {t('account.unlinkGoogle.blockedWarningPrefix')}
              <strong className="font-bold">{t('account.unlinkGoogle.blockedWarningBold')}</strong>
              {t('account.unlinkGoogle.blockedWarningSuffix')}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">
              {t('account.unlinkGoogle.blockedHint')}
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto"
                onClick={onClose}
                type="button"
              >
                {t('account.unlinkGoogle.closeBtn')}
              </button>
              <button
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 sm:w-auto"
                onClick={() => {
                  onClose()
                  onOpenChangePassword()
                }}
                type="button"
              >
                <Icon className="size-4" name="lock" />
                <span>{t('account.unlinkGoogle.setupPasswordBtn')}</span>
              </button>
            </div>
          </div>
        ) : (
          /* Trường hợp đã có mật khẩu: Hỏi xác nhận hủy liên kết */
          <div className="space-y-4">
            <div className="flex items-center gap-3.5">
              <span className="grid size-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-600 dark:bg-rose-400/20 dark:text-rose-300">
                <Icon className="size-6" name="warning" />
              </span>
              <div>
                <h2
                  className="text-lg font-black tracking-tight text-palette-900 dark:text-white"
                  id="confirm-unlink-title"
                >
                  {t('account.unlinkGoogle.confirmTitle')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('account.unlinkGoogle.confirmSubtitle')}
                </p>
              </div>
            </div>

            <p className="text-xs font-medium leading-relaxed text-slate-600 dark:text-slate-300">
              {t('account.unlinkGoogle.confirmBodyPrefix')}
              <span className="font-bold">{t('account.unlinkGoogle.confirmBodyBold')}</span>
              {t('account.unlinkGoogle.confirmBodySuffix')}
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                className="inline-flex min-h-10 w-full items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 sm:w-auto"
                disabled={isLoading}
                onClick={onClose}
                type="button"
              >
                {t('account.unlinkGoogle.keepBtn')}
              </button>

              <button
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-50 sm:w-auto"
                disabled={isLoading}
                onClick={onConfirm}
                type="button"
              >
                {isLoading ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>{t('account.unlinkGoogle.unlinking')}</span>
                  </>
                ) : (
                  <span>{t('account.unlinkGoogle.confirmBtn')}</span>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

