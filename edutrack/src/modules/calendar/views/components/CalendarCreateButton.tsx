import { useEffect, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'

const IDLE_AFTER_MS = 2500
const WAKE_EVENTS = ['pointerdown', 'pointermove', 'scroll', 'keydown'] as const

export function CalendarCreateButton({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation()
  const [isIdle, setIsIdle] = useState(false)

  useEffect(() => {
    let timer = window.setTimeout(() => setIsIdle(true), IDLE_AFTER_MS)
    const wake = () => {
      window.clearTimeout(timer)
      setIsIdle(false)
      timer = window.setTimeout(() => setIsIdle(true), IDLE_AFTER_MS)
    }
    for (const name of WAKE_EVENTS) window.addEventListener(name, wake, { capture: true, passive: true })
    return () => {
      window.clearTimeout(timer)
      for (const name of WAKE_EVENTS) window.removeEventListener(name, wake, { capture: true })
    }
  }, [])

  return (
    <button
      aria-label={t('calendar.ui.createEvent')}
      className={`fixed right-3 bottom-[calc(0.625rem+env(safe-area-inset-bottom))] z-30 grid size-12 place-items-center rounded-full bg-palette-900 text-white shadow-lg transition-opacity duration-500 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 active:scale-95 lg:hidden dark:bg-palette-200 dark:text-palette-950 ${isIdle ? 'opacity-35' : 'opacity-100'}`}
      onClick={onClick}
      type="button"
    >
      <Icon className="size-6" name="plus" />
    </button>
  )
}
