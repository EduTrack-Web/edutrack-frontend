import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '../../../../shared/components/Icon'

interface TaskTickButtonProps {
  isCompleted: boolean
  onToggle: () => void
  size?: 'sm' | 'md'
}

export function TaskTickButton({ isCompleted, onToggle, size = 'md' }: TaskTickButtonProps) {
  const { t } = useTranslation()
  const dimension = size === 'sm' ? 'size-4' : 'size-5'
  const iconSize = size === 'sm' ? 'size-2.5' : 'size-3'

  return (
    <button
      aria-label={t(isCompleted ? 'calendar.tick.reopenAria' : 'calendar.tick.completeAria')}
      aria-pressed={isCompleted}
      className={`relative grid ${dimension} shrink-0 place-items-center rounded-full border-2 transition-all before:absolute before:-inset-2 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
        isCompleted
          ? 'border-white bg-white text-emerald-600'
          : 'border-white/90 bg-transparent text-transparent hover:bg-white/30 hover:text-white'
      }`}
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
      title={t(isCompleted ? 'calendar.tick.completedTitle' : 'calendar.tick.markCompleteTitle')}
      type="button"
    >
      <Icon className={iconSize} name="check" />
    </button>
  )
}
