import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { Icon } from '@/shared/components/Icon'
import type { CalendarEvent } from '../../models/calendar.types'
import { useEventShareModalViewModel } from '../../viewmodels/useEventShareModalViewModel'

interface EventShareModalProps {
  isOpen: boolean
  event: CalendarEvent | null
  onClose: () => void
  onUpdated: (shareToken: string | null) => void
}

export function EventShareModal({
  isOpen,
  event,
  onClose,
  onUpdated,
}: EventShareModalProps) {
  const { t } = useTranslation()
  const vm = useEventShareModalViewModel({ isOpen, event, onClose, onUpdated })

  if (!isOpen || !event) return null

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div
        aria-modal="true"
        className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/10 dark:bg-[#021024]"
        role="dialog"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5 dark:border-white/10">
          <h2 className="min-w-0 truncate text-sm font-bold text-slate-900 dark:text-white">
            {t('calendar.share.title', { title: event.title })}
          </h2>
          <button
            aria-label={t('calendar.common.close')}
            className="grid size-8 shrink-0 place-items-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
            onClick={onClose}
            type="button"
          >
            <Icon className="size-4" name="close" />
          </button>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto p-4 sm:p-5">
          <div className="relative space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-white">
                  {t('calendar.share.linkTitle')}
                </span>
                {event.recurrence && event.recurrence.frequency !== 'none' && (
                  <div
                    className="shrink-0"
                    onMouseEnter={() => vm.setIsRecurringNoteOpen(true)}
                    onMouseLeave={() => vm.setIsRecurringNoteOpen(false)}
                  >
                    <button
                      aria-describedby="recurring-share-note-tooltip"
                      aria-expanded={vm.isRecurringNoteOpen}
                      aria-label={t('calendar.share.recurringNoteAria')}
                      className="grid size-5 place-items-center rounded-full bg-blue-50 text-blue-600 ring-1 ring-blue-200/80 transition-colors hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800/60 dark:hover:bg-blue-900/60"
                      onBlur={() => vm.setIsRecurringNoteOpen(false)}
                      onClick={() => vm.setIsRecurringNoteOpen((prev) => !prev)}
                      onFocus={() => vm.setIsRecurringNoteOpen(true)}
                      type="button"
                    >
                      <Icon className="size-3.5" name="info" />
                    </button>
                    {vm.isRecurringNoteOpen && (
                      <div
                        className="absolute top-10 right-3 left-3 z-30 rounded-xl border border-blue-200 bg-white p-3 text-xs leading-relaxed text-slate-700 shadow-lg sm:right-auto sm:left-3.5 sm:w-80 dark:border-blue-900/60 dark:bg-[#052659] dark:text-slate-100"
                        id="recurring-share-note-tooltip"
                        role="tooltip"
                      >
                        <strong className="font-semibold text-blue-700 dark:text-blue-200">
                          {t('calendar.share.recurringNoteTitle')}
                        </strong>{' '}
                        {t('calendar.share.recurringNoteBody')}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {vm.shareToken && (
                <div className="flex items-center gap-2">
                  <button
                    className="text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    disabled={vm.isLoadingToken}
                    onClick={() => void vm.handleRegenerateLink()}
                    type="button"
                  >
                    {t('calendar.share.regenerateLink')}
                  </button>
                  <button
                    className="text-[11px] font-semibold text-rose-600 hover:underline dark:text-rose-400"
                    disabled={vm.isRevoking}
                    onClick={() => void vm.handleRevokeLink()}
                    type="button"
                  >
                    {vm.isRevoking ? t('calendar.share.revoking') : t('calendar.share.revokeLink')}
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                aria-label={t('calendar.share.linkAria')}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-hidden dark:border-white/10 dark:bg-white/10 dark:text-slate-200"
                readOnly
                type="text"
                value={vm.isLoadingToken ? t('calendar.share.creatingLink') : vm.shareUrl}
              />
              <button
                className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                disabled={!vm.shareUrl || vm.isLoadingToken}
                onClick={() => void vm.handleCopyLink()}
                type="button"
              >
                {t('calendar.common.copy')}
              </button>
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/5">
            <h3 className="text-xs font-bold text-slate-800 dark:text-white">
              {t('calendar.share.viaChatTitle')}
            </h3>

            <input
              aria-label={t('calendar.share.searchAria')}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-hidden focus:border-blue-600 dark:border-white/10 dark:bg-white/10 dark:text-white"
              onChange={(e) => vm.setSearch(e.target.value)}
              placeholder={t('calendar.share.searchPlaceholder')}
              type="text"
              value={vm.search}
            />

            <div className="h-[288px] space-y-1 overflow-y-auto pr-1">
              {vm.isLoadingTargets ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  {t('calendar.share.loadingChats')}
                </div>
              ) : vm.filteredTargets.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  {t('calendar.share.emptyChats')}
                </div>
              ) : (
                vm.filteredTargets.map((target) => {
                  const checked = vm.selectedKeys.includes(target.key)
                  return (
                    <label
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition ${checked
                        ? 'border-blue-500 bg-blue-50/60 dark:border-blue-500/60 dark:bg-blue-950/30'
                        : 'border-slate-200/70 bg-white hover:bg-slate-50 dark:hover:bg-white/15 dark:border-white/10 dark:bg-white/5'
                        }`}
                      key={target.key}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-semibold text-slate-800 dark:text-white">{target.label}</p>
                          {vm.sentKeys.includes(target.key) && (
                            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                              {t('calendar.share.sentBadge')}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">{target.subtitle}</p>
                      </div>
                      <input
                        checked={checked}
                        className="size-4 shrink-0 rounded text-blue-600"
                        onChange={() => vm.toggleTarget(target.key)}
                        type="checkbox"
                      />
                    </label>
                  )
                })
              )}
            </div>

            <textarea
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-hidden focus:border-blue-600 dark:border-white/10 dark:bg-white/10 dark:text-white"
              onChange={(e) => vm.setNoteMessage(e.target.value)}
              placeholder={t('calendar.share.notePlaceholder')}
              rows={2}
              value={vm.noteMessage}
            />

            <div className="flex justify-end">
              <button
                className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                disabled={!vm.shareUrl || vm.selectedKeys.length === 0 || vm.isSendingChat}
                onClick={() => void vm.handleSendToChat()}
                type="button"
              >
                {vm.isSendingChat
                  ? t('calendar.share.sending')
                  : t('calendar.share.sendCount', { count: vm.selectedKeys.length })}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
