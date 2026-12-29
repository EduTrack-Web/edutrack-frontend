import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { calendarApi } from '@/modules/calendar/services/calendarApi'
import {
  clearGoogleCalendarOffer,
  GOOGLE_CALENDAR_OFFER_KEY,
  hasGoogleCalendarOffer,
} from '@/modules/calendar/models/googleCalendarOffer'
import { Icon } from '@/shared/components/Icon'
import { useToast } from '@/shared/viewmodels/useToast'

export function GoogleCalendarOfferDialog() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { user } = useAuth()
  const canOffer = Boolean(user?.profileCompleted)
  const [isOpen, setIsOpen] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    if (!canOffer) return undefined
    let active = true
    const check = () => {
      if (!hasGoogleCalendarOffer()) return
      void calendarApi
        .getGoogleLinkOffer()
        .then((result) => {
          if (!active) return
          if (result.data?.available) setIsOpen(true)
          else clearGoogleCalendarOffer()
        })
        .catch(() => {})
    }
    check()
    window.addEventListener(GOOGLE_CALENDAR_OFFER_KEY, check)
    return () => {
      active = false
      window.removeEventListener(GOOGLE_CALENDAR_OFFER_KEY, check)
    }
  }, [canOffer])

  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setIsBusy(false)
    }
    window.addEventListener('pageshow', handlePageShow)
    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [])

  const decline = useCallback(() => {
    clearGoogleCalendarOffer()
    setIsOpen(false)
    showToast(t('calendar.googleOffer.declined'), 'success')
  }, [showToast, t])

  const accept = async () => {
    setIsBusy(true)
    try {
      const result = await calendarApi.createGoogleAuthorization({ mode: 'add', fromAccountLink: true })
      if (!result.data?.authorizationUrl) throw new Error('Missing OAuth authorization URL')
      clearGoogleCalendarOffer()
      window.location.assign(result.data.authorizationUrl)
    } catch {
      setIsBusy(false)
      showToast(t('calendar.googleOffer.failed'), 'error')
    }
  }

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isBusy) decline()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [decline, isBusy, isOpen])

  if (!isOpen || !canOffer) return null

  return (
    <div
      aria-labelledby="google-calendar-offer-title"
      aria-modal="true"
      className="fixed inset-0 z-70 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-white/10 dark:bg-[#021024]">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300">
            <Icon className="size-5" name="calendar" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white" id="google-calendar-offer-title">
              {t('calendar.googleOffer.title')}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{t('calendar.googleOffer.body')}</p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            className="inline-flex min-h-10 items-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
            disabled={isBusy}
            onClick={decline}
            type="button"
          >
            {t('calendar.googleOffer.later')}
          </button>
          <button
            className="inline-flex min-h-10 items-center rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            disabled={isBusy}
            onClick={() => void accept()}
            type="button"
          >
            {t('calendar.googleOffer.accept')}
          </button>
        </div>
      </div>
    </div>
  )
}
