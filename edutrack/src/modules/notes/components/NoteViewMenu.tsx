import { useRef, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import type { NoteListView } from '@/modules/notes/models/notes.types'
import { AnchoredPopover } from '@/shared/components/AnchoredPopover'

const VIEW_ICONS = { all: 'grid', tags: 'tag', folders: 'folder' } as const

interface NoteViewMenuProps {
  view: NoteListView
  views: readonly NoteListView[]
  defaultView: NoteListView | null
  isSavingDefault: boolean
  onSelect: (view: NoteListView) => void
  onSetDefault: () => void
}

export function NoteViewMenu({ view, views, defaultView, isSavingDefault, onSelect, onSetDefault }: NoteViewMenuProps) {
  const { t } = useTranslation()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const label = t(`notes.view.${view}`)
  return (
    <>
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`${t('notes.view.menuAria')}: ${label}`}
        className="glass-select-trigger shrink-0"
        onClick={() => setIsOpen((current) => !current)}
        ref={triggerRef}
        title={t('notes.view.menuAria')}
        type="button"
      >
        <NoteActionIcon className="size-5 shrink-0" name={VIEW_ICONS[view]} />
        <span className="hidden truncate sm:inline">{label}</span>
      </button>
      {isOpen && (
        <AnchoredPopover anchorRef={triggerRef} ariaLabel={t('notes.view.menuAria')} onClose={() => setIsOpen(false)} width={264}>
          <div role="radiogroup" aria-label={t('notes.view.menuAria')}>
            {views.map((item) => (
              <button
                aria-checked={item === view}
                className={`glass-select-option ${item === view ? 'is-selected' : ''}`}
                key={item}
                onClick={() => { onSelect(item); setIsOpen(false) }}
                role="radio"
                type="button"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <NoteActionIcon className="size-5 shrink-0" name={VIEW_ICONS[item]} />
                  <span className="truncate">{t(`notes.view.${item}`)}</span>
                </span>
                {item === defaultView && <span className="shrink-0 rounded-full bg-palette-100 px-2 py-0.5 text-[11px] font-bold text-palette-800 dark:bg-white/10 dark:text-palette-100">{t('notes.view.defaultBadge')}</span>}
              </button>
            ))}
          </div>
          {defaultView && (
            <button
              className="mt-2 min-h-10 w-full rounded-xl border-t border-palette-200/60 px-3 py-2 text-left text-sm font-semibold text-palette-700 transition enabled:hover:bg-palette-100/70 disabled:cursor-default disabled:text-slate-500 dark:border-white/10 dark:text-palette-200 dark:enabled:hover:bg-white/10 dark:disabled:text-slate-400"
              disabled={isSavingDefault || view === defaultView}
              onClick={onSetDefault}
              type="button"
            >
              {t(view === defaultView ? 'notes.view.isDefault' : 'notes.view.setDefault', { view: label })}
            </button>
          )}
        </AnchoredPopover>
      )}
    </>
  )
}
