import { Link, useLocation } from 'react-router-dom'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Footer } from '@/shared/components/layout/Footer'
import { Icon } from '@/shared/components/Icon'
import { toLocalDateKey } from '../models/lunarCalendar'
import {
  usePublicCalendarViewModel,
  type PublicCalendarEvent,
} from '../viewmodels/usePublicCalendarViewModel'

const WEEKDAY_SHORT_KEYS = [
  'calendar.weekday.short.mon',
  'calendar.weekday.short.tue',
  'calendar.weekday.short.wed',
  'calendar.weekday.short.thu',
  'calendar.weekday.short.fri',
  'calendar.weekday.short.sat',
  'calendar.weekday.short.sun',
] as const

export function PublicCalendarPage() {
  const location = useLocation()
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const vm = usePublicCalendarViewModel()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#021024] dark:text-white">
      <header className="border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xs dark:border-white/10 dark:bg-[#021024]/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <Link className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white" to={vm.user ? '/calendar' : '/'}>
            <span className="grid size-8 place-items-center rounded-xl bg-blue-600 text-white">
              <Icon className="size-4" name="calendar" />
            </span>
            <span className="text-sm">EduTrack Public Calendar</span>
          </Link>

          <div className="flex items-center gap-2">
            {vm.user ? (
              <Link
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                to="/calendar"
              >
                {t('calendar.public.backToMyCalendar')}
              </Link>
            ) : (
              <Link
                className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                state={{ from: location }}
                to="/login"
              >
                {t('calendar.public.loginEduTrack')}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        {vm.isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
            {t('calendar.public.loading')}
          </div>
        ) : vm.errorMsg || !vm.category ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs dark:border-rose-900/40 dark:bg-white/5 space-y-3">
            <h1 className="text-base font-bold">{t('calendar.public.notFoundTitle')}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {vm.errorMsg || t('calendar.public.notFoundDesc')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs dark:border-white/10 dark:bg-white/5">
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className="mt-1 h-10 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: vm.category.color }}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate text-lg font-extrabold">{vm.category.name}</h1>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {t('calendar.public.badgeReadOnly')}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {t('calendar.public.ownerLabel')}{' '}
                    <strong className="text-slate-700 dark:text-slate-200">{vm.category.ownerName}</strong> •{' '}
                    {t('calendar.public.timezoneLabel')} {vm.category.timeZone}
                  </p>
                  {vm.category.description && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{vm.category.description}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-white/10 dark:bg-white/10 dark:text-white"
                  disabled={vm.isExporting}
                  onClick={() => void vm.handleExportIcs()}
                  type="button"
                >
                  {vm.isExporting ? t('calendar.public.exporting') : t('calendar.public.exportIcs')}
                </button>

                {!vm.isOwnCalendar && (
                  <button
                    className={`rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition ${
                      vm.isSubscribed
                        ? 'border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-400'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                    disabled={vm.isSubscribing}
                    onClick={() => void vm.handleToggleSubscribe()}
                    type="button"
                  >
                    {vm.isSubscribing
                      ? t('calendar.common.processing')
                      : vm.isSubscribed
                        ? t('calendar.public.followingButton')
                        : t('calendar.public.followButton')}
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-white/5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold capitalize">
                  {vm.currentDate.toLocaleDateString(locale, { month: 'long', year: 'numeric' })}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/10"
                    onClick={vm.goPrevMonth}
                    type="button"
                  >
                    {t('calendar.sidebar.prevMonthAria')}
                  </button>
                  <button
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/10"
                    onClick={vm.goToday}
                    type="button"
                  >
                    {t('calendar.ui.today')}
                  </button>
                  <button
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/10"
                    onClick={vm.goNextMonth}
                    type="button"
                  >
                    {t('calendar.sidebar.nextMonthAria')}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 border-b border-slate-100 pb-2 text-center text-[11px] font-bold text-slate-500 dark:border-white/10">
                {WEEKDAY_SHORT_KEYS.map((key) => (
                  <div key={key}>{t(key)}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-white/10">
                {Array.from({ length: vm.totalCells }).map((_, idx) => {
                  const cellDate = new Date(vm.year, vm.month, 1 - vm.startOffset + idx)
                  const isCurrentMonth = cellDate.getMonth() === vm.month
                  const key = toLocalDateKey(cellDate)
                  const dayEvents = vm.eventsByDate[key] ?? []

                  return (
                    <div
                      className={`min-h-24 p-1.5 ${
                        isCurrentMonth ? 'bg-white dark:bg-transparent' : 'bg-slate-50/70 text-slate-400 dark:bg-white/2'
                      }`}
                      key={key}
                    >
                      <div className="mb-1 text-right text-[11px] font-bold">
                        {cellDate.getDate()}
                      </div>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 3).map((ev) => {
                          const publicEv = ev as PublicCalendarEvent
                          const masked = publicEv.isMaskedBusy
                          const timeStr = ev.isAllDay
                            ? t('calendar.ui.allDay')
                            : new Date(ev.startDate).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
                          return (
                            <button
                              className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-semibold transition ${
                                masked
                                  ? 'bg-slate-200/80 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                                  : 'text-white hover:opacity-90'
                              }`}
                              key={ev.id}
                              onClick={() => vm.setSelectedEvent(publicEv)}
                              style={masked ? undefined : { backgroundColor: ev.color || vm.category?.color }}
                              type="button"
                            >
                              {timeStr} • {ev.title}
                            </button>
                          )
                        })}
                        {dayEvents.length > 3 && (
                          <div className="px-1 text-[10px] font-semibold text-slate-400">
                            {t('calendar.public.moreItems', { count: dayEvents.length - 3 })}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {vm.selectedEvent && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => vm.setSelectedEvent(null)}
          role="dialog"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-[#021024] space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-base font-bold">
                {vm.selectedEvent.isMaskedBusy ? t('calendar.public.maskedBusy') : vm.selectedEvent.title}
              </h3>
              <button
                aria-label={t('calendar.common.close')}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
                onClick={() => vm.setSelectedEvent(null)}
                type="button"
              >
                <Icon className="size-4" name="close" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {vm.selectedEvent.isAllDay
                ? new Date(vm.selectedEvent.startDate).toLocaleDateString(locale)
                : `${new Date(vm.selectedEvent.startDate).toLocaleString(locale)} – ${new Date(vm.selectedEvent.endDate).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`}
            </p>
            {!vm.selectedEvent.isMaskedBusy && vm.selectedEvent.location && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                <strong>{t('calendar.public.locationLabel')}</strong> {vm.selectedEvent.location}
              </p>
            )}
            {!vm.selectedEvent.isMaskedBusy && vm.selectedEvent.onlineMeetingUrl && (
              <p className="text-xs text-blue-600 dark:text-blue-400 truncate">
                <a href={vm.selectedEvent.onlineMeetingUrl} rel="noreferrer" target="_blank">
                  {vm.selectedEvent.onlineMeetingUrl}
                </a>
              </p>
            )}
            {!vm.selectedEvent.isMaskedBusy && vm.selectedEvent.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400 whitespace-pre-wrap">
                {vm.selectedEvent.description}
              </p>
            )}
          </div>
        </div>
      )}
      <Footer />
    </div>
  )
}
