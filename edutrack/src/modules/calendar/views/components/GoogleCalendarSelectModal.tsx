import { GoogleAccountIdentity } from '@/modules/calendar/views/components/GoogleAccountIdentity'
import { useEffect, useState } from 'react'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import type { GoogleCalendarIntegrationStatus } from '../../models/calendar.types'
import { formatGoogleCalendarDisplayName, getGoogleAccessRoleLabel } from '../../models/googleCalendarSync'
import '../../styles/calendarScrollbar.css'

interface GoogleCalendarSelectModalProps {
  isOpen: boolean
  integration: GoogleCalendarIntegrationStatus | null
  isSaving: boolean
  isRefreshing: boolean
  onBack?: () => void
  onClose: () => void
  onRefreshList: (integrationId: string) => void
  onSaveSelection: (
    integrationId: string,
    selectedCalendarIds: string[],
    removedActions: Array<{ calendarConnectionId: string; action: 'keep' | 'delete' }>,
  ) => Promise<void>
}

interface GoogleCalendarSelectDialogContentProps
  extends Omit<GoogleCalendarSelectModalProps, 'isOpen' | 'integration'> {
  integration: GoogleCalendarIntegrationStatus
}

function GoogleCalendarSelectDialogContent({
  integration,
  isSaving,
  isRefreshing,
  onBack,
  onClose,
  onRefreshList,
  onSaveSelection,
}: GoogleCalendarSelectDialogContentProps) {
  const { language, t } = useTranslation()
  const [draftSelectedIds, setDraftSelectedIds] = useState<string[]>(() =>
    integration.calendars.filter((c) => c.isSelected).map((c) => c.id),
  )
  const [removalActions, setRemovalActions] = useState<Record<string, 'keep' | 'delete'>>({})
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        if (onBack) {
          onBack()
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSaving, onBack, onClose])

  const previouslySelected = integration.calendars.filter((c) => c.isSelected)
  const uncheckedPreviouslySelected = previouslySelected.filter(
    (c) => !draftSelectedIds.includes(c.id),
  )

  const toggleCalendar = (calId: string) => {
    setValidationError(null)
    setDraftSelectedIds((prev) =>
      prev.includes(calId) ? prev.filter((id) => id !== calId) : [...prev, calId],
    )
  }

  const handleSelectAll = () => {
    setValidationError(null)
    setDraftSelectedIds(integration.calendars.map((c) => c.id))
  }

  const handleDeselectAll = () => {
    setValidationError(null)
    setDraftSelectedIds([])
  }

  const handleConfirmSave = () => {
    const missingAction = uncheckedPreviouslySelected.find((cal) => !removalActions[cal.id])
    if (missingAction) {
      setValidationError(
        t('calendar.google.selectMissingAction', { summary: missingAction.summary }),
      )
      return
    }
    const removedActions = uncheckedPreviouslySelected.map((cal) => ({
      calendarConnectionId: cal.id,
      action: removalActions[cal.id] ?? 'keep',
    }))
    void onSaveSelection(integration.id, draftSelectedIds, removedActions)
  }

  return (
    <div
      aria-labelledby="google-calendar-select-title"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={() => {
        if (!isSaving) onClose()
      }}
      role="dialog"
    >
      <div
        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#021024]"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="shrink-0 border-b border-slate-100 px-4 py-3 sm:px-5 dark:border-white/10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              {onBack && (
                <button
                  aria-label={t('calendar.google.backToSettingsAria')}
                  className="grid size-9 shrink-0 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 sm:size-10 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                  disabled={isSaving}
                  onClick={onBack}
                  title={t('calendar.google.backToSettingsAria')}
                  type="button"
                >
                  <Icon className="size-4.5" name="arrowLeft" />
                </button>
              )}
              <h2
                className="min-w-0 text-base font-bold text-slate-900 sm:text-lg dark:text-white"
                id="google-calendar-select-title"
              >
                {t('calendar.google.selectModalTitle')}
              </h2>
            </div>
            <button
              aria-label={t('calendar.google.selectModalCloseAria')}
              className="grid size-9 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:size-10 dark:hover:bg-white/10"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              <Icon className="size-4.5" name="close" />
            </button>
          </div>
          <div className="mt-2">
            <GoogleAccountIdentity account={integration} />
          </div>
        </div>

        <div className="gcal-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                className="min-h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                disabled={isSaving}
                onClick={handleSelectAll}
                type="button"
              >
                {t('calendar.google.selectAll')}
              </button>
              <button
                className="min-h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                disabled={isSaving}
                onClick={handleDeselectAll}
                type="button"
              >
                {t('calendar.google.deselectAll')}
              </button>
            </div>

            <button
              className="flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-blue-600 hover:bg-blue-50 disabled:opacity-60 dark:border-white/10 dark:text-blue-400 dark:hover:bg-white/10"
              disabled={isSaving || isRefreshing}
              onClick={() => onRefreshList(integration.id)}
              type="button"
            >
              <Icon className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`} name="clock" />
              <span>
                {isRefreshing
                  ? t('calendar.google.refreshingList')
                  : t('calendar.google.refreshList')}
              </span>
            </button>
          </div>

          <div className="space-y-2">
            {integration.calendars.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                {t('calendar.google.emptyCalendars')}
              </p>
            ) : (
              integration.calendars.map((cal) => {
                const checked = draftSelectedIds.includes(cal.id)
                return (
                  <label
                    className="flex min-h-11 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200/80 px-3 py-2 transition-colors hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5"
                    htmlFor={`gcal-select-${cal.id}`}
                    key={cal.id}
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2.5">
                      <input
                        checked={checked}
                        className="size-4 shrink-0 rounded accent-palette-900 dark:accent-palette-200"
                        disabled={isSaving}
                        id={`gcal-select-${cal.id}`}
                        onChange={() => toggleCalendar(cal.id)}
                        type="checkbox"
                      />
                      <span
                        className="size-3.5 shrink-0 rounded-full border border-black/10"
                        style={{ backgroundColor: cal.backgroundColor }}
                      />
                      <span className="flex min-w-0 flex-1 items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-slate-800 dark:text-white">
                          {formatGoogleCalendarDisplayName(cal.summary, language, integration.googleEmail)}
                        </span>
                        {cal.isPrimary && (
                          <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                            {t('calendar.google.primaryCalendarBadge')}
                          </span>
                        )}
                      </span>
                    </span>

                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-white/10 dark:text-slate-300">
                      {getGoogleAccessRoleLabel(cal.accessRole, language)}
                    </span>
                  </label>
                )
              })
            )}
          </div>

          {uncheckedPreviouslySelected.length > 0 && (
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-white/10">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t('calendar.google.selectRemovedPrompt', { count: uncheckedPreviouslySelected.length })}
              </p>
              {uncheckedPreviouslySelected.map((cal) => {
                const picked = removalActions[cal.id]
                return (
                  <div
                    className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border border-slate-200/80 px-3 py-2 dark:border-white/10"
                    key={cal.id}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="size-3.5 shrink-0 rounded-full border border-black/10"
                        style={{ backgroundColor: cal.backgroundColor }}
                      />
                      <span className="truncate text-sm font-semibold text-slate-800 dark:text-white">
                        {formatGoogleCalendarDisplayName(cal.summary, language, integration.googleEmail)}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <input
                          checked={picked === 'keep'}
                          className="size-4 accent-palette-900 dark:accent-palette-200"
                          name={`remove-action-${cal.id}`}
                          onChange={() => {
                            setValidationError(null)
                            setRemovalActions((prev) => ({ ...prev, [cal.id]: 'keep' }))
                          }}
                          type="radio"
                        />
                        <span>{t('calendar.google.keepRemovedEvents')}</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                        <input
                          checked={picked === 'delete'}
                          className="size-4 accent-palette-900 dark:accent-palette-200"
                          name={`remove-action-${cal.id}`}
                          onChange={() => {
                            setValidationError(null)
                            setRemovalActions((prev) => ({ ...prev, [cal.id]: 'delete' }))
                          }}
                          type="radio"
                        />
                        <span>{t('calendar.google.deleteRemovedEvents')}</span>
                      </label>
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          {validationError && (
            <p className="mt-3 text-xs font-semibold text-rose-600 dark:text-rose-400" role="alert">
              {validationError}
            </p>
          )}

          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {t('calendar.google.fullSyncNotice')}
          </p>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-100 px-5 py-3.5 sm:flex-row sm:justify-end dark:border-white/10">
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            disabled={isSaving}
            onClick={onBack ?? onClose}
            type="button"
          >
            {t('calendar.settings.cancel')}
          </button>
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-palette-950 disabled:cursor-wait disabled:opacity-60 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
            disabled={isSaving}
            onClick={handleConfirmSave}
            type="button"
          >
            {isSaving ? t('calendar.google.savingSelection') : t('calendar.google.saveSelection')}
          </button>
        </div>
      </div>
    </div>
  )
}

export function GoogleCalendarSelectModal(props: GoogleCalendarSelectModalProps) {
  if (!props.isOpen || !props.integration) return null

  return (
    <GoogleCalendarSelectDialogContent
      integration={props.integration}
      isRefreshing={props.isRefreshing}
      isSaving={props.isSaving}
      key={props.integration.id}
      onBack={props.onBack}
      onClose={props.onClose}
      onRefreshList={props.onRefreshList}
      onSaveSelection={props.onSaveSelection}
    />
  )
}
