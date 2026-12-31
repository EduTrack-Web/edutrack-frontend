import type { Editor } from '@tiptap/react'
import { AlignCenter, AlignLeft, AlignRight, Ellipsis, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { setNoteCellBackground, type NoteCellScope } from '@/modules/notes/components/noteEditorCommands'
import { NOTE_CELL_COLOR_OPTIONS } from '@/modules/notes/config/notes.config'
import { AnchoredPopover } from '@/shared/components/AnchoredPopover'
import { ColorPanel } from '@/shared/components/ColorPickerButton'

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

const CELL_SCOPES: readonly NoteCellScope[] = ['cell', 'row', 'column', 'table']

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

function CellColorTools({ editor }: { editor: Editor }) {
  const { t } = useTranslation()
  const [scope, setScope] = useState<NoteCellScope>('cell')
  const [isCustom, setIsCustom] = useState(false)
  const cell = { ...editor.getAttributes('tableCell'), ...editor.getAttributes('tableHeader') } as { background?: string | null }
  const [current, setCurrent] = useState(cell.background ?? null)
  const apply = (color: string | null) => {
    setNoteCellBackground(editor, color, scope)
    setCurrent(color)
  }
  const textButton = 'min-h-9 flex-1 rounded-lg px-2 text-xs font-semibold transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-palette-700 aria-expanded:bg-slate-100 dark:hover:bg-white/10 dark:aria-expanded:bg-white/10'

  return (
    <div className="mb-2 border-b border-slate-200 pb-2 dark:border-white/10">
      <p className="px-1 text-xs font-bold text-slate-600 dark:text-slate-300">{t('notes.tableTools.background')}</p>
      <div aria-label={t('notes.tableTools.scopeAria')} className="mt-1.5 grid grid-cols-4 gap-0.5 rounded-xl bg-slate-100 p-0.5 dark:bg-white/10" role="group">
        {CELL_SCOPES.map((value) => (
          <button
            aria-pressed={scope === value}
            className="min-h-8 rounded-[10px] text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-palette-700 aria-pressed:bg-white aria-pressed:shadow-sm dark:aria-pressed:bg-white/20"
            key={value}
            onClick={() => setScope(value)}
            type="button"
          >
            {t(`notes.tableTools.scope.${value}`)}
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-6 gap-1.5">
        {NOTE_CELL_COLOR_OPTIONS.map((color, index) => (
          <button
            aria-label={t('notes.tableTools.backgroundColor', { index: index + 1 })}
            aria-pressed={current === color}
            className={`aspect-square rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 ${current === color ? 'border-palette-900 dark:border-palette-200' : 'border-slate-300 dark:border-white/20'}`}
            key={color}
            onClick={() => apply(color)}
            style={{ backgroundColor: color }}
            type="button"
          />
        ))}
      </div>
      <div className="mt-1.5 flex gap-1">
        <button className={textButton} onClick={() => apply(null)} type="button">{t('notes.tableTools.backgroundNone')}</button>
        <button aria-expanded={isCustom} className={textButton} onClick={() => setIsCustom((value) => !value)} type="button">{t('notes.tableTools.backgroundCustom')}</button>
      </div>
      {isCustom && <div className="mt-1.5 px-1"><ColorPanel onChange={apply} value={current ?? NOTE_CELL_COLOR_OPTIONS[0]} /></div>}
    </div>
  )
}

export function NoteBlockTools({ editor, containerRef }: { editor: Editor; containerRef: RefObject<HTMLDivElement | null> }) {
  const { t } = useTranslation()
  const [anchor, setAnchor] = useState<ToolAnchor | null>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const isMenuOpenRef = useRef(false)

  useEffect(() => { isMenuOpenRef.current = isMenuOpen }, [isMenuOpen])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined
    let frame = 0
    const refresh = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        if (editor.isDestroyed) return
        const next = measure(editor, container)
        if (!next && isMenuOpenRef.current && !editor.isFocused) return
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
  const closeMenu = (byEscape: boolean) => {
    setIsMenuOpen(false)
    if (byEscape) editor.commands.focus()
    else if (!editor.isFocused) setAnchor(null)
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
        <AnchoredPopover anchorRef={menuButtonRef} ariaLabel={t('notes.tableTools.aria')} onClose={closeMenu} width={256}>
          <div onMouseDown={(event) => { if (!(event.target instanceof HTMLInputElement)) event.preventDefault() }}>
            <CellColorTools editor={editor} />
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
