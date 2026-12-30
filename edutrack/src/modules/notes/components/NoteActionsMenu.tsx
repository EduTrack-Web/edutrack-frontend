import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'

interface NoteActionsMenuProps {
  compact?: boolean
  isDuplicating: boolean
  isPinned?: boolean
  onDelete?: (() => void) | undefined
  onDuplicate: () => void
  onMoveToFolder?: (() => void) | undefined
  onRemoveFromFolder?: (() => void) | undefined
  onTags: () => void
  onTogglePin?: (() => void) | undefined
}

export function NoteActionsMenu({
  compact = false,
  isDuplicating,
  isPinned = false,
  onDelete,
  onDuplicate,
  onMoveToFolder,
  onRemoveFromFolder,
  onTags,
  onTogglePin,
}: NoteActionsMenuProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const [menuPosition, setMenuPosition] = useState({ left: 12, top: 12, width: 224 })

  useEffect(() => {
    if (!isOpen) return undefined
    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !popupRef.current?.contains(target)) setIsOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    const closeOnViewportChange = () => setIsOpen(false)
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    window.addEventListener('resize', closeOnViewportChange)
    window.addEventListener('scroll', closeOnViewportChange, true)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('resize', closeOnViewportChange)
      window.removeEventListener('scroll', closeOnViewportChange, true)
    }
  }, [isOpen])

  const runAndClose = (action: () => void) => {
    setIsOpen(false)
    action()
  }

  const toggleMenu = () => {
    if (isOpen) {
      setIsOpen(false)
      return
    }
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect) {
      const margin = 12
      const width = Math.min(224, window.innerWidth - margin * 2)
      const itemCount = 2 + [onTogglePin, onMoveToFolder, onRemoveFromFolder, onDelete].filter(Boolean).length
      const estimatedHeight = itemCount * 44 + 18
      const left = Math.min(
        Math.max(margin, rect.right - width),
        window.innerWidth - width - margin,
      )
      const top = rect.bottom + 8 + estimatedHeight <= window.innerHeight - margin
        ? rect.bottom + 8
        : Math.max(margin, rect.top - estimatedHeight - 8)
      setMenuPosition({ left, top, width })
    }
    setIsOpen(true)
  }

  return (
    <div className="relative" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} ref={menuRef}>
      <button aria-expanded={isOpen} aria-haspopup="menu" aria-label={t('notes.actions.menuAria')} className={compact ? 'note-more-button !size-7 !p-1' : 'grid size-9 shrink-0 place-items-center rounded-xl border border-slate-300/80 bg-white/80 text-palette-900 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-palette-700 dark:border-white/15 dark:bg-white/5 dark:text-palette-200 dark:hover:bg-white/10'} onClick={toggleMenu} ref={buttonRef} title={t('notes.actions.menuAria')} type="button">
        <NoteActionIcon className={compact ? 'size-4' : 'size-5'} name="moreVertical" />
      </button>
      {isOpen && createPortal(
        <div className="glass-panel fixed z-50 rounded-2xl p-2 shadow-2xl" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} ref={popupRef} role="menu" style={{ left: menuPosition.left, top: menuPosition.top, width: menuPosition.width }}>
          {onTogglePin && (
            <button className="account-menu-item w-full" onClick={() => runAndClose(onTogglePin)} role="menuitem" type="button">
              <NoteActionIcon name={isPinned ? 'unpin' : 'pin'} />
              <span>{t(isPinned ? 'notes.actions.unpin' : 'notes.actions.pin')}</span>
            </button>
          )}
          <button className="account-menu-item w-full" onClick={() => runAndClose(onTags)} role="menuitem" type="button">
            <NoteActionIcon name="tag" />
            <span>{t('notes.actions.tags')}</span>
          </button>
          {onMoveToFolder && (
            <button className="account-menu-item w-full" onClick={() => runAndClose(onMoveToFolder)} role="menuitem" type="button">
              <NoteActionIcon name="folderMove" />
              <span>{t('notes.actions.moveToFolder')}</span>
            </button>
          )}
          {onRemoveFromFolder && (
            <button className="account-menu-item w-full" onClick={() => runAndClose(onRemoveFromFolder)} role="menuitem" type="button">
              <NoteActionIcon name="folder" />
              <span>{t('notes.folderShare.removeNote')}</span>
            </button>
          )}
          <button className="account-menu-item w-full" disabled={isDuplicating} onClick={() => runAndClose(onDuplicate)} role="menuitem" type="button">
            <NoteActionIcon name="duplicate" />
            <span>{t(isDuplicating ? 'notes.actions.duplicating' : 'notes.actions.duplicate')}</span>
          </button>
          {onDelete && (
            <button className="account-menu-item w-full text-red-600 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/20" onClick={() => runAndClose(onDelete)} role="menuitem" type="button">
              <NoteActionIcon name="trash" />
              <span>{t('notes.actions.moveToTrash')}</span>
            </button>
          )}
        </div>
      , document.body)}
    </div>
  )
}
