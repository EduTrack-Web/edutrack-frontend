import { Icon } from '@/shared/components/Icon'
import { ThemeSelect } from '@/shared/components/ThemeSelect'
import type { CalendarEvent, EventJoinRequestItem } from '@/modules/calendar/models/calendar.types'
import type { CalendarTranslateFn } from '@/modules/calendar/models/calendarViewUtils'
import type { useEventModalViewModel } from '@/modules/calendar/viewmodels/useEventModalViewModel'

export interface GooglePersonEntry {
  label: string
  person?: {
    email?: string
    displayName?: string
  } | null
}

interface EventAttendeesSectionProps {
  vm: ReturnType<typeof useEventModalViewModel>
  isTask: boolean
  googleSource?: CalendarEvent['googleSource']
  googlePeople: GooglePersonEntry[]
  joinRequests?: EventJoinRequestItem[]
  t: CalendarTranslateFn
}

export function EventAttendeesSection({
  vm,
  isTask,
  googleSource,
  googlePeople,
  joinRequests = [],
  t,
}: EventAttendeesSectionProps) {
  const pendingRequests = joinRequests.filter((r) => r.status === 'pending')

  return (
    <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-white/10">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center text-slate-400">
          <Icon className="size-4.5" name="account" />
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          {googlePeople.map(({ label, person }) =>
            person?.email || person?.displayName ? (
              <div
                className="flex flex-wrap items-baseline gap-1.5 text-xs text-slate-500 dark:text-slate-400"
                key={label}
              >
                <span className="font-semibold text-slate-700 dark:text-slate-300">{label}:</span>
                <span className="break-all font-medium text-blue-600 dark:text-blue-400">
                  {person.displayName || person.email}
                </span>
                {person.displayName && person.email && person.displayName !== person.email && (
                  <span className="break-all">({person.email})</span>
                )}
              </div>
            ) : null,
          )}
          {!googleSource && vm.creatorEmail && (
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                {t('calendar.event.creatorLabel')}
              </span>
              <span className="font-medium text-blue-600 dark:text-blue-400">{vm.creatorEmail}</span>
            </div>
          )}
          {vm.canInviteOthers ? (
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <input
                aria-describedby={vm.guestEmailError ? 'guest-email-error' : undefined}
                aria-invalid={Boolean(vm.guestEmailError)}
                className={`min-w-0 flex-1 rounded-xl border bg-slate-50/70 px-3 py-1.5 text-xs text-slate-800 outline-hidden transition-all focus:bg-white dark:focus:bg-[#071c3d] dark:bg-white/5 dark:text-white ${
                  vm.guestEmailError
                    ? 'border-rose-500 focus:border-rose-500'
                    : 'border-slate-200 focus:border-blue-600 dark:border-white/10'
                }`}
                onChange={(e) => vm.setNewGuestEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void vm.handleAddGuest()
                  }
                }}
                placeholder={t('calendar.event.invitePlaceholder')}
                type="text"
                value={vm.newGuestEmail}
              />
              <button
                className="shrink-0 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-blue-700 active:scale-95 disabled:opacity-60"
                disabled={vm.isResolvingGuest}
                onClick={() => void vm.handleAddGuest()}
                type="button"
              >
                {vm.isResolvingGuest ? t('calendar.event.checkingGuest') : t('calendar.event.inviteButton')}
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">{t('calendar.event.guestCannotInviteNotice')}</p>
          )}
          {!isTask && vm.selectedCategorySharedCount > 0 && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('calendar.event.parentSharedNotice', { count: vm.selectedCategorySharedCount })}
            </p>
          )}
          {vm.guestEmailError && (
            <p className="text-xs font-semibold text-rose-500" id="guest-email-error">
              {vm.guestEmailError}
            </p>
          )}

          {(vm.canManageGuests || vm.guests.length > 0) && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-white/10 dark:bg-white/5">
              {vm.canManageGuests && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {t('calendar.event.guestPermissionsLabel')}
                  </span>
                  <label
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-xs transition-colors select-none ${
                      vm.guestCanModify
                        ? 'border-blue-500/40 bg-blue-50/80 text-blue-700 dark:border-blue-400/40 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100/70 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                    }`}
                  >
                    <input
                      checked={vm.guestCanModify}
                      className="size-3.5 rounded-sm accent-blue-600"
                      onChange={(e) => vm.handleToggleAllGuestCanModify(e.target.checked)}
                      type="checkbox"
                    />
                    <span>{t('calendar.event.permModify')}</span>
                  </label>
                  <label
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-xs transition-colors select-none ${
                      vm.guestCanInviteOthers
                        ? 'border-blue-500/40 bg-blue-50/80 text-blue-700 dark:border-blue-400/40 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100/70 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                    }`}
                  >
                    <input
                      checked={vm.guestCanInviteOthers}
                      className="size-3.5 rounded-sm accent-blue-600"
                      onChange={(e) => vm.handleToggleAllGuestCanInviteOthers(e.target.checked)}
                      type="checkbox"
                    />
                    <span>{t('calendar.event.permInvite')}</span>
                  </label>
                  <label
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-xs transition-colors select-none ${
                      vm.guestCanSeeGuestList
                        ? 'border-blue-500/40 bg-blue-50/80 text-blue-700 dark:border-blue-400/40 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100/70 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                    }`}
                  >
                    <input
                      checked={vm.guestCanSeeGuestList}
                      className="size-3.5 rounded-sm accent-blue-600"
                      onChange={(e) => vm.handleToggleAllGuestCanSeeGuestList(e.target.checked)}
                      type="checkbox"
                    />
                    <span>{t('calendar.event.permSeeList')}</span>
                  </label>
                </div>
              )}

              {vm.guests.length > 0 && (
                <div
                  className={
                    vm.canManageGuests ? 'mt-2 border-t border-slate-200/70 pt-2 dark:border-white/10' : ''
                  }
                >
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 select-none dark:text-slate-300">
                    <input
                      checked={vm.sendInviteEmails}
                      className="size-3.5 rounded-sm accent-blue-600"
                      onChange={(e) => vm.setSendInviteEmails(e.target.checked)}
                      type="checkbox"
                    />
                    <span>{t('calendar.event.sendInviteEmails')}</span>
                  </label>
                </div>
              )}
            </div>
          )}

          {vm.isOwner && !isTask && pendingRequests.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                {t('calendar.event.joinRequestsTitle', { count: pendingRequests.length })}
              </span>
              <div className="space-y-1.5">
                {pendingRequests.map((req) => (
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/60 bg-white px-2.5 py-1.5 text-xs dark:border-white/10 dark:bg-white/5"
                    key={req.id}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800 dark:text-white">
                        {req.fullName || req.email}{' '}
                        <span className="font-normal text-slate-400">({req.email})</span>
                      </p>
                      {req.message && (
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          &ldquo;{req.message}&rdquo;
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                        disabled={vm.handlingRequestId === req.id}
                        onClick={() => void vm.handleRespondJoinRequest(req.id, 'approved')}
                        type="button"
                      >
                        {t('calendar.event.approveRequest')}
                      </button>
                      <button
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:hover:bg-white/15 disabled:opacity-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                        disabled={vm.handlingRequestId === req.id}
                        onClick={() => void vm.handleRespondJoinRequest(req.id, 'rejected')}
                        type="button"
                      >
                        {t('calendar.event.rejectRequest')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {vm.canSeeGuestList ? (
            vm.guests.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {vm.guests.map((g) => (
                  <span
                    className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-white/10 dark:text-slate-200"
                    key={g.email}
                  >
                    <span className="min-w-0 break-all">{g.email}</span>
                    {g.status === 'accepted' ? (
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        {t('calendar.event.guestAccepted')}
                      </span>
                    ) : g.status === 'declined' ? (
                      <span className="text-[10px] font-bold text-rose-500">
                        {t('calendar.event.guestDeclined')}
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                        {t('calendar.event.guestPending')}
                      </span>
                    )}
                    {vm.canManageGuests ? (
                      <ThemeSelect
                        align="right"
                        ariaLabel={t('calendar.event.guestPermAria', { email: g.email })}
                        className="rounded-lg px-2 py-0.5 text-[10px]"
                        onChange={(value) =>
                          vm.handleChangeGuestPermissionLevel(
                            g.email,
                            value as 'viewer' | 'inviter' | 'editor',
                          )
                        }
                        options={[
                          { value: 'viewer', label: t('calendar.event.guestPermViewer') },
                          { value: 'inviter', label: t('calendar.event.guestPermInviter') },
                          { value: 'editor', label: t('calendar.event.guestPermEditor') },
                        ]}
                        size="compact"
                        value={
                          g.canModify
                            ? 'editor'
                            : g.canInviteOthers !== false
                              ? 'inviter'
                              : 'viewer'
                        }
                      />
                    ) : (
                      <span
                        className={`text-[10px] font-bold ${
                          g.canModify
                            ? 'text-blue-600 dark:text-blue-400'
                            : g.canInviteOthers !== false
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        •{' '}
                        {g.canModify
                          ? t('calendar.event.guestPermEditor')
                          : g.canInviteOthers !== false
                            ? t('calendar.event.guestPermInviter')
                            : t('calendar.event.guestPermViewer')}
                      </span>
                    )}
                    {vm.canManageGuests && (
                      <button
                        aria-label={t('calendar.event.removeGuestAria', { email: g.email })}
                        className="ml-0.5 text-slate-400 hover:text-rose-600"
                        onClick={() => vm.handleRequestRemoveGuest(g.email)}
                        type="button"
                      >
                        <Icon className="size-3" name="close" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )
          ) : (
            <p className="text-xs text-slate-400 italic">{t('calendar.event.hiddenGuestList')}</p>
          )}
        </div>
      </div>
    </div>
  )
}
