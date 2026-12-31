import type { ReactNode } from 'react'

import type { DisplayLinkedNote } from '@/modules/calendar/models/linkedNotesDraft'
import { usePermissionOptions } from '@/modules/calendar/viewmodels/usePermissionOptions'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NoteEventSharePermission } from '@/modules/notes/models/notes.types'
import { Icon } from '@/shared/components/Icon'
import { ThemeSelect } from '@/shared/components/ThemeSelect'

interface EventLinkRowProps {
  link: DisplayLinkedNote
  title: string
  icon?: ReactNode
  detail?: string | undefined
  openLabel: string
  removeLabel: string
  roleLabel?: string
  canChangePermission: boolean
  canRemove: boolean
  onOpen: () => void
  onPermissionChange: (permission: NoteEventSharePermission) => void
  onRemove: () => void
  onUndo: () => void
}

export function EventLinkRow({
  link,
  title,
  icon,
  detail,
  openLabel,
  removeLabel,
  roleLabel,
  canChangePermission,
  canRemove,
  onOpen,
  onPermissionChange,
  onRemove,
  onUndo,
}: EventLinkRowProps) {
  const { t } = useTranslation()
  const permissionOptions = usePermissionOptions()
  const status = link.isPendingAdd
    ? t('notes.events.pendingAddBadge')
    : link.isPendingRemoval ? t('notes.events.pendingRemoveBadge') : undefined

  return (
    <div
      className={`flex min-h-9 w-full rounded-xl border px-3 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2 border-slate-200/80 bg-white text-xs transition-colors dark:border-white/10 dark:bg-white/5 ${
        link.isPendingRemoval
          ? 'items-center justify-between gap-2'
          : `flex-col gap-1.5 ${link.isPendingAdd ? 'border-dashed' : ''}`
      }`}
      title={status}
    >
      {status && <span className="sr-only">{status}</span>}
      <button
        aria-label={openLabel}
        className="flex min-w-0 items-center gap-2 text-left sm:flex-1 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-blue-300"
        onClick={onOpen}
        type="button"
      >
        {icon}
        <span className="min-w-0">
          <span
            className={`block truncate font-medium ${
              link.isPendingRemoval
                ? 'text-slate-500 italic line-through dark:text-slate-400'
                : 'text-slate-800 dark:text-white'
            }`}
          >
            {title}
          </span>
          {detail && !link.isPendingRemoval && (
            <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">{detail}</span>
          )}
        </span>
      </button>

      <div className="flex shrink-0 items-center justify-between gap-1.5">
        {canChangePermission && !link.isPendingRemoval ? (
          <ThemeSelect
            align="right"
            ariaLabel={`${t('notes.events.sharePermissionLabel')}: ${title}`}
            className="rounded-lg px-2 py-1 text-[11px] font-medium"
            onChange={onPermissionChange}
            options={permissionOptions}
            size="compact"
            value={link.effectivePermission}
          />
        ) : roleLabel && !link.isPendingRemoval ? (
          <span className="text-[11px] text-slate-500 dark:text-slate-400">{roleLabel}</span>
        ) : null}

        {canRemove && (
          link.isPendingRemoval ? (
            <button
              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 dark:text-blue-200 dark:hover:bg-white/10"
              onClick={onUndo}
              type="button"
            >
              {t('notes.events.undoRemove')}
            </button>
          ) : (
            <button
              aria-label={removeLabel}
              className="grid size-7 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
              onClick={onRemove}
              title={t('notes.events.removeLink')}
              type="button"
            >
              <Icon className="size-3.5" name="close" />
            </button>
          )
        )}
      </div>
    </div>
  )
}
