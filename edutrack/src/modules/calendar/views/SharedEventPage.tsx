import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import { DEFAULT_CALENDAR_COLOR } from '../models/calendarConstants'
import { useSharedEventViewModel } from '../viewmodels/useSharedEventViewModel'

function formatEventTimeRange(
  startIso: string,
  endIso: string,
  isAllDay: boolean,
  locale: string,
): string {
  const start = new Date(startIso)
  const end = new Date(endIso)
  if (isAllDay) {
    return start.toLocaleDateString(locale, {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  }
  const datePart = start.toLocaleDateString(locale, {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  const startTime = start.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  const endTime = end.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  return `${datePart} • ${startTime} – ${endTime}`
}

export function SharedEventPage() {
  const { language, t } = useTranslation()
  const locale = interfaceLocale(language)
  const vm = useSharedEventViewModel()
  const { event } = vm

  return (
    <div className="mx-auto max-w-2xl py-6 px-3 sm:px-4">
      {vm.isLoading ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm font-semibold text-slate-500 shadow-xs dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
          {t('calendar.shared.loading')}
        </div>
      ) : vm.errorMessage || !event ? (
        <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs dark:border-rose-900/40 dark:bg-white/5 space-y-4">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
            <Icon className="size-6" name="calendar" />
          </div>
          <h1 className="text-base font-bold text-slate-900 dark:text-white">
            {t('calendar.shared.notFoundTitle')}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {vm.errorMessage || t('calendar.shared.notFoundDesc')}
          </p>
          <button
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            onClick={vm.navigateToCalendar}
            type="button"
          >
            {t('calendar.shared.backToMyCalendar')}
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-white/10 dark:bg-white/5">
          <div className="h-2.5 w-full" style={{ backgroundColor: event.color || DEFAULT_CALENDAR_COLOR }} />
          <div className="space-y-5 p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                  {t('calendar.shared.sharedBadge')}
                </span>
                <h1 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                  {event.title}
                </h1>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t('calendar.shared.creatorLabel')}{' '}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{event.creator.fullName}</span>
                </p>
              </div>
              <button
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
                onClick={vm.navigateToCalendar}
                type="button"
              >
                {t('calendar.shared.openCalendar')}
              </button>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-xs dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
                <Icon className="size-4 shrink-0 text-slate-400" name="clock" />
                <span className="font-semibold">
                  {formatEventTimeRange(event.startDate, event.endDate, event.isAllDay, locale)}
                </span>
              </div>

              {event.recurrence && event.recurrence.frequency !== 'none' && (
                <div className="flex items-center gap-2.5 text-blue-700 dark:text-blue-300">
                  <Icon className="size-4 shrink-0" name="calendar" />
                  <span className="font-semibold">
                    {t('calendar.shared.recurringLabel')} (
                    {event.recurrence.frequency === 'daily'
                      ? t('calendar.event.repeatDaily')
                      : event.recurrence.frequency === 'weekly'
                        ? t('calendar.event.repeatWeekly')
                        : event.recurrence.frequency === 'monthly'
                          ? t('calendar.event.repeatMonthly')
                          : event.recurrence.frequency === 'yearly'
                            ? t('calendar.event.repeatYearly')
                            : event.recurrence.frequency === 'weekdays'
                              ? t('calendar.event.repeatWeekdays')
                              : t('calendar.shared.recurringCustom')}
                    ) {t('calendar.shared.recurringDescSuffix')}
                  </span>
                </div>
              )}

              {event.location && (
                <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
                  <Icon className="size-4 shrink-0 text-slate-400" name="calendar" />
                  <span>{t('calendar.shared.locationPrefix', { location: event.location })}</span>
                </div>
              )}

              {event.onlineMeetingUrl && (
                <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-200">
                  <Icon className="size-4 shrink-0 text-slate-400" name="calendar" />
                  <a
                    className="truncate text-blue-600 hover:underline dark:text-blue-400"
                    href={event.onlineMeetingUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {event.onlineMeetingUrl}
                  </a>
                </div>
              )}

              {event.description && (
                <p className="pt-2 border-t border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                  {event.description}
                </p>
              )}
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-white/10">
              {event.viewerStatus === 'owner' && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-blue-50/70 p-3.5 text-xs dark:bg-blue-950/30">
                  <span className="font-semibold text-blue-900 dark:text-blue-200">
                    {t('calendar.shared.creatorHint')}
                  </span>
                  <button
                    className="shrink-0 rounded-lg bg-blue-600 px-3.5 py-1.5 font-bold text-white hover:bg-blue-700"
                    onClick={vm.navigateToCalendar}
                    type="button"
                  >
                    {t('calendar.shared.manageOnCalendar')}
                  </button>
                </div>
              )}

              {event.viewerStatus === 'accepted' && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3.5 text-xs dark:bg-emerald-950/30">
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                    {t('calendar.shared.acceptedBanner')}
                  </span>
                  <button
                    className="shrink-0 rounded-lg bg-emerald-600 px-3.5 py-1.5 font-bold text-white hover:bg-emerald-700"
                    onClick={vm.navigateToCalendar}
                    type="button"
                  >
                    {t('calendar.shared.viewOnCalendar')}
                  </button>
                </div>
              )}

              {event.viewerStatus === 'pending_invite' && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-blue-50 p-3.5 text-xs dark:bg-blue-950/30">
                  <span className="font-semibold text-blue-800 dark:text-blue-200">
                    {t('calendar.shared.invitedBanner')}
                  </span>
                  <button
                    className="shrink-0 rounded-lg bg-blue-600 px-4 py-1.5 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                    disabled={vm.isSubmitting}
                    onClick={() => void vm.handleAcceptInvite()}
                    type="button"
                  >
                    {vm.isSubmitting ? t('calendar.common.processing') : t('calendar.shared.acceptInvite')}
                  </button>
                </div>
              )}

              {event.viewerStatus === 'pending_request' && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-3.5 text-xs dark:bg-amber-950/30">
                  <span className="font-semibold text-amber-800 dark:text-amber-300">
                    {t('calendar.shared.pendingBanner')}
                  </span>
                  <button
                    className="shrink-0 rounded-lg border border-rose-200 bg-white px-3.5 py-1.5 font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/40 dark:bg-white/5 dark:text-rose-400"
                    disabled={vm.isSubmitting}
                    onClick={() => void vm.handleCancelRequest()}
                    type="button"
                  >
                    {vm.isSubmitting ? t('calendar.shared.canceling') : t('calendar.shared.cancelRequest')}
                  </button>
                </div>
              )}

              {(event.viewerStatus === 'none' || event.viewerStatus === 'rejected') && (
                <div className="space-y-3">
                  {event.viewerStatus === 'rejected' && (
                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      {t('calendar.shared.rejectedBanner')}
                    </p>
                  )}
                  <textarea
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-800 outline-hidden focus:border-blue-600 focus:bg-white dark:focus:bg-[#071c3d] dark:border-white/10 dark:bg-white/5 dark:text-white"
                    maxLength={300}
                    onChange={(e) => vm.setJoinMessage(e.target.value)}
                    placeholder={t('calendar.shared.messagePlaceholder')}
                    rows={2}
                    value={vm.joinMessage}
                  />
                  <div className="flex justify-end">
                    <button
                      className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
                      disabled={vm.isSubmitting}
                      onClick={() => void vm.handleRequestJoin()}
                      type="button"
                    >
                      {vm.isSubmitting ? t('calendar.shared.sending') : t('calendar.shared.requestJoin')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
