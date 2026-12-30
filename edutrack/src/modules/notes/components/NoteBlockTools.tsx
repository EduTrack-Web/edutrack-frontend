import type { Editor } from '@tiptap/react'
import { AlignCenter, AlignLeft, AlignRight, Ellipsis, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { AnchoredPopover } from '@/shared/components/AnchoredPopover'

interface ToolAnchor {
  kind: 'image' | 'table'
  top: number
  left: number
}

const IMAGE_TOOLS_WIDTH = 292
const IMAGE_TOOLS_HEIGHT = 44
const TABLE_BUTTON_SIZE = 32
const IMAGE_SIZES = [25, 50, 75, 100] as const
const IMAGE_ALIGNMENTS = [
  { value: 'left', icon: AlignLeft },
  { value: 'center', icon: AlignCenter },
  { value: 'right', icon: AlignRight },
] as const

const measure = (editor: Editor, container: HTMLElement): ToolAnchor | null => {
  if (!editor.isEditable || !editor.isFocused) return null
  const { selection } = editor.state
  const bounds = container.getBoundingClientRect()
  if (editor.isActive('image')) {
    const frame = (editor.view.nodeDOM(selection.from) as HTMLElement | null)?.querySelector?.('.note-image-frame')?.getBoundingClientRect()
    if (!frame) return null
    const above = frame.top - bounds.top - IMAGE_TOOLS_HEIGHT - 4
    const centered = (frame.left + frame.right) / 2 - bounds.left - IMAGE_TOOLS_WIDTH / 2
    return { kind: 'image', top: above >= 0 ? above : frame.top - bounds.top + 6, left: Math.max(4, Math.min(centered, bounds.width - IMAGE_TOOLS_WIDTH - 4)) }
  }
  for (let depth = selection.$head.depth; depth > 0; depth -= 1) {
    if (!['tableCell', 'tableHeader'].includes(selection.$head.node(depth).type.name)) continue
    const cell = (editor.view.nodeDOM(selection.$head.before(depth)) as HTMLElement | null)?.getBoundingClientRect?.()
    if (!cell) return null
    return {
      kind: 'table',
      top: Math.max(0, cell.top - bounds.top - TABLE_BUTTON_SIZE / 2),
      left: Math.max(0, Math.min(cell.right - bounds.left - TABLE_BUTTON_SIZE - 2, bounds.width - TABLE_BUTTON_SIZE)),
    }
  }
  return null
}

const toolbarClass = 'absolute z-20 rounded-xl border border-palette-200/90 bg-white text-palette-900 shadow-lg dark:border-white/20 dark:bg-[#0d182b] dark:text-palette-100'
const imageButtonClass = 'grid h-9 min-w-9 place-items-center rounded-lg px-1 text-[11px] font-bold transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-palette-700 aria-pressed:bg-palette-100 dark:hover:bg-white/15 dark:aria-pressed:bg-white/20'

export function NoteBlockTools({ editor, containerRef }: { editor: Editor; containerRef: RefObject<HTMLDivElement | null> }) {
  const { t } = useTranslation()
  const [anchor, setAnchor] = useState<ToolAnchor | null>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined
    let frame = 0
    const refresh = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        if (editor.isDestroyed) return
        const next = measure(editor, container)
        setAnchor((current) => (
          current?.kind === next?.kind && current?.top === next?.top && current?.left === next?.left ? current : next
        ))
        if (next?.kind !== 'table') setIsMenuOpen(false)
      })
    }
    const observer = new ResizeObserver(refresh)
    observer.observe(container)
    editor.on('transaction', refresh)
    editor.on('focus', refresh)
    editor.on('blur', refresh)
    container.addEventListener('scroll', refresh, true)
    container.addEventListener('load', refresh, true)
    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      editor.off('transaction', refresh)
      editor.off('focus', refresh)
      editor.off('blur', refresh)
      container.removeEventListener('scroll', refresh, true)
      container.removeEventListener('load', refresh, true)
    }
  }, [containerRef, editor])

  if (!anchor) return null
  const position = { top: anchor.top, left: anchor.left }

  if (anchor.kind === 'image') {
    const { align } = editor.getAttributes('image') as { align?: string | null }
    const resize = (percent: number) => {
      const wrapper = editor.view.nodeDOM(editor.state.selection.from) as HTMLElement | null
      const image = wrapper?.querySelector('img')
      if (!wrapper || !image?.naturalWidth) return
      const width = percent === 100 ? image.naturalWidth : Math.round(wrapper.clientWidth * percent / 100)
      editor.chain().updateAttributes('image', {
        width,
        height: Math.max(1, Math.round(width * image.naturalHeight / image.naturalWidth)),
      }).run()
    }
    return (
      <div aria-label={t('notes.imageTools.aria')} className={`${toolbarClass} flex items-center gap-0.5 p-1`} onMouseDown={(event) => event.preventDefault()} role="toolbar" style={position}>
        {IMAGE_ALIGNMENTS.map(({ value, icon: AlignIcon }) => (
          <button aria-label={t(`notes.align.${value}`)} aria-pressed={(align ?? 'center') === value} className={imageButtonClass} key={value} onClick={() => editor.chain().updateAttributes('image', { align: value }).run()} title={t(`notes.align.${value}`)} type="button">
            <AlignIcon aria-hidden="true" className="size-4" />
          </button>
        ))}
        {IMAGE_SIZES.map((percent) => (
          <button aria-label={t('notes.imageTools.size', { percent })} className={imageButtonClass} key={percent} onClick={() => resize(percent)} title={t('notes.imageTools.size', { percent })} type="button">{percent}%</button>
        ))}
        <button aria-label={t('notes.imageTools.remove')} className={`${imageButtonClass} text-rose-600 dark:text-rose-300`} onClick={() => editor.chain().focus().deleteSelection().run()} title={t('notes.imageTools.remove')} type="button">
          <Trash2 aria-hidden="true" className="size-4" />
        </button>
      </div>
    )
  }

  const run = (action: () => boolean) => {
    editor.commands.focus()
    action()
    setIsMenuOpen(false)
  }
  const actions = [
    { label: t('notes.tableTools.rowAbove'), run: () => editor.commands.addRowBefore() },
    { label: t('notes.tableTools.rowBelow'), run: () => editor.commands.addRowAfter() },
    { label: t('notes.tableTools.columnLeft'), run: () => editor.commands.addColumnBefore() },
    { label: t('notes.tableTools.columnRight'), run: () => editor.commands.addColumnAfter() },
    { label: t('notes.tableTools.headerRow'), run: () => editor.commands.toggleHeaderRow() },
    { label: t('notes.tableTools.mergeOrSplit'), run: () => editor.commands.mergeOrSplit(), disabled: !editor.can().mergeOrSplit() },
    { label: t('notes.tableTools.deleteRow'), run: () => editor.commands.deleteRow() || editor.commands.deleteTable(), danger: true },
    { label: t('notes.tableTools.deleteColumn'), run: () => editor.commands.deleteColumn() || editor.commands.deleteTable(), danger: true },
    { label: t('notes.tableTools.deleteTable'), run: () => editor.commands.deleteTable(), danger: true },
  ]
  return (
    <>
      <button
        aria-expanded={isMenuOpen}
        aria-haspopup="dialog"
        aria-label={t('notes.tableTools.aria')}
        className={`${toolbarClass} grid size-8 place-items-center`}
        onClick={() => setIsMenuOpen((current) => !current)}
        onMouseDown={(event) => event.preventDefault()}
        ref={menuButtonRef}
        style={position}
        title={t('notes.tableTools.aria')}
        type="button"
      >
        <Ellipsis aria-hidden="true" className="size-4" />
      </button>
      {isMenuOpen && (
        <AnchoredPopover anchorRef={menuButtonRef} ariaLabel={t('notes.tableTools.aria')} onClose={() => setIsMenuOpen(false)} width={232}>
          <div onMouseDown={(event) => event.preventDefault()}>
            {actions.map(({ label, run: action, disabled, danger }) => (
              <button
                className={`flex min-h-9 w-full items-center rounded-lg px-2.5 text-left text-sm font-semibold transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:cursor-not-allowed disabled:opacity-45 dark:hover:bg-white/10 ${danger ? 'text-rose-600 dark:text-rose-300' : ''}`}
                disabled={disabled}
                key={label}
                onClick={() => run(action)}
                type="button"
              >
                {label}
              </button>
            ))}
          </div>
        </AnchoredPopover>
      )}
    </>
  )
}
