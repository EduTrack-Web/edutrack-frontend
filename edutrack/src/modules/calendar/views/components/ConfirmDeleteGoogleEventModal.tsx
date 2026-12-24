import { useEffect } from 'react'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface ConfirmDeleteGoogleEventModalProps {
  isOpen: boolean
  title: string
  isReadOnly: boolean
  /** Tài khoản của sự kiện đang bật EduTrack ➔ Google hay không. */
  writeBack: boolean
  isDeleting: boolean
  onClose: () => void
  onConfirm: (scope: 'local_only' | 'both') => void
}

export function ConfirmDeleteGoogleEventModal({
  isOpen,
  title,
  isReadOnly,
  writeBack,
  isDeleting,
  onClose,
  onConfirm,
}: ConfirmDeleteGoogleEventModalProps) {
  const { t } = useTranslation()
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isDeleting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isDeleting, isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      aria-labelledby="delete-google-event-title"
      aria-modal="true"
      className="fixed inset-0 z-70 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onMouseDown={() => {
        if (!isDeleting) onClose()
      }}
      role="dialog"
    >
      <div
        className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-white/10 dark:bg-[#021024]"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
              <Icon className="size-5" name="trash" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white" id="delete-google-event-title">
                {t('calendar.google.deleteTitle')}
              </h3>
              <p className="mt-1 break-words text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {t('calendar.google.deleteLinkedPrefix')}{' '}
                <strong className="break-words text-slate-700 dark:text-slate-200">“{title}”</strong>{' '}
                {t('calendar.google.deleteLinkedSuffix')}{' '}
                {isReadOnly
                  ? t('calendar.google.deleteReadOnlyHint')
                  : t(writeBack ? 'calendar.google.deleteBothHint' : 'calendar.googleDirection.deleteLocalHint')}
              </p>
            </div>
          </div>

          <button
            aria-label={t('calendar.google.closeDialogAria')}
            className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
            disabled={isDeleting}
            onClick={onClose}
            type="button"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            disabled={isDeleting}
            onClick={onClose}
            type="button"
          >
            {t('calendar.settings.cancel')}
          </button>
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            disabled={isDeleting}
            onClick={() => onConfirm(isReadOnly || !writeBack ? 'local_only' : 'both')}
            type="button"
          >
            {t('calendar.google.deleteConfirm')}
          </button>
        </div>
      </div>
    </div>
  )
}
