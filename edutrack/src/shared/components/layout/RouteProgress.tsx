import { useNavigation } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export function RouteProgress() {
  const { t } = useTranslation()
  const { state } = useNavigation()
  if (state === 'idle') return null

  return (
    <div className="opening-overlay pointer-events-none fixed inset-x-0 top-0 z-90 h-1 overflow-hidden bg-palette-200/60 dark:bg-white/15" role="status">
      <span aria-hidden="true" className="route-progress-bar block h-full w-1/3 rounded-full bg-palette-900 dark:bg-palette-200" />
      <span className="sr-only">{t('common.loadingPage')}</span>
    </div>
  )
}
