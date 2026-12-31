import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import type { ClearHistoryTarget } from '@/modules/chat/models/clearHistoryTarget'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useTopLayer } from '@/shared/viewmodels/useTopLayer'

const MENU_WIDTH = 216
const MARGIN = 8
const itemClass = 'flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-palette-700'

interface ConversationRowProps {
  target: ClearHistoryTarget
  onClear: (target: ClearHistoryTarget) => void
  onReport?: (() => void) | undefined
  children: ReactNode
}

export function ConversationRow({ target, onClear, onReport, children }: ConversationRowProps) {
  const { t } = useTranslation()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)
  const label = t('chat.conversationMenu.aria', { name: target.name })

  const toggle = () => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (position || !rect) return setPosition(null)
    const height = (onReport ? 2 : 1) * 44 + 14
    const below = rect.bottom + 4
    return setPosition({
      left: Math.min(Math.max(MARGIN, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - MARGIN),
      top: below + height <= window.innerHeight - MARGIN ? below : Math.max(MARGIN, rect.top - height - 4),
    })
  }

  return (
    <div className="chat-row relative">
      {children}
      <button
        aria-expanded={position !== null}
        aria-haspopup="menu"
        aria-label={label}
        className="chat-row-menu absolute top-0.5 right-1.5 grid size-7 place-items-center rounded-lg text-slate-600 transition-colors hover:bg-slate-200 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 aria-expanded:bg-slate-200 dark:text-white/80 dark:hover:bg-white/15 dark:hover:text-white dark:aria-expanded:bg-white/15"
        onClick={toggle}
        ref={buttonRef}
        title={t('chat.conversationMenu.title')}
        type="button"
      >
        <ChatActionIcon className="size-4.5" name="more" />
      </button>
      {position && (
        <ConversationMenu
          buttonRef={buttonRef}
          clearLabel={t(target.conversationType === 'group' ? 'chat.clearHistory.groupAction' : 'chat.clearHistory.directAction')}
          label={label}
          onClear={() => onClear(target)}
          onClose={() => setPosition(null)}
          onReport={onReport}
          position={position}
          reportLabel={t(target.conversationType === 'group' ? 'chat.report.groupAction' : 'chat.report.action')}
        />
      )}
    </div>
  )
}

function ConversationMenu({ buttonRef, clearLabel, label, onClear, onClose, onReport, position, reportLabel }: {
  buttonRef: React.RefObject<HTMLButtonElement | null>
  clearLabel: string
  label: string
  onClear: () => void
  onClose: () => void
  onReport?: (() => void) | undefined
  position: { left: number; top: number }
  reportLabel: string
}) {
  const menuRef = useRef<HTMLDivElement>(null)
  useTopLayer(menuRef, onClose, (event) => {
    if (event.key === 'Tab') return onClose()
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return undefined
    event.preventDefault()
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const current = items.indexOf(document.activeElement as HTMLElement)
    const step = event.key === 'ArrowDown' ? 1 : -1
    return items[current < 0 && step < 0 ? items.length - 1 : (current + step + items.length) % items.length]?.focus()
  })

  useEffect(() => {
    const closeOnOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) onClose()
    }
    document.addEventListener('pointerdown', closeOnOutside)
    window.addEventListener('resize', onClose)
    window.addEventListener('scroll', onClose, true)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('scroll', onClose, true)
    }
  }, [buttonRef, onClose])

  const run = (action: () => void) => () => {
    onClose()
    action()
  }

  return createPortal(
    <div
      aria-label={label}
      className="fixed z-[95] rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl outline-none dark:border-[#213352] dark:bg-[#0b1424]"
      ref={menuRef}
      role="menu"
      style={{ ...position, width: MENU_WIDTH }}
      tabIndex={-1}
    >
      {onReport && (
        <button className={`${itemClass} text-[#052659] hover:bg-palette-50 dark:text-white dark:hover:bg-white/10`} onClick={run(onReport)} role="menuitem" type="button">
          <ChatActionIcon className="size-4 shrink-0" name="flag" />
          {reportLabel}
        </button>
      )}
      <button className={`${itemClass} text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10`} onClick={run(onClear)} role="menuitem" type="button">
        <ChatActionIcon className="size-4 shrink-0" name="trash" />
        {clearLabel}
      </button>
    </div>,
    document.body,
  )
}
