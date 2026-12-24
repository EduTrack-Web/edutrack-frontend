import { findGoogleAccount, writableGoogleCalendars } from '@/modules/calendar/models/googleAccounts'
import { useGoogleCalendarAccounts } from '@/modules/calendar/viewmodels/useGoogleCalendarAccounts'
import { GoogleAccountAvatar } from '@/modules/calendar/views/components/GoogleAccountAvatar'
import { useEffect, useRef, useState } from 'react'
import { Copy } from 'lucide-react'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '../../../../shared/components/Icon'
import { ThemeSelect } from '../../../../shared/components/ThemeSelect'
import type { CalendarCategory, CalendarEvent, EventPriority } from '../../models/calendar.types'
import { resolveEventBaseId } from '../../models/calendarHelpers'
import { formatGoogleCalendarDisplayName } from '../../models/googleCalendarSync'
import { useEventModalViewModel } from '../../viewmodels/useEventModalViewModel'
import { COMMON_TIMEZONES, PRIORITY_CONFIG, UNIFIED_EVENT_COLORS } from '../../models/calendarConstants'
import { CalendarConfirmDialog } from './CalendarConfirmDialog'
import { RecurringConfirmationDialog } from './RecurringConfirmationDialog'
import { RecurrenceScopeModal } from './RecurrenceScopeModal'
import { ConfirmDeleteGoogleEventModal } from './ConfirmDeleteGoogleEventModal'
import { ReadOnlyEventDetailCard } from './ReadOnlyEventDetailCard'
import { EventShareModal } from './EventShareModal'
import { EventAiQuickFillSection } from './EventAiQuickFillSection'
import { EventAttendeesSection } from './EventAttendeesSection'
import { EventRemindersSection } from './EventRemindersSection'
import { EventTimeRecurrenceSection } from './EventTimeRecurrenceSection'
import { EventCustomRecurrenceModal } from './EventCustomRecurrenceModal'
import { CalendarEventLinkedNotes } from './CalendarEventLinkedNotes'
import { useCalendarEventLinkedNotes } from '../../viewmodels/useCalendarEventLinkedNotes'

interface EventModalProps {
  isOpen: boolean
  initialEvent?: CalendarEvent | null
  duplicateSourceEvent?: CalendarEvent | null
  initialDate?: Date | null
  isFirstOccurrence?: boolean
  categories: CalendarCategory[]
  onClose: () => void
  onSaved: () => void
  onOpenCreateCategory?: () => void
  onDuplicate?: (event: CalendarEvent) => void
}

const PRIORITY_ITEMS: { value: EventPriority; labelKey: 'calendar.event.priority.urgent' | 'calendar.event.priority.high' | 'calendar.event.priority.medium' | 'calendar.event.priority.low'; dotColor: string }[] = [
  { value: 'urgent', labelKey: 'calendar.event.priority.urgent', dotColor: 'bg-red-500' },
  { value: 'high', labelKey: 'calendar.event.priority.high', dotColor: 'bg-amber-500' },
  { value: 'medium', labelKey: 'calendar.event.priority.medium', dotColor: 'bg-blue-500' },
  { value: 'low', labelKey: 'calendar.event.priority.low', dotColor: 'bg-slate-400' },
]

