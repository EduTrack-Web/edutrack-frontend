import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

interface DialogCloseButtonProps {
  disabled?: boolean
  onClick: () => void
}

export function DialogCloseButton({ disabled = false, onClick }: DialogCloseButtonProps) {
  const { t } = useTranslation()
  return (
    <button
      aria-label={t('common.dialog.close')}
      className="absolute top-3.5 right-3.5 grid size-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 sm:top-4.5 sm:right-4.5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <Icon className="size-4.5" name="close" />
    </button>
  )
}
