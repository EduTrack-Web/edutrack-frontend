import { useState } from 'react'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { interfaceLocale, type TranslationKey } from '@/modules/i18n/services/translator'
import { Icon } from '../../../../shared/components/Icon'
import type { EntryType } from '../../models/calendar.types'

export type RecurrenceScopeMode = 'this' | 'following' | 'all'

export type RecurrenceScopeAction = 'update' | 'delete' | 'complete' | 'reopen' | 'unlink'

interface RecurrenceScopeOption {
  value: RecurrenceScopeMode
  label: string
  description: string
}

function getRecurrenceScopeOptions(
  action: RecurrenceScopeAction,
  targetDate: Date,
  t: (key: TranslationKey, params?: Record<string, string | number>) => string,
  locale: 'vi-VN' | 'en-US',
  isFirstOccurrence = false,
): RecurrenceScopeOption[] {
  const formattedDate = targetDate.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

  const descKeyPrefix =
    action === 'delete'
      ? 'delete'
      : action === 'complete'
        ? 'complete'
        : action === 'reopen'
          ? 'reopen'
          : action === 'unlink'
            ? 'unlink'
            : 'update'

  const options: RecurrenceScopeOption[] = [
    {
      value: 'this',
      label: t('calendar.recurrenceScope.this'),
      description: t(`calendar.recurrenceScope.${descKeyPrefix}This` as TranslationKey, { date: formattedDate }),
    },
    {
      value: 'following',
      label: t('calendar.recurrenceScope.following'),
      description: t(`calendar.recurrenceScope.${descKeyPrefix}Following` as TranslationKey, { date: formattedDate }),
    },
    {
      value: 'all',
      label: t('calendar.recurrenceScope.all'),
      description: t(`calendar.recurrenceScope.${descKeyPrefix}All` as TranslationKey),
    },
  ]

  return isFirstOccurrence ? options.filter((opt) => opt.value !== 'following') : options
}

interface RecurrenceScopeModalProps {
  isOpen: boolean
  action: RecurrenceScopeAction
  entryType: EntryType
  title: string
  targetDate: Date
  isFirstOccurrence?: boolean
  initialMode?: RecurrenceScopeMode
  isSubmitting?: boolean
  onCancel: () => void
  onConfirm: (mode: RecurrenceScopeMode) => void
}

function RecurrenceScopeModalContent({
  action,
  entryType,
  title,
  targetDate,
  isFirstOccurrence = false,
  initialMode = 'this',
  isSubmitting = false,
  onCancel,
  onConfirm,
}: Omit<RecurrenceScopeModalProps, 'isOpen'>) {
  const { language, t } = useTranslation()
  const safeInitialMode = isFirstOccurrence && initialMode === 'following' ? 'this' : initialMode
  const [selectedMode, setSelectedMode] = useState<RecurrenceScopeMode>(safeInitialMode)

  const isDelete = action === 'delete'
  const options = getRecurrenceScopeOptions(action, targetDate, t, interfaceLocale(language), isFirstOccurrence)
  const itemLabel = entryType === 'task' ? t('calendar.recurrenceScope.itemTask') : t('calendar.recurrenceScope.itemEvent')
  const headingText =
    action === 'delete'
      ? t('calendar.recurrenceScope.headingDelete', { item: itemLabel })
      : action === 'complete'
        ? t('calendar.recurrenceScope.headingComplete', { item: itemLabel })
        : action === 'reopen'
          ? t('calendar.recurrenceScope.headingReopen', { item: itemLabel })
          : action === 'unlink'
            ? t('calendar.recurrenceScope.headingUnlink')
            : t('calendar.recurrenceScope.headingUpdate', { item: itemLabel })
  const confirmButtonText =
    action === 'delete'
      ? t('calendar.recurrenceScope.confirmDelete')
      : action === 'complete' || action === 'reopen'
        ? t('calendar.recurrenceScope.confirmAction')
        : action === 'unlink'
          ? t('notes.events.removeLink')
          : t('calendar.common.saveChanges')

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-70 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-2xs"
      onClick={() => {
        if (!isSubmitting) onCancel()
      }}
      role="dialog"
    >
      <div
        className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-white/10 dark:bg-[#021024]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div
            className={`grid size-10 shrink-0 place-items-center rounded-xl ${
              isDelete
                ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
                : 'bg-palette-100 text-palette-900 dark:bg-white/10 dark:text-palette-200'
            }`}
          >
            <Icon className="size-5" name={isDelete ? 'trash' : 'calendar'} />
          </div>
          <div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              {headingText}
            </h4>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t(action === 'unlink' ? 'calendar.recurrenceScope.subtitleUnlink' : 'calendar.recurrenceScope.subtitle', { title: title || itemLabel })}{' '}
              {isDelete ? t('calendar.recurrenceScope.chooseDelete') : t('calendar.recurrenceScope.chooseApply')}
            </p>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          {options.map((opt) => {
            const isSelected = selectedMode === opt.value
            const activeClass = isDelete
              ? 'border-rose-600 bg-rose-50/50 dark:border-rose-500 dark:bg-rose-950/30'
              : 'border-palette-900 bg-palette-50/60 dark:border-palette-200 dark:bg-white/10'
            const radioClass = isDelete
              ? 'text-rose-600 focus:ring-rose-500'
              : 'text-palette-900 focus:ring-palette-500 dark:text-palette-200'

            return (
              <label
                key={opt.value}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                  isSelected
                    ? activeClass
                    : 'border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5'
                }`}
              >
                <input
                  type="radio"
                  name="recurrence_scope_mode"
                  value={opt.value}
                  checked={isSelected}
                  disabled={isSubmitting}
                  onChange={() => setSelectedMode(opt.value)}
                  className={`mt-0.5 size-4 ${radioClass}`}
                />
                <div className="flex-1 min-w-0">
                  <span className="block text-xs font-bold text-slate-800 dark:text-white">
                    {opt.label}
                  </span>
                  <span className="block mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {opt.description}
                  </span>
                </div>
              </label>
            )
          })}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3 dark:border-white/10">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 transition-colors disabled:opacity-50"
          >
            {t('calendar.common.cancel')}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirm(selectedMode)}
            className={`inline-flex min-h-10 items-center justify-center rounded-xl px-5 py-2 text-sm font-semibold shadow-sm transition-colors disabled:opacity-50 ${
              isDelete
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-palette-900 text-white hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100'
            }`}
          >
            {isSubmitting ? t('calendar.common.processing') : confirmButtonText}
          </button>
        </div>
      </div>
    </div>
  )
}

export function RecurrenceScopeModal({ isOpen, ...rest }: RecurrenceScopeModalProps) {
  if (!isOpen) return null
  return <RecurrenceScopeModalContent {...rest} />
}