export function EventModal(props: EventModalProps) {
  const { isOpen, initialEvent, duplicateSourceEvent, onClose: originalOnClose, onOpenCreateCategory, onDuplicate } = props
  const { t, language } = useTranslation()
  const [formTouch, setFormTouch] = useState<{ eventId: string; touched: boolean }>({ eventId: '', touched: false })
  const baseEventId = resolveEventBaseId(initialEvent)
  const linkedNotesVm = useCalendarEventLinkedNotes(baseEventId, {
    staged: true,
    // Bản sao giữ các liên kết ghi chú của bản gốc (người dùng vẫn gỡ được trước khi lưu).
    copyFromEventId:
      isOpen && !initialEvent && duplicateSourceEvent ? duplicateSourceEvent.id.split('__occ_')[0] : undefined,
  })
  const onClose = () => {
    setFormTouch({ eventId: '', touched: false })
    linkedNotesVm.resetDraft()
    originalOnClose()
  }
  const vm = useEventModalViewModel({
    ...props,
    duplicateSourceEvent,
    duplicateTitlePrefix: t('calendar.event.duplicateTitlePrefix'),
    hasPendingLinkedNotesChanges: linkedNotesVm.hasPendingChanges,
    onCommitLinkedNotes: linkedNotesVm.commitChanges,
    onClose,
  })
  const googleAccounts = useGoogleCalendarAccounts(isOpen)
  const eventGoogleAccount = findGoogleAccount(googleAccounts, initialEvent?.googleSource?.accountEmail)
  // Sự kiện của Google giữ nguyên lịch; sự kiện EduTrack do mình tạo được chuyển sang lịch Google ghi được.
  const canChooseGoogle = !initialEvent || (vm.isOwner && initialEvent.syncOrigin !== 'google' && !initialEvent.googleSource)
  const googleTargets = canChooseGoogle && vm.entryType === 'event' ? writableGoogleCalendars(googleAccounts) : []
  const selectedGoogleTarget = googleTargets.find((target) => target.value === vm.calendarId)
  // Lịch Google đang chọn quyết định màu mặc định, giống lịch EduTrack.
  const activeColor = (!vm.color && selectedGoogleTarget?.calendar.backgroundColor) || vm.activeColor
  // Khi danh sách có cả lịch Google, lịch của EduTrack mang biểu tượng EduTrack để phân biệt.
  const eduTrackMark = googleTargets.length > 0
    ? <img alt="EduTrack" className="size-4 shrink-0" src="/favicon.svg" />
    : null
  const [showTooltip, setShowTooltip] = useState(false)
  const [pendingGoogleDeleteScope, setPendingGoogleDeleteScope] = useState<
    'local_only' | 'both' | null
  >(null)
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)
  const [isCalendarDropdownOpen, setIsCalendarDropdownOpen] = useState(false)
  const formEventId = initialEvent?.id ?? ''
  const hasTouchedEventForm = formTouch.eventId === formEventId && formTouch.touched
  const markEventFormTouched = () => setFormTouch({ eventId: formEventId, touched: true })
  const titleInputRef = useRef<HTMLInputElement>(null)
  const calendarDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isCalendarDropdownOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (calendarDropdownRef.current && !calendarDropdownRef.current.contains(e.target as Node)) {
        setIsCalendarDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [isCalendarDropdownOpen])

  useEffect(() => {
    if (isOpen && vm.canModify) {
      const timer = window.setTimeout(() => {
        if (titleInputRef.current) {
          titleInputRef.current.focus()
          const len = titleInputRef.current.value.length
          titleInputRef.current.setSelectionRange(len, len)
        }
      }, 60)
      return () => window.clearTimeout(timer)
    }
  }, [isOpen, vm.canModify])

  if (!isOpen) return null

  const isTask = vm.entryType === 'task'
  const isEditing = Boolean(initialEvent)
  const isFirstOccurrence =
    props.isFirstOccurrence ??
    (!initialEvent ||
      !props.initialDate ||
      props.initialDate.toDateString() === new Date(initialEvent.startDate).toDateString() ||
      props.initialDate.getTime() <= new Date(initialEvent.startDate).getTime())
  const isReadOnlyDetail = Boolean(isEditing && initialEvent && !vm.canModify && !vm.canInviteOthers)
  const googleSource = initialEvent?.googleSource
  const googlePeople = googleSource ? [
    { label: t('calendar.google.organizer'), person: googleSource.organizer },
    { label: t('calendar.google.creator'), person: googleSource.creator },
  ] : []

  const sharedActionModals = (
    <>
      {vm.confirmation && <RecurringConfirmationDialog confirmation={vm.confirmation} />}

      {vm.showDeleteConfirm && vm.isGoogleLinked && !pendingGoogleDeleteScope && (
        <ConfirmDeleteGoogleEventModal
          writeBack={eventGoogleAccount?.syncToGoogleEnabled ?? true}
          isDeleting={vm.isDeleting}
          isOpen={true}
          isReadOnly={vm.isGoogleReadOnly}
          onClose={() => {
            setPendingGoogleDeleteScope(null)
            vm.setShowDeleteConfirm(false)
          }}
          onConfirm={(scope) => {
            if (!vm.isRecurring) {
              void vm.handleDeleteEvent('all', scope)
              return
            }
            setPendingGoogleDeleteScope(scope)
          }}
          title={vm.title || t(isTask ? 'calendar.event.itemTask' : 'calendar.event.itemEvent')}
        />
      )}

      {vm.showDeleteConfirm && vm.isRecurring && (!vm.isGoogleLinked || pendingGoogleDeleteScope !== null) && initialEvent && (
        <RecurrenceScopeModal
          action="delete"
          entryType={vm.entryType}
          isFirstOccurrence={isFirstOccurrence}
          isOpen={vm.showDeleteConfirm}
          isSubmitting={vm.isDeleting}
          onCancel={() => {
            setPendingGoogleDeleteScope(null)
            vm.setShowDeleteConfirm(false)
          }}
          onConfirm={(mode) => {
            const scope = pendingGoogleDeleteScope ?? undefined
            setPendingGoogleDeleteScope(null)
            void vm.handleDeleteEvent(mode, scope)
          }}
          targetDate={props.initialDate ?? new Date(initialEvent.startDate)}
          title={vm.title}
        />
      )}

      <CalendarConfirmDialog
        cancelLabel={t('calendar.common.cancel')}
        confirmLabel={vm.isDeleting ? t('calendar.event.deleting') : t('calendar.event.confirmDelete')}
        description={t('calendar.event.deleteConfirmDesc', {
          title: vm.title || t(isTask ? 'calendar.event.itemTask' : 'calendar.event.itemEvent'),
        })}
        iconName="trash"
        isOpen={Boolean(vm.showDeleteConfirm && !vm.isRecurring && !vm.isGoogleLinked)}
        isSubmitting={vm.isDeleting}
        onCancel={() => vm.setShowDeleteConfirm(false)}
        onConfirm={() => void vm.handleDeleteEvent('all')}
        title={t('calendar.event.deleteTitle', { item: t(isTask ? 'calendar.event.itemTask' : 'calendar.event.itemEvent') })}
      />

      <CalendarConfirmDialog
        cancelLabel={t('calendar.common.cancel')}
        confirmLabel={vm.isDeleting ? t('calendar.event.leaving') : t('calendar.event.confirmLeave')}
        description={
          <>
            {vm.isRecurring ? t('calendar.event.leaveRecurringPrefix') : t('calendar.event.leaveSinglePrefix')}{' '}
            {t(isTask ? 'calendar.event.itemTask' : 'calendar.event.itemEvent')} <strong>“{vm.title}”</strong>{' '}
            {t('calendar.event.leaveSuffix')}
          </>
        }
        iconName="close"
        isOpen={vm.showLeaveConfirm}
        isSubmitting={vm.isDeleting}
        onCancel={() => vm.setShowLeaveConfirm(false)}
        onConfirm={() => void vm.handleConfirmLeaveEvent()}
        title={vm.isRecurring ? t('calendar.event.leaveRecurringTitle') : t('calendar.event.leaveSingleTitle')}
      />
    </>
  )

  if (isReadOnlyDetail && initialEvent) {
    const calendarLabel =
      (googleSource?.calendarName ? formatGoogleCalendarDisplayName(googleSource.calendarName, language, googleSource.accountEmail) : '') ||
      googleSource?.accountEmail ||
      props.categories.find((c) => c.id === vm.calendarId)?.name ||
      initialEvent.calendar?.name ||
      t('calendar.event.personalCalendar')
    const resolvedTimeZone = vm.timeZone || initialEvent.timeZone || 'Asia/Ho_Chi_Minh'
    const hasChildDialogOpen = Boolean(
      vm.showDeleteConfirm ||
      vm.showLeaveConfirm ||
      vm.confirmation ||
      pendingGoogleDeleteScope,
    )

    return (
      <>
        <ReadOnlyEventDetailCard
          activeTimeZone={resolvedTimeZone}
          calendarLabel={calendarLabel}
          canRemove={Boolean(vm.isOwner)}
          canSeeGuestList={vm.canSeeGuestList}
          color={activeColor}
          event={initialEvent}
          guests={vm.guests}
          guestStatus={vm.guestStatus}
          hasChildDialogOpen={hasChildDialogOpen}
          isDeleting={vm.isDeleting}
          isGuest={vm.isGuest}
          isSubmitting={vm.isSubmitting}
          onClose={onClose}
          onDuplicate={onDuplicate ? () => onDuplicate(initialEvent) : undefined}
          onRequestDelete={() => vm.setShowDeleteConfirm(true)}
          onRequestLeave={() => vm.setShowLeaveConfirm(true)}
          onRespondInvite={(status) => void vm.handleRespondInvite(status)}
          recurrenceLabel={vm.recurrenceFreq !== 'none' ? vm.getRecurrenceLabel() : undefined}
          removeLabel={vm.isGoogleLinked ? t('calendar.event.removeFromEduTrack') : t('calendar.event.deleteEventAction')}
        >
          <CalendarEventLinkedNotes eventId={baseEventId} />
        </ReadOnlyEventDetailCard>
        {sharedActionModals}
      </>
    )
  }

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-2xs transition-opacity sm:p-6"
      role="dialog"
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/10 dark:bg-[#021024]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-3.5 dark:border-white/10">
          <div className="flex items-center gap-2">
            <button
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${!isTask
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                } ${!vm.canModify || (isEditing && isTask) ? 'opacity-50 cursor-default' : ''}`}
              disabled={!vm.canModify || (isEditing && isTask)}
              onClick={() => vm.handleTabChange('event')}
              type="button"
            >
              <Icon className="size-3.5" name="calendar" />
              <span>{t('calendar.event.tabEvent')}</span>
            </button>
            <button
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${isTask
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                } ${!vm.canModify || (isEditing && !isTask) ? 'opacity-50 cursor-default' : ''}`}
              disabled={!vm.canModify || (isEditing && !isTask)}
              onClick={() => vm.handleTabChange('task')}
              type="button"
            >
              <Icon className="size-3.5" name="clock" />
              <span>{t('calendar.event.tabTask')}</span>
            </button>
          </div>

          <button
            aria-label={t('calendar.common.close')}
            className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
            onClick={onClose}
            type="button"
          >
            <Icon className="size-4.5" name="close" />
          </button>
        </div>

        <form
          className="gcal-scrollbar flex-1 space-y-4 overflow-y-auto p-4 sm:p-6"
          noValidate
          onChangeCapture={markEventFormTouched}
          onClickCapture={(event) => {
            const target = event.target as HTMLElement
            if (target.closest('button') && !target.closest('[data-note-link-section]')) markEventFormTouched()
          }}
          onSubmit={vm.handleSubmit}
        >
          {!isEditing && !vm.isGoogleReadOnly && (
            <EventAiQuickFillSection
              aiError={vm.aiError}
              aiPrompt={vm.aiPrompt}
              isParsingAi={vm.isParsingAi}
              onChangeAiPrompt={vm.setAiPrompt}
              onParseWithAi={() => void vm.handleParseWithAi()}
              t={t}
            />
          )}
          {vm.isGoogleReadOnly && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
              {t('calendar.event.googleReadOnlyNotice')}
            </div>
          )}

          {vm.generalError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-600 dark:border-rose-900/40 dark:bg-rose-950/40 dark:text-rose-300">
              {vm.generalError}
            </div>
          )}

          {vm.isGuest && vm.guestStatus !== 'accepted' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-900/40 dark:bg-blue-950/30">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-blue-600 text-white">
                  <Icon className="size-4" name="account" />
                </span>
                <div>
                  <p className="text-xs font-bold text-blue-950 dark:text-blue-100">
                    {t('calendar.event.guestBannerTitle')}
                  </p>
                  <p className="text-[11px] text-blue-700 dark:text-blue-300">
                    {t('calendar.event.guestStatusLabel')}{' '}
                    <span className="font-extrabold">
                      {vm.guestStatus === 'declined'
                        ? t('calendar.event.guestStatusDeclined')
                        : t('calendar.event.guestStatusPending')}
                    </span>
                    {!vm.canModify && t('calendar.event.readOnlySuffix')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                {vm.guestStatus === 'pending' && (
                  <>
                    <button
                      className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-blue-700 active:scale-95 disabled:opacity-50"
                      disabled={vm.isSubmitting}
                      onClick={() => void vm.handleRespondInvite('accepted')}
                      type="button"
                    >
                      {t('calendar.readOnly.accept')}
                    </button>
                    <button
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 active:scale-95 dark:border-white/10 dark:bg-white/10 dark:text-slate-200 disabled:opacity-50"
                      disabled={vm.isSubmitting}
                      onClick={() => void vm.handleRespondInvite('declined')}
                      type="button"
                    >
                      {t('calendar.readOnly.decline')}
                    </button>
                  </>
                )}

                {vm.guestStatus === 'declined' && (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-xl bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                      {t('calendar.event.declinedBadge')}
                    </span>
                    <button
                      className="rounded-xl bg-blue-600 px-3 py-1 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-blue-700 active:scale-95 disabled:opacity-50"
                      disabled={vm.isSubmitting}
                      onClick={() => void vm.handleRespondInvite('accepted')}
                      type="button"
                    >
                      {t('calendar.readOnly.rejoin')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <div>
            <input
              ref={titleInputRef}
              aria-describedby={vm.errors.title ? 'title-error' : undefined}
              aria-invalid={Boolean(vm.errors.title)}
              className={`w-full border-0 border-b pb-2 text-xl font-bold text-slate-900 placeholder:text-slate-400 dark:text-white disabled:opacity-75 disabled:cursor-default outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 shadow-none transition-colors ${vm.errors.title
                ? 'border-rose-500 focus:border-rose-500 dark:border-rose-500 dark:focus:border-rose-500'
                : 'border-slate-200 focus:border-slate-400 dark:border-white/15 dark:focus:border-white/30'
                }`}
              style={{ outline: 'none', boxShadow: 'none' }}
              disabled={!vm.canModify}
              onChange={(e) => vm.setTitle(e.target.value)}
              placeholder={t(isTask ? 'calendar.event.titleTaskPlaceholder' : 'calendar.event.titleEventPlaceholder')}
              type="text"
              value={vm.title}
            />
            {vm.errors.title && (
              <p className="mt-1.5 text-xs font-semibold text-rose-500" id="title-error">
                {vm.errors.title}
              </p>
            )}
          </div>

          {!isTask ? (
            <div className="space-y-4">
              <EventTimeRecurrenceSection
                canModify={vm.canModify}
                endDate={vm.endDate}
                endTime={vm.endTime}
                errors={vm.errors}
                isAllDay={vm.isAllDay}
                mode="event"
                onAllDayChange={vm.setIsAllDay}
                onEndDateChange={vm.setEndDate}
                onEndTimeChange={vm.setEndTime}
                onOpenCustomRecurrence={() => vm.setIsCustomRecurrenceOpen(true)}
                onSelectRecurrence={vm.handleSelectRecurrence}
                onStartDateChange={vm.setStartDate}
                onStartTimeChange={vm.setStartTime}
                recurrenceFreq={vm.recurrenceFreq}
                recurrenceLabel={vm.getRecurrenceLabel()}
                startDate={vm.startDate}
                startTime={vm.startTime}
              />

              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center text-slate-400">
                    <Icon className="size-4.5" name="link" />
                  </span>
                  <input
                    aria-describedby={vm.errors.onlineMeetingUrl ? 'online-meeting-url-error' : undefined}
                    aria-invalid={Boolean(vm.errors.onlineMeetingUrl)}
                    className={`w-full rounded-xl border bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-hidden transition-all focus:bg-white dark:focus:bg-[#071c3d] dark:bg-white/5 dark:text-white disabled:opacity-75 disabled:cursor-default ${vm.errors.onlineMeetingUrl
                      ? 'border-rose-500 focus:border-rose-500'
                      : 'border-slate-200 focus:border-blue-600 dark:border-white/10'
                      }`}
                    disabled={!vm.canModify}
                    onChange={(e) => vm.setOnlineMeetingUrl(e.target.value)}
                    placeholder={t('calendar.event.meetingPlaceholder')}
                    type="url"
                    value={vm.onlineMeetingUrl}
                  />
                </div>
                {vm.errors.onlineMeetingUrl && (
                  <p className="pl-11 text-xs font-semibold text-rose-500" id="online-meeting-url-error">
                    {vm.errors.onlineMeetingUrl}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center text-slate-400">
                    <Icon className="size-4.5" name="mapPin" />
                  </span>
                  <input
                    aria-describedby={vm.errors.location ? 'location-error' : undefined}
                    aria-invalid={Boolean(vm.errors.location)}
                    className={`w-full rounded-xl border bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-hidden transition-all focus:bg-white dark:focus:bg-[#071c3d] dark:bg-white/5 dark:text-white disabled:opacity-75 disabled:cursor-default ${vm.errors.location
                      ? 'border-rose-500 focus:border-rose-500'
                      : 'border-slate-200 focus:border-blue-600 dark:border-white/10'
                      }`}
                    disabled={!vm.canModify}
                    onChange={(e) => vm.setLocation(e.target.value)}
                    placeholder={t('calendar.event.locationPlaceholder')}
                    type="text"
                    value={vm.location}
                  />
                </div>
                {vm.errors.location && (
                  <p className="pl-11 text-xs font-semibold text-rose-500" id="location-error">
                    {vm.errors.location}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <EventTimeRecurrenceSection
                canModify={vm.canModify}
                endDate={vm.endDate}
                endTime={vm.endTime}
                errors={vm.errors}
                isAllDay={vm.isAllDay}
                mode="task"
                onAllDayChange={vm.setIsAllDay}
                onEndDateChange={vm.setEndDate}
                onEndTimeChange={vm.setEndTime}
                onOpenCustomRecurrence={() => vm.setIsCustomRecurrenceOpen(true)}
                onSelectRecurrence={vm.handleSelectRecurrence}
                onStartDateChange={vm.setStartDate}
                onStartTimeChange={vm.setStartTime}
                recurrenceFreq={vm.recurrenceFreq}
                recurrenceLabel={vm.getRecurrenceLabel()}
                startDate={vm.startDate}
                startTime={vm.startTime}
              />

              {vm.recurrenceFreq !== 'none' ? (
                <p className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-[11px] italic text-slate-500 dark:border-white/5 dark:bg-white/5 dark:text-slate-400">
                  {t('calendar.event.recurringNoDeadline')}
                </p>
              ) : (
                <div className="space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-white/5 dark:bg-white/5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {t('calendar.event.deadlineTitle')}
                      </span>
                      {vm.hasDeadline && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                          {t('calendar.event.hasDeadlineBadge')}
                        </span>
                      )}
                    </div>

                    <label className="flex cursor-pointer items-center gap-1.5 select-none" htmlFor="toggle-has-deadline">
                      <input
                        checked={vm.hasDeadline}
                        className="size-3.5 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-75 disabled:cursor-default"
                        disabled={!vm.canModify}
                        id="toggle-has-deadline"
                        onChange={(e) => vm.setHasDeadline(e.target.checked)}
                        type="checkbox"
                      />
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{t('calendar.event.setDeadlineToggle')}</span>
                    </label>
                  </div>

                  {vm.hasDeadline ? (
                    <div className="flex items-center gap-2 text-xs">
                      <input
                        aria-label={t('calendar.event.deadlineDateAria')}
                        className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-800 outline-hidden focus:border-blue-600 dark:border-white/10 dark:bg-white/5 dark:text-white disabled:opacity-75 disabled:cursor-default"
                        disabled={!vm.canModify}
                        onChange={(e) => vm.setDeadlineDate(e.target.value)}
                        type="date"
                        value={vm.deadlineDate}
                      />

                      {!vm.isAllDay && (
                        <input
                          aria-label={t('calendar.event.deadlineTimeAria')}
                          className="w-[102px] shrink-0 rounded-lg border border-slate-200 bg-white px-1.5 py-1.5 font-bold text-slate-800 outline-hidden focus:border-blue-600 dark:border-white/10 dark:bg-white/5 dark:text-white disabled:opacity-75 disabled:cursor-default"
                          disabled={!vm.canModify}
                          onChange={(e) => vm.setDeadlineTime(e.target.value)}
                          type="time"
                          value={vm.deadlineTime}
                        />
                      )}

                      {vm.canModify && (
                        <button
                          aria-label={t('calendar.event.clearDeadlineAria')}
                          className="grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                          onClick={() => vm.setHasDeadline(false)}
                          title={t('calendar.event.clearDeadlineTitle')}
                          type="button"
                        >
                          <Icon className="size-3.5" name="close" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                      {t('calendar.event.noDeadlineHint')}
                    </p>
                  )}
                  {vm.errors.deadline && (
                    <p className="text-xs font-semibold text-rose-500">{vm.errors.deadline}</p>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t('calendar.event.priorityTitle')}
                  </span>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    {t('calendar.event.priorityHint')}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PRIORITY_ITEMS.map((item) => {
                    const isSelected = vm.priority === item.value
                    return (
                      <button
                        className={`flex items-center justify-center gap-2 rounded-xl border py-2 px-2 text-xs font-bold transition-all ${isSelected
                          ? 'border-blue-600 bg-blue-50/70 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 ring-2 ring-blue-600/30'
                          : 'border-slate-200 bg-white/70 text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300'
                          } ${!vm.canModify ? 'opacity-70 cursor-default' : ''}`}
                        disabled={!vm.canModify}
                        key={item.value}
                        onClick={() => vm.handleSelectPriority(item.value)}
                        type="button"
                      >
                        <span className={`size-2.5 rounded-full ${item.dotColor}`} />
                        <span>{t(item.labelKey)}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-white/5 dark:bg-white/5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {t('calendar.event.statusProgressTitle')}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${vm.isCompleted
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        }`}
                    >
                      {vm.isCompleted
                        ? t('calendar.event.statusCompletedBadge')
                        : t('calendar.event.statusInProgressBadge')}
                    </span>
                  </div>

                  <label
                    className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 select-none transition-colors ${vm.isCompleted
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                      : 'border-slate-200 bg-white hover:border-emerald-500 dark:border-white/10 dark:bg-white/5'
                      } ${!vm.canModify ? 'cursor-default opacity-70' : ''}`}
                    htmlFor="toggle-task-complete"
                  >
                    <input
                      checked={vm.isCompleted}
                      className="size-4 rounded-sm border-slate-300 text-emerald-600 focus:ring-emerald-500 disabled:cursor-default"
                      disabled={!vm.canModify}
                      id="toggle-task-complete"
                      onChange={() => {
                        if (!vm.handleToggleComplete()) titleInputRef.current?.focus()
                      }}
                      type="checkbox"
                    />
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      {t('calendar.event.statusCompletedToggle')}
                    </span>
                  </label>
                </div>

                {vm.checklistTotalCount > 0 && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span>
                        {t('calendar.event.checklistProgress', {
                          completed: vm.checklistCompletedCount,
                          total: vm.checklistTotalCount,
                        })}
                      </span>
                      <span className="font-bold text-slate-700 dark:text-slate-300">{vm.checklistProgressPercent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                      <div
                        className={`h-full transition-all duration-300 ${vm.checklistProgressPercent === 100
                          ? 'bg-emerald-500'
                          : 'bg-[#548383]'
                          }`}
                        style={{ width: `${vm.checklistProgressPercent}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-1 border-t border-slate-200/60 dark:border-white/5">
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t('calendar.event.checklistTitle')}
                  </span>
                  {vm.errors.checklist && (
                    <p className="text-xs font-semibold text-rose-500">{vm.errors.checklist}</p>
                  )}

                  {vm.checklist.length > 0 && (
                    <div className="space-y-1.5">
                      {vm.checklist.map((item) => (
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-white p-2 shadow-2xs dark:bg-white/5" key={item.id}>
                          <label className="flex flex-1 cursor-pointer items-center gap-2 select-none" htmlFor={`check-${item.id}`}>
                            <input
                              checked={item.isCompleted}
                              className="size-4 rounded-sm border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-75 disabled:cursor-default"
                              disabled={!vm.canModify}
                              id={`check-${item.id}`}
                              onChange={() => vm.handleToggleSubtask(item.id)}
                              type="checkbox"
                            />
                            <span className={`text-xs font-medium ${item.isCompleted ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-800 dark:text-white'}`}>
                              {item.title}
                            </span>
                          </label>
                          {vm.canModify && (
                            <button
                              aria-label={t('calendar.event.removeStepAria')}
                              className="text-slate-400 hover:text-rose-500"
                              onClick={() => vm.handleRemoveSubtask(item.id)}
                              type="button"
                            >
                              <Icon className="size-3.5" name="close" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {vm.canModify && (
                    <div className="flex items-center gap-2">
                      <input
                        aria-describedby={vm.errors.checklist ? 'checklist-error' : undefined}
                        aria-invalid={Boolean(vm.errors.checklist)}
                        className={`flex-1 rounded-lg border bg-white px-3 py-1.5 text-xs text-slate-800 outline-hidden transition-all dark:bg-white/5 dark:text-white ${vm.errors.checklist
                          ? 'border-rose-500 focus:border-rose-500'
                          : 'border-slate-200 focus:border-blue-600 dark:border-white/10'
                          }`}
                        onChange={(e) => vm.setNewSubtaskTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            vm.handleAddSubtask()
                          }
                        }}
                        placeholder={t('calendar.event.addStepPlaceholder')}
                        type="text"
                        value={vm.newSubtaskTitle}
                      />
                      <button
                        className="rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-300 active:scale-95 transition-all dark:bg-white/10 dark:text-white dark:hover:bg-white/20"
                        onClick={vm.handleAddSubtask}
                        type="button"
                      >
                        {t('calendar.event.addStepButton')}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center text-slate-400">
                    <Icon className="size-4.5" name="link" />
                  </span>
                  <input
                    aria-describedby={vm.errors.submissionUrl ? 'submission-url-error' : undefined}
                    aria-invalid={Boolean(vm.errors.submissionUrl)}
                    className={`w-full rounded-xl border bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-hidden transition-all focus:bg-white dark:focus:bg-[#071c3d] dark:bg-white/5 dark:text-white disabled:opacity-75 disabled:cursor-default ${vm.errors.submissionUrl
                      ? 'border-rose-500 focus:border-rose-500'
                      : 'border-slate-200 focus:border-blue-600 dark:border-white/10'
                      }`}
                    disabled={!vm.canModify}
                    onChange={(e) => vm.setSubmissionUrl(e.target.value)}
                    placeholder={t('calendar.event.submissionUrlPlaceholder')}
                    type="url"
                    value={vm.submissionUrl}
                  />
                </div>
                {vm.errors.submissionUrl && (
                  <p className="pl-11 text-xs font-semibold text-rose-500" id="submission-url-error">
                    {vm.errors.submissionUrl}
                  </p>
                )}
              </div>
            </div>
          )}

          <EventRemindersSection
            canModify={vm.canModify}
            error={vm.errors.reminders}
            onAddReminder={vm.handleAddReminder}
            onRemoveReminder={vm.handleRemoveReminder}
            onUpdateReminder={vm.handleUpdateReminder}
            reminders={vm.reminders}
            t={t}
          />

          <div className="space-y-1.5 border-t border-slate-100 pt-3 dark:border-white/10">
            <div className="flex items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center text-slate-400">
                <Icon className="size-4.5" name="calendar" />
              </span>
              <div className="relative flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-nowrap">
                {googleSource && (
                  <div
                    aria-disabled="true"
                    className="flex min-w-0 flex-1 cursor-default items-center gap-2 rounded-xl border border-slate-200 bg-slate-100/80 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5"
                    title={googleSource.accountEmail}
                  >
                    <GoogleAccountAvatar avatarUrl={eventGoogleAccount?.avatarUrl} />
                    <span
                      aria-hidden="true"
                      className="h-4 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: googleSource.calendarColor || initialEvent?.color }}
                    />
                    <span className="min-w-0 flex-1 truncate font-semibold text-slate-800 dark:text-white">
                      {[
                        googleSource.calendarName && formatGoogleCalendarDisplayName(googleSource.calendarName, language, googleSource.accountEmail),
                        eventGoogleAccount?.displayName || googleSource.accountEmail,
                      ].filter(Boolean).join(' · ')}
                    </span>
                    <Icon className="size-3.5 shrink-0 text-slate-400" name="lock" />
                  </div>
                )}
                {isTask && !googleSource && (
                  <div
                    aria-disabled="true"
                    className="flex flex-1 min-w-0 cursor-default items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-100/80 px-3 py-2 text-left text-xs opacity-85 dark:border-white/10 dark:bg-white/5"
                    title={
                      vm.taskCategory?.name && vm.taskCategory.name !== 'Nhiệm vụ & Deadline'
                        ? vm.taskCategory.name
                        : t('calendar.event.tabTask')
                    }
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-4 w-1 shrink-0 rounded-full"
                        style={{ backgroundColor: vm.taskCategory?.color || '#3B82F6' }}
                      />
                      <span className="truncate font-semibold text-slate-800 dark:text-white">
                        {vm.taskCategory?.name && vm.taskCategory.name !== 'Nhiệm vụ & Deadline'
                          ? vm.taskCategory.name
                          : t('calendar.event.tabTask')}
                      </span>
                    </span>
                    <Icon className="size-3.5 shrink-0 text-slate-400" name="lock" />
                  </div>
                )}
                {!isTask && !googleSource && (() => {
                  const selectedCat =
                    vm.editableCategories.find((cat) => cat.id === vm.calendarId) ??
                    (initialEvent?.calendar && initialEvent.calendar.id === vm.calendarId
                      ? initialEvent.calendar
                      : undefined)
                  const tzShort = selectedCat?.settings?.timeZone
                    ? selectedCat.settings.timeZone.split('/')[1] || selectedCat.settings.timeZone
                    : ''
                  const isCreatorCalOnly =
                    Boolean(initialEvent?.calendar) &&
                    !vm.editableCategories.some((cat) => cat.id === initialEvent?.calendar?.id)

                  return (
                    <div className="relative flex-1 min-w-0" ref={calendarDropdownRef}>
                      <button
                        aria-expanded={isCalendarDropdownOpen}
                        aria-haspopup="listbox"
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs transition-all hover:bg-white focus:border-blue-600 focus:bg-white dark:focus:bg-[#071c3d] dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 disabled:opacity-75 disabled:cursor-default"
                        disabled={!vm.canModify}
                        onClick={() => setIsCalendarDropdownOpen((prev) => !prev)}
                        type="button"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          {selectedGoogleTarget
                            ? <GoogleAccountAvatar avatarUrl={selectedGoogleTarget.account.avatarUrl} />
                            : eduTrackMark}
                          <span
                            className="h-4 w-1 shrink-0 rounded-full"
                            style={{ backgroundColor: selectedGoogleTarget?.calendar.backgroundColor || selectedCat?.color || '#2563EB' }}
                          />
                          <span className="truncate font-semibold text-slate-800 dark:text-white">
                            {selectedGoogleTarget
                              ? `${formatGoogleCalendarDisplayName(selectedGoogleTarget.calendar.summary, language, selectedGoogleTarget.account.googleEmail)} · ${selectedGoogleTarget.account.displayName || selectedGoogleTarget.account.googleEmail}`
                              : selectedCat?.name || t('calendar.event.selectCalendarPlaceholder')}
                          </span>
                          {tzShort && (
                            <span className="hidden sm:inline-block shrink-0 rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                              {tzShort}
                            </span>
                          )}
                          {selectedCat?.isShared && (
                            <span className="shrink-0 rounded-md bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                              {t('calendar.event.sharedBadge')}
                            </span>
                          )}
                        </span>
                        <Icon
                          className={`size-3.5 shrink-0 text-slate-400 transition-transform ${isCalendarDropdownOpen ? 'rotate-180' : ''
                            }`}
                          name="chevronDown"
                        />
                      </button>

                      {isCalendarDropdownOpen && vm.canModify && (
                        <div
                          className="absolute left-0 right-0 bottom-full z-30 mb-1.5 max-h-56 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#021024]"
                          role="listbox"
                        >
                          {isCreatorCalOnly && initialEvent?.calendar && (
                            <button
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${vm.calendarId === initialEvent.calendar.id
                                ? 'bg-blue-50/80 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200'
                                : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/10'
                                }`}
                              onClick={() => {
                                vm.handleCalendarSelect(initialEvent.calendar!.id)
                                setIsCalendarDropdownOpen(false)
                              }}
                              role="option"
                              aria-selected={vm.calendarId === initialEvent.calendar.id}
                              type="button"
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className="h-4 w-1 shrink-0 rounded-full"
                                  style={{ backgroundColor: initialEvent.calendar.color || '#2563EB' }}
                                />
                                <span className="truncate font-semibold">
                                  {initialEvent.calendar.name} {t('calendar.event.creatorCalendarSuffix')}
                                </span>
                              </span>
                              {vm.calendarId === initialEvent.calendar.id && (
                                <Icon className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" name="check" />
                              )}
                            </button>
                          )}

                          {googleTargets.map(({ account, calendar, value }) => (
                              <button
                                aria-selected={vm.calendarId === value}
                                className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${vm.calendarId === value
                                  ? 'bg-blue-50/80 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200'
                                  : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/10'
                                  }`}
                                key={value}
                                onClick={() => {
                                  vm.handleCalendarSelect(value)
                                  setIsCalendarDropdownOpen(false)
                                }}
                                role="option"
                                type="button"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <GoogleAccountAvatar avatarUrl={account.avatarUrl} />
                                  <span
                                    className="h-4 w-1 shrink-0 rounded-full"
                                    style={{ backgroundColor: calendar.backgroundColor || '#2563EB' }}
                                  />
                                  <span className="truncate font-semibold">
                                    {formatGoogleCalendarDisplayName(calendar.summary, language, account.googleEmail)}
                                  </span>
                                  <span className="shrink-0 text-[10px] text-slate-400">
                                    {account.displayName || account.googleEmail}
                                  </span>
                                </span>
                              </button>
                            ))}

                          {vm.editableCategories.map((cat) => {
                            const isSelected = vm.calendarId === cat.id
                            const catTz = cat.settings?.timeZone
                              ? cat.settings.timeZone.split('/')[1] || cat.settings.timeZone
                              : ''
                            return (
                              <button
                                aria-selected={isSelected}
                                className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition ${isSelected
                                  ? 'bg-blue-50/80 text-blue-700 dark:bg-blue-950/40 dark:text-blue-200'
                                  : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/10'
                                  }`}
                                key={cat.id}
                                onClick={() => {
                                  vm.handleCalendarSelect(cat.id)
                                  setIsCalendarDropdownOpen(false)
                                }}
                                role="option"
                                type="button"
                              >
                                <span className="flex min-w-0 items-center gap-2.5">
                                  {eduTrackMark}
                                  <span
                                    className="h-4 w-1 shrink-0 rounded-full"
                                    style={{ backgroundColor: cat.color || '#2563EB' }}
                                  />
                                  <span className="truncate font-semibold">{cat.name}</span>
                                  {catTz && (
                                    <span className="shrink-0 text-[10px] text-slate-400">
                                      {catTz}
                                    </span>
                                  )}
                                  {cat.isShared && (
                                    <span className="shrink-0 rounded bg-blue-100/80 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                                      {t('calendar.event.sharedBadge')}
                                    </span>
                                  )}
                                </span>
                                {isSelected && (
                                  <Icon className="size-3.5 shrink-0 text-blue-600 dark:text-blue-400" name="check" />
                                )}
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })()}
                {isTask && (
                  <span className="flex-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {t('calendar.event.taskColorLabel')}
                  </span>
                )}

                <div className="relative">
                  <button
                    aria-label={t('calendar.event.pickCardColorAria')}
                    className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs transition-all hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 disabled:opacity-75 disabled:cursor-default"
                    disabled={!vm.canModify}
                    onClick={() => vm.setIsColorPickerOpen(!vm.isColorPickerOpen)}
                    title={t('calendar.event.pickCardColorTitle')}
                    type="button"
                  >
                    <span
                      className="size-4 rounded-full shadow-2xs"
                      style={{ backgroundColor: activeColor }}
                    />
                    <Icon className="size-3 text-slate-400" name="chevronDown" />
                  </button>

                  {vm.isColorPickerOpen && (
                    <div
                      className="gcal-scrollbar absolute right-0 bottom-full z-30 mb-2 max-h-64 w-60 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-white/10 dark:bg-[#021024]"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between pb-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                        <span>{t('calendar.event.cardColorTitle')}</span>
                        <button
                          aria-pressed={!vm.color}
                          className="text-blue-600 hover:underline aria-pressed:underline dark:text-blue-400"
                          onClick={() => {
                            vm.setColor('')
                            vm.setIsColorPickerOpen(false)
                          }}
                          type="button"
                        >
                          {isTask ? t('calendar.event.colorByPriority') : t('calendar.event.colorByCalendar')}
                        </button>
                      </div>
                      <div className="grid grid-cols-6 gap-2">
                        {UNIFIED_EVENT_COLORS.map((item) => {
                          const isSelected = vm.color.toLowerCase() === item.hex.toLowerCase()
                          const colorLabel = item.labelKey ? t(item.labelKey) : item.label
                          return (
                            <button
                              aria-label={t('calendar.event.pickColorAria', {
                                label: colorLabel ? `${colorLabel} (${item.hex})` : item.hex,
                              })}
                              aria-pressed={isSelected}
                              className={`size-6 rounded-full transition-transform hover:scale-110 ${isSelected ? 'ring-2 ring-blue-600 ring-offset-2' : ''
                                }`}
                              key={item.hex}
                              onClick={() => {
                                vm.setColor(item.hex)
                                vm.setIsColorPickerOpen(false)
                              }}
                              style={{ backgroundColor: item.hex }}
                              title={colorLabel || item.hex}
                              type="button"
                            />
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {onOpenCreateCategory && vm.canModify && !isTask && !googleSource && (
                  <button
                    className="shrink-0 text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                    onClick={onOpenCreateCategory}
                    type="button"
                  >
                    {t('calendar.event.newCalendarButton')}
                  </button>
                )}
              </div>
            </div>
            {initialEvent?.syncOrigin === 'google' && !initialEvent.isGoogleReadOnly && eventGoogleAccount && (
              <p className="pl-11 text-[11px] text-amber-700 dark:text-amber-300">
                {t(eventGoogleAccount.syncToGoogleEnabled ? 'calendar.googleDirection.editBoth' : 'calendar.googleDirection.editLocal')}
              </p>
            )}
            <div className="flex min-w-0 items-center gap-2 pl-0 sm:pl-11 text-xs">
              <span className="text-slate-500 shrink-0 font-medium dark:text-slate-400">
                {t('calendar.event.timezoneLabel')}
              </span>
              <ThemeSelect
                align="left"
                ariaLabel={t('calendar.event.timezoneAria')}
                className="min-w-0 flex-1 font-semibold"
                disabled={!vm.canModify}
                onChange={(value) => vm.handleTimeZoneChange(value)}
                options={[
                  ...COMMON_TIMEZONES.map((tz) => ({
                    value: tz.value,
                    label: tz.labelKey ? t(tz.labelKey) : tz.label,
                  })),
                  ...(!COMMON_TIMEZONES.some((tz) => tz.value === vm.timeZone) && vm.timeZone
                    ? [{ value: vm.timeZone, label: vm.timeZone }]
                    : []),
                ]}
                size="compact"
                value={vm.timeZone}
              />
            </div>
          </div >

          <EventAttendeesSection
            googlePeople={googlePeople}
            googleSource={googleSource}
            isTask={isTask}
            joinRequests={initialEvent?.joinRequests}
            t={t}
            vm={vm}
          />

          <div className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center text-slate-400">
              <Icon className="size-4.5" name="briefcase" />
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <ThemeSelect
                align="left"
                ariaLabel={t('calendar.readOnly.availabilityBusy')}
                className="font-medium"
                disabled={!vm.canModify}
                onChange={(value) => vm.setAvailability(value as 'busy' | 'free')}
                options={[
                  { value: 'busy', label: t('calendar.readOnly.availabilityBusy') },
                  { value: 'free', label: t('calendar.readOnly.availabilityFree') },
                ]}
                size="compact"
                value={vm.availability}
              />

              <ThemeSelect
                align="left"
                ariaLabel={t('calendar.event.visibilityPrivate')}
                className="min-w-0 max-w-full flex-1 font-medium sm:flex-initial"
                disabled={!vm.canModify}
                onChange={(value) => vm.setVisibility(value as 'default' | 'public' | 'private')}
                options={[
                  ...(!isTask
                    ? [
                        {
                          value: 'default',
                          label: vm.isSelectedCategoryPublic
                            ? t('calendar.event.visibilityDefaultPublic')
                            : t('calendar.event.visibilityDefaultPrivate'),
                        },
                      ]
                    : []),
                  { value: 'private', label: t('calendar.event.visibilityPrivate') },
                  ...(vm.isSelectedCategoryPublic
                    ? [{ value: 'public', label: t('calendar.event.visibilityPublic') }]
                    : []),
                ]}
                size="compact"
                value={
                  isTask && vm.visibility === 'default'
                    ? 'private'
                    : !vm.isSelectedCategoryPublic && vm.visibility === 'public'
                      ? 'default'
                      : vm.visibility
                }
              />

              <div className="relative">
                <button
                  aria-label={t('calendar.event.availabilityHelpAria')}
                  className="grid size-6 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
                  onMouseEnter={() => setShowTooltip(true)}
                  onMouseLeave={() => setShowTooltip(false)}
                  type="button"
                >
                  <Icon className="size-3.5" name="info" />
                </button>
                {showTooltip && (
                  <div className="absolute bottom-full left-1/2 z-30 mb-2 w-52 -translate-x-1/2 rounded-lg bg-slate-900 p-2 text-center text-[11px] text-white shadow-lg dark:bg-slate-800">
                    {t('calendar.event.availabilityTooltip')}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="mt-1 grid size-8 shrink-0 place-items-center text-slate-400">
              <Icon className="size-4.5" name="notes" />
            </span>
            <textarea
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-800 outline-hidden transition-all focus:border-blue-600 focus:bg-white dark:focus:bg-[#071c3d] dark:border-white/10 dark:bg-white/5 dark:text-white disabled:opacity-75 disabled:cursor-default"
              disabled={!vm.canModify}
              onChange={(e) => vm.setDescription(e.target.value)}
              placeholder={t('calendar.event.descriptionPlaceholder')}
              rows={3}
              value={vm.description}
            />
          </div>

          <CalendarEventLinkedNotes
            canCreateNote={vm.canModify}
            compact
            confirmBeforeLeave={hasTouchedEventForm || linkedNotesVm.hasPendingChanges}
            controller={linkedNotesVm}
            eventId={baseEventId}
            onSaveAndCreateNote={vm.saveAndReturnEventId}
          />
        </form >

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50 px-4 py-3 sm:px-6 dark:border-white/10 dark:bg-white/2">
          {isEditing && vm.isOwner ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                aria-label={t('calendar.event.deleteItemButton', {
                  item: t(isTask ? 'calendar.event.itemTask' : 'calendar.event.itemEvent'),
                })}
                className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30 transition-colors"
                onClick={() => vm.setShowDeleteConfirm(true)}
                title={t('calendar.event.deleteItemButton', {
                  item: t(isTask ? 'calendar.event.itemTask' : 'calendar.event.itemEvent'),
                })}
                type="button"
              >
                <Icon className="size-3.5 shrink-0" name="trash" />
                <span className="hidden sm:inline">{t('calendar.event.deleteShort')}</span>
              </button>
              {!isTask && (
                <button
                  aria-label={t('calendar.event.shareButton')}
                  className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-bold whitespace-nowrap text-blue-700 hover:bg-blue-100 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300 transition-colors"
                  onClick={() => setIsShareModalOpen(true)}
                  title={t('calendar.event.shareButton')}
                  type="button"
                >
                  <Icon className="size-3.5 shrink-0" name="calendar" />
                  <span className="hidden sm:inline">{t('calendar.event.shareShort')}</span>
                </button>
              )}
              {initialEvent && onDuplicate && (
                <button
                  aria-label={t('calendar.event.duplicate')}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 transition-colors"
                  onClick={() => onDuplicate(initialEvent)}
                  title={t('calendar.event.duplicate')}
                  type="button"
                >
                  <Copy className="size-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t('calendar.event.duplicate')}</span>
                </button>
              )}
            </div>
          ) : isEditing && vm.isGuest && vm.guestStatus === 'accepted' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                aria-label={t('calendar.event.leaveEventButton')}
                className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-bold whitespace-nowrap text-rose-600 hover:bg-rose-100 transition-colors dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-400"
                disabled={vm.isDeleting}
                onClick={() => vm.setShowLeaveConfirm(true)}
                title={t('calendar.event.leaveEventButton')}
                type="button"
              >
                <Icon className="size-3.5 shrink-0" name="close" />
                <span className="hidden sm:inline">{t('calendar.event.leaveEventButton')}</span>
              </button>
              {initialEvent && onDuplicate && (
                <button
                  aria-label={t('calendar.event.duplicate')}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 transition-colors"
                  onClick={() => onDuplicate(initialEvent)}
                  title={t('calendar.event.duplicate')}
                  type="button"
                >
                  <Copy className="size-3.5 shrink-0" />
                  <span className="hidden sm:inline">{t('calendar.event.duplicate')}</span>
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2.5">
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 transition-colors"
              onClick={onClose}
              type="button"
            >
              {t('calendar.common.cancel')}
            </button>
            {vm.canModify || vm.canInviteOthers ? (
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 transition-colors"
                disabled={vm.isSubmitting}
                onClick={vm.handleSubmit}
                type="button"
              >
                {vm.isSubmitting
                  ? t('calendar.common.saving')
                  : !vm.canModify && vm.canInviteOthers
                    ? t('calendar.event.saveGuests')
                    : isEditing
                      ? t('calendar.event.updateButton')
                      : t('calendar.event.saveButton')}
              </button>
            ) : (
              <span className="rounded-xl bg-slate-100 px-4 py-1.5 text-xs font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-400 select-none">
                {t('calendar.event.readOnlyMode')}
              </span>
            )}
          </div>
        </div>

        <EventCustomRecurrenceModal
          customCount={vm.customCount}
          customDaysOfWeek={vm.customDaysOfWeek}
          customEndCondition={vm.customEndCondition}
          customInterval={vm.customInterval}
          customRecurrenceError={vm.customRecurrenceError}
          customUnit={vm.customUnit}
          customUntilDate={vm.customUntilDate}
          isOpen={vm.isCustomRecurrenceOpen}
          onCancel={vm.handleCancelCustomRecurrence}
          onConfirm={vm.handleConfirmCustomRecurrence}
          onCountChange={vm.setCustomCount}
          onEndConditionChange={vm.setCustomEndCondition}
          onIntervalChange={vm.setCustomInterval}
          onToggleDay={vm.handleToggleCustomDay}
          onUnitChange={vm.setCustomUnit}
          onUntilDateChange={vm.setCustomUntilDate}
        />

        {sharedActionModals}
        <EventShareModal
          event={initialEvent ?? null}
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          onUpdated={props.onSaved}
        />

        <RecurrenceScopeModal
          action="update"
          entryType={vm.entryType}
          isFirstOccurrence={isFirstOccurrence}
          isOpen={vm.showEditScopeModal}
          isSubmitting={vm.isSubmitting}
          onCancel={vm.handleCancelEditScope}
          onConfirm={(mode) => void vm.handleConfirmEditScope(mode)}
          targetDate={props.initialDate ?? (initialEvent ? new Date(initialEvent.startDate) : new Date())}
          title={vm.title}
        />

        <CalendarConfirmDialog
          cancelLabel={t('calendar.common.cancel')}
          confirmLabel={t('calendar.event.confirmDelete')}
          description={
            <>
              {t('calendar.event.removeGuestDesc', { email: vm.guestToRemove ?? '' })}
              {isEditing ? t('calendar.event.removeGuestEditHint') : ''}
            </>
          }
          iconName="trash"
          isOpen={Boolean(vm.guestToRemove)}
          onCancel={vm.handleCancelRemoveGuest}
          onConfirm={vm.handleConfirmRemoveGuest}
          title={t('calendar.event.removeGuestTitle')}
        />

        {
          vm.pendingRecurrence && (
            <div
              aria-modal="true"
              className="fixed inset-0 z-70 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-2xs"
              onClick={vm.handleCancelRecurrenceChange}
              role="dialog"
            >
              <div
                className="w-full max-w-lg space-y-5 rounded-[28px] border border-slate-200/80 bg-[#f0f4f9] p-6 sm:p-7 shadow-2xl dark:border-white/10 dark:bg-[#052659]"
                onClick={(e) => e.stopPropagation()}
              >
                <div>
                  <h4 className="text-xl sm:text-2xl font-normal text-slate-900 dark:text-white">
                    {t('calendar.event.recurringNoDeadlineTitle')}
                  </h4>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {t('calendar.event.recurringNoDeadlineDesc')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 transition-colors"
                    onClick={vm.handleCancelRecurrenceChange}
                    type="button"
                  >
                    {t('calendar.event.backToEdit')}
                  </button>
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 transition-colors"
                    onClick={vm.handleConfirmRecurrenceWithoutDeadline}
                    type="button"
                  >
                    {t('calendar.event.continueRecurring')}
                  </button>
                </div>
              </div>
            </div>
          )
        }

        {
          vm.showPriorityConfirmDialog && vm.pendingPriority && (
            <div
              aria-modal="true"
              className="fixed inset-0 z-70 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-2xs"
              role="dialog"
            >
              <div
                className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl dark:border-white/10 dark:bg-[#021024] space-y-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400">
                    <Icon className="size-5" name="bell" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {t('calendar.event.priorityDialogTitle', {
                        priority: t(`calendar.event.priority.${vm.pendingPriority}`),
                      })}
                    </h4>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {t('calendar.event.priorityDialogDescPrefix')}{' '}
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {t(`calendar.event.priority.${vm.pendingPriority}`)}
                      </span>{' '}
                      {t('calendar.event.priorityDialogDescSuffix')}
                    </p>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {PRIORITY_CONFIG[vm.pendingPriority]?.defaultReminders.map((r, idx) => (
                        <li className="flex items-center gap-1.5" key={idx}>
                          <span className="size-1.5 rounded-full bg-blue-500" />
                          <span>
                            {t('calendar.event.priorityReminderLine', {
                              qty: r.quantity,
                              unit:
                                r.unit === 'minutes'
                                  ? t('calendar.category.unitMinutes')
                                  : r.unit === 'hours'
                                    ? t('calendar.category.unitHours')
                                    : r.unit === 'days'
                                      ? t('calendar.category.unitDays')
                                      : t('calendar.category.unitWeeks'),
                              method:
                                r.method === 'email'
                                  ? t('calendar.event.reminderEmailShort')
                                  : t('calendar.event.reminderInAppShort'),
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {t('calendar.event.priorityDialogQuestion')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 transition-colors"
                    onClick={vm.handleCancelPriorityChange}
                    type="button"
                  >
                    {t('calendar.common.cancel')}
                  </button>
                  <button
                    className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100 transition-colors"
                    onClick={vm.handleApplyPriorityConfig}
                    type="button"
                  >
                    {t('calendar.event.applyNewReminders')}
                  </button>
                </div>
              </div>
            </div>
          )
        }
      </div >
    </div >
  )
}
