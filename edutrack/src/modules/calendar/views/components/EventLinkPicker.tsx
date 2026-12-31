import { usePermissionOptions } from '@/modules/calendar/viewmodels/usePermissionOptions'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NoteEventSharePermission, NoteLinkScope } from '@/modules/notes/models/notes.types'
import { Icon } from '@/shared/components/Icon'
import { ThemeSelect } from '@/shared/components/ThemeSelect'

const SCOPE_KEYS = {
  this: 'calendar.recurrenceScope.this',
  following: 'calendar.recurrenceScope.following',
  all: 'calendar.recurrenceScope.all',
} as const

interface EventLinkChoicesProps {
  permission: NoteEventSharePermission
  onPermissionChange: (permission: NoteEventSharePermission) => void
  scopeChoice?: { value: NoteLinkScope; onChange: (scope: NoteLinkScope) => void; isFirstOccurrence: boolean } | undefined
  disabled?: boolean
}

export function EventLinkChoices({
  permission,
  onPermissionChange,
  scopeChoice,
  disabled = false,
}: EventLinkChoicesProps) {
  const { t } = useTranslation()
  const permissionOptions = usePermissionOptions()
  const scopes = (Object.keys(SCOPE_KEYS) as NoteLinkScope[]).filter((value) => value !== 'following' || !scopeChoice?.isFirstOccurrence)
  const labelClass = 'min-w-0 text-xs font-semibold text-slate-700 dark:text-slate-300'

  return (
    <div className={scopeChoice ? 'grid gap-3 sm:grid-cols-2' : ''}>
      <div className={labelClass}>
        <span>{t('notes.events.sharePermissionLabel')}</span>
        <ThemeSelect
          align="left"
          ariaLabel={t('notes.events.sharePermissionLabel')}
          className="mt-1 min-h-10 w-full px-3 py-2 font-medium"
          disabled={disabled}
          onChange={onPermissionChange}
          options={permissionOptions}
          size="compact"
          value={permission}
        />
      </div>
      {scopeChoice && (
        <div className={labelClass}>
          <span>{t('calendar.linkScope.label')}</span>
          <ThemeSelect
            align="left"
            ariaLabel={t('calendar.linkScope.label')}
            className="mt-1 min-h-10 w-full px-3 py-2 font-medium"
            disabled={disabled}
            onChange={scopeChoice.onChange}
            options={scopes.map((value) => ({ value, label: t(SCOPE_KEYS[value]) }))}
            size="compact"
            value={scopeChoice.value}
          />
        </div>
      )}
    </div>
  )
}

interface EventLinkPickerProps {
  title: string
  searchLabel: string
  searchPlaceholder: string
  emptyText: string
  confirmLabel: string
  query: string
  onQueryChange: (query: string) => void
  items: readonly { id: string; title: string; detail?: string | undefined }[]
  selectedIds: readonly string[]
  onToggle: (id: string) => void
  isLoading: boolean
  permission: NoteEventSharePermission
  onPermissionChange: (permission: NoteEventSharePermission) => void
  onClose: () => void
  onConfirm: () => void
}

export function EventLinkPicker({
  title,
  searchLabel,
  searchPlaceholder,
  emptyText,
  confirmLabel,
  query,
  onQueryChange,
  items,
  selectedIds,
  onToggle,
  isLoading,
  permission,
  onPermissionChange,
  onClose,
  onConfirm,
}: EventLinkPickerProps) {
  const { t } = useTranslation()

  return (
    <div
      className="fixed inset-0 z-60 grid place-items-center bg-slate-900/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      role="presentation"
    >
      <section
        aria-label={title}
        aria-modal="true"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-[#021024]"
        role="dialog"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
          <button
            aria-label={t('notes.events.cancel')}
            className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
            onClick={onClose}
            type="button"
          >
            <Icon className="size-4" name="close" />
          </button>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {searchLabel}
            <input
              className="mt-1 min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-800 outline-hidden transition-all focus:border-blue-600 focus:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-[#071c3d]"
              onChange={(event) => onQueryChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') event.preventDefault()
              }}
              placeholder={searchPlaceholder}
              type="text"
              value={query}
            />
          </label>

          <EventLinkChoices onPermissionChange={onPermissionChange} permission={permission} />

          <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
            {isLoading ? (
              <p className="py-4 text-center text-xs text-slate-500">…</p>
            ) : items.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">{emptyText}</p>
            ) : (
              items.map((item) => {
                const isSelected = selectedIds.includes(item.id)
                return (
                  <button
                    aria-pressed={isSelected}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/80 dark:border-blue-400 dark:bg-blue-950/40'
                        : 'border-slate-200/80 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10'
                    }`}
                    key={item.id}
                    onClick={() => onToggle(item.id)}
                    type="button"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold text-slate-900 dark:text-white">{item.title}</span>
                      {item.detail && (
                        <span className="line-clamp-1 text-[11px] text-slate-500 dark:text-slate-400">{item.detail}</span>
                      )}
                    </span>
                    <span
                      className={`grid size-5 shrink-0 place-items-center rounded-md border text-[11px] transition-colors ${
                        isSelected
                          ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                          : 'border-slate-300 bg-white text-transparent dark:border-white/20 dark:bg-white/5'
                      }`}
                    >
                      <Icon className="size-3" name="check" />
                    </span>
                  </button>
                )
              })
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
              onClick={onClose}
              type="button"
            >
              {t('notes.events.cancel')}
            </button>
            <button
              className="rounded-xl bg-blue-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-50"
              disabled={selectedIds.length === 0 || isLoading}
              onClick={onConfirm}
              type="button"
            >
              {selectedIds.length > 0 ? `${confirmLabel} (${selectedIds.length})` : confirmLabel}
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
