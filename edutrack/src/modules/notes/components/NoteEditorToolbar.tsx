import { useEditorState, type Editor } from '@tiptap/react'
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, CodeXml, Highlighter, IndentDecrease, IndentIncrease,
  Link2, Minus, Paperclip, Plus, Quote, Redo2, Sigma, Strikethrough, Table, Undo2, type LucideIcon,
} from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { EditorToolbarIcon, type EditorToolbarIconName } from '@/modules/notes/components/EditorToolbarIcon'
import type { NoteTextAlign } from '@/modules/notes/components/noteRichExtensions'
import { NOTE_FILE_ACCEPT, NOTE_IMAGE_FILE_ACCEPT } from '@/modules/notes/config/notes.config'
import { toLinkAddress } from '@/modules/notes/models/noteContentFormat'
import { AnchoredPopover } from '@/shared/components/AnchoredPopover'
import { ColorPickerButton } from '@/shared/components/ColorPickerButton'
import { GlassSelect } from '@/shared/components/GlassSelect'

type TextStyleValue = 'paragraph' | 'h1' | 'h2' | 'h3'

const HIGHLIGHT_COLORS = ['#fff3a3', '#ffd8a8', '#ffc9c9', '#fcc2d7', '#d0bfff', '#a5d8ff', '#b2f2bb', '#dee2e6'] as const
const ALIGNMENTS: ReadonlyArray<{ value: NoteTextAlign; icon: LucideIcon }> = [
  { value: 'left', icon: AlignLeft },
  { value: 'center', icon: AlignCenter },
  { value: 'right', icon: AlignRight },
  { value: 'justify', icon: AlignJustify },
]

const controlClass = (active = false): string => `note-toolbar-control${active ? ' is-active' : ''}`
const menuItemClass = 'flex min-h-10 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm font-semibold transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:cursor-not-allowed disabled:opacity-45 dark:hover:bg-white/10'

interface ToolButtonProps {
  active?: boolean
  children: ReactNode
  disabled?: boolean
  label: string
  onClick: () => void
}

function ToolButton({ active, children, disabled = false, label, onClick }: ToolButtonProps) {
  return (
    <button aria-label={label} aria-pressed={active} className={controlClass(active)} disabled={disabled} onClick={onClick} title={label} type="button">
      {children}
    </button>
  )
}

interface ToolPopoverProps {
  active?: boolean
  children: (close: () => void) => ReactNode
  disabled?: boolean
  icon: ReactNode
  label: string
  onEscape: () => void
  width: number
}

function ToolPopover({ active = false, children, disabled = false, icon, label, onEscape, width }: ToolPopoverProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={label}
        className={controlClass(active)}
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
        ref={buttonRef}
        title={label}
        type="button"
      >
        {icon}
      </button>
      {isOpen && !disabled && (
        <AnchoredPopover anchorRef={buttonRef} ariaLabel={label} onClose={(byEscape) => { setIsOpen(false); if (byEscape) onEscape() }} width={width}>
          {children(() => setIsOpen(false))}
        </AnchoredPopover>
      )}
    </>
  )
}

function LinkForm({ editor, onDone }: { editor: Editor; onDone: () => void }) {
  const { t } = useTranslation()
  const current = String(editor.getAttributes('link').href ?? '')
  const [value, setValue] = useState(current)
  const [isInvalid, setIsInvalid] = useState(false)

  const apply = () => {
    const href = toLinkAddress(value)
    if (!href) {
      setIsInvalid(true)
      return
    }
    const chain = editor.chain().focus()
    if (editor.state.selection.empty && !current) {
      chain.insertContent({ type: 'text', text: value.trim(), marks: [{ type: 'link', attrs: { href } }] }).run()
    } else {
      chain.extendMarkRange('link').setLink({ href }).run()
    }
    onDone()
  }

  return (
    <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); apply() }}>
      <label className="block text-xs font-bold">
        {t('notes.link.address')}
        <input
          aria-invalid={isInvalid}
          autoFocus
          className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal outline-none focus:border-palette-700 dark:border-white/15 dark:bg-white/5"
          inputMode="url"
          onChange={(event) => { setValue(event.target.value); setIsInvalid(false) }}
          placeholder="https://"
          value={value}
        />
      </label>
      {isInvalid && <p className="text-xs font-semibold text-red-600 dark:text-red-300" role="alert">{t('notes.link.invalid')}</p>}
      <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
        <button className="min-h-9 rounded-xl bg-palette-900 px-3 text-white dark:bg-palette-200 dark:text-palette-950" type="submit">{t('notes.link.apply')}</button>
        {current && (
          <>
            <a className="inline-flex min-h-9 items-center rounded-xl border border-slate-300 px-3 dark:border-white/15" href={current} rel="noopener noreferrer nofollow" target="_blank">{t('notes.link.open')}</a>
            <button
              className="min-h-9 rounded-xl px-3 text-rose-600 dark:text-rose-300"
              onClick={() => { editor.chain().focus().extendMarkRange('link').unsetLink().run(); onDone() }}
              type="button"
            >
              {t('notes.link.remove')}
            </button>
          </>
        )}
      </div>
    </form>
  )
}

interface NoteEditorToolbarProps {
  editor: Editor
  isRich: boolean
  isUploading: boolean
  onInsertFiles: (files: File[]) => void
  onInsertFormula: () => void
}

export function NoteEditorToolbar({ editor, isRich, isUploading, onInsertFiles, onInsertFormula }: NoteEditorToolbarProps) {
  const { t } = useTranslation()
  const imageInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const level = [1, 2, 3].find((value) => current.isActive('heading', { level: value }))
      const { textAlign } = { ...current.getAttributes('paragraph'), ...current.getAttributes('heading') } as { textAlign?: NoteTextAlign }
      return {
        style: (level ? `h${level}` : 'paragraph') as TextStyleValue,
        bold: current.isActive('bold'),
        italic: current.isActive('italic'),
        underline: current.isActive('underline'),
        strike: current.isActive('strike'),
        link: current.isActive('link'),
        bulletList: current.isActive('bulletList'),
        orderedList: current.isActive('orderedList'),
        taskList: current.isActive('taskList'),
        blockquote: current.isActive('blockquote'),
        codeBlock: current.isActive('codeBlock'),
        table: current.isActive('table'),
        align: textAlign ?? 'left',
        textColor: current.getAttributes('textStyle').color as string | undefined,
        highlight: current.getAttributes('highlight').color as string | undefined,
        canUndo: current.can().undo(),
        canRedo: current.can().redo(),
      }
    },
  })

  const focusEditor = () => { editor.commands.focus() }
  const textColor = typeof state.textColor === 'string' ? state.textColor : '#052659'
  const applyTextStyle = (value: TextStyleValue) => {
    if (value === 'paragraph') editor.chain().focus().setParagraph().run()
    else editor.chain().focus().setHeading({ level: Number(value.slice(1)) as 1 | 2 | 3 }).run()
  }
  const changeIndent = (delta: 1 | -1) => {
    const item = editor.isActive('taskItem') ? 'taskItem' : editor.isActive('listItem') ? 'listItem' : null
    const chain = editor.chain().focus()
    if (!item) chain.changeNoteIndent(delta).run()
    else if (delta > 0) chain.sinkListItem(item).run()
    else chain.liftListItem(item).run()
  }
  const legacyTool = (name: EditorToolbarIconName, label: string, active: boolean, onClick: () => void) => (
    <ToolButton active={active} label={label} onClick={onClick}><EditorToolbarIcon name={name} /></ToolButton>
  )
  const takeFiles = (input: HTMLInputElement) => {
    const files = [...input.files ?? []]
    input.value = ''
    if (files.length > 0) onInsertFiles(files)
  }
  const CurrentAlign = ALIGNMENTS.find(({ value }) => value === state.align)?.icon ?? AlignLeft

  return (
    <div aria-label={t('notes.toolbar.aria')} className="note-toolbar" role="toolbar">
      <ToolButton disabled={!state.canUndo} label={t('notes.toolbar.undo')} onClick={() => editor.chain().focus().undo().run()}><Undo2 aria-hidden="true" className="size-4.5" /></ToolButton>
      <ToolButton disabled={!state.canRedo} label={t('notes.toolbar.redo')} onClick={() => editor.chain().focus().redo().run()}><Redo2 aria-hidden="true" className="size-4.5" /></ToolButton>
      <GlassSelect
        ariaLabel={t('notes.toolbar.textStyleAria')}
        className="note-text-style-trigger"
        menuClassName="note-text-style-menu"
        onChange={applyTextStyle}
        options={[
          { value: 'paragraph', label: t('notes.toolbar.paragraph') },
          { value: 'h1', label: t('notes.toolbar.h1') },
          { value: 'h2', label: t('notes.toolbar.h2') },
          { value: 'h3', label: t('notes.toolbar.h3') },
        ]}
        value={state.style}
      />
      <ColorPickerButton
        ariaLabel={t('notes.toolbar.textColor')}
        className={`${controlClass()} relative`}
        onChange={(color) => editor.chain().setColor(color).run()}
        onEscape={() => editor.commands.focus()}
        value={textColor}
      >
        <EditorToolbarIcon name="textColor" />
        <span className="absolute inset-x-3 bottom-1.5 h-1 rounded-full" style={{ backgroundColor: textColor }} />
      </ColorPickerButton>
      {isRich && (
        <ToolPopover active={Boolean(state.highlight)} icon={<Highlighter aria-hidden="true" className="size-4.5" />} label={t('notes.toolbar.highlight')} onEscape={focusEditor} width={196}>
          {(close) => (
            <div className="grid grid-cols-4 gap-2">
              {HIGHLIGHT_COLORS.map((color, index) => (
                <button
                  aria-label={t('notes.toolbar.highlightColor', { index: index + 1 })}
                  aria-pressed={state.highlight === color}
                  className={`size-9 rounded-full border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 ${state.highlight === color ? 'border-palette-900 dark:border-palette-200' : 'border-slate-300 dark:border-white/20'}`}
                  key={color}
                  onClick={() => { editor.chain().focus().setHighlight({ color }).run(); close() }}
                  style={{ backgroundColor: color }}
                  type="button"
                />
              ))}
              <button className={`${menuItemClass} col-span-4 justify-center`} onClick={() => { editor.chain().focus().unsetHighlight().run(); close() }} type="button">
                {t('notes.toolbar.highlightNone')}
              </button>
            </div>
          )}
        </ToolPopover>
      )}
      {legacyTool('bold', t('notes.toolbar.bold'), state.bold, () => editor.chain().focus().toggleBold().run())}
      {legacyTool('italic', t('notes.toolbar.italic'), state.italic, () => editor.chain().focus().toggleItalic().run())}
      {legacyTool('underline', t('notes.toolbar.underline'), state.underline, () => editor.chain().focus().toggleUnderline().run())}
      {isRich && (
        <>
          <ToolButton active={state.strike} label={t('notes.toolbar.strike')} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough aria-hidden="true" className="size-4.5" /></ToolButton>
          <ToolPopover active={state.link} disabled={state.codeBlock} icon={<Link2 aria-hidden="true" className="size-4.5" />} label={t('notes.toolbar.link')} onEscape={focusEditor} width={300}>
            {(close) => <LinkForm editor={editor} onDone={close} />}
          </ToolPopover>
          <ToolPopover active={state.align !== 'left'} icon={<CurrentAlign aria-hidden="true" className="size-4.5" />} label={t('notes.toolbar.align')} onEscape={focusEditor} width={216}>
            {(close) => (
              <div className="grid grid-cols-4 gap-2">
                {ALIGNMENTS.map(({ value, icon: AlignIcon }) => (
                  <ToolButton active={state.align === value} key={value} label={t(`notes.align.${value}`)} onClick={() => { editor.chain().focus().setNoteAlign(value).run(); close() }}>
                    <AlignIcon aria-hidden="true" className="size-4.5" />
                  </ToolButton>
                ))}
                <button className={`${menuItemClass} col-span-4`} onClick={() => changeIndent(1)} type="button"><IndentIncrease aria-hidden="true" className="size-4.5" />{t('notes.toolbar.indent')}</button>
                <button className={`${menuItemClass} col-span-4`} onClick={() => changeIndent(-1)} type="button"><IndentDecrease aria-hidden="true" className="size-4.5" />{t('notes.toolbar.outdent')}</button>
              </div>
            )}
          </ToolPopover>
        </>
      )}
      {legacyTool('bulletList', t('notes.toolbar.bulletList'), state.bulletList, () => editor.chain().focus().toggleBulletList().run())}
      {legacyTool('orderedList', t('notes.toolbar.orderedList'), state.orderedList, () => editor.chain().focus().toggleOrderedList().run())}
      {legacyTool('taskList', t('notes.toolbar.taskList'), state.taskList, () => editor.chain().focus().toggleTaskList().run())}
      <button aria-label={t('notes.toolbar.insertImage')} className={controlClass()} disabled={isUploading} onClick={() => imageInputRef.current?.click()} title={t('notes.toolbar.insertImage')} type="button">
        {isUploading
          ? <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          : <EditorToolbarIcon name="image" />}
      </button>
      {isRich && (
        <ToolPopover icon={<Plus aria-hidden="true" className="size-4.5" />} label={t('notes.toolbar.insert')} onEscape={focusEditor} width={232}>
          {(close) => {
            const items: Array<{ icon: LucideIcon; label: string; run: () => void; disabled?: boolean }> = [
              { icon: Table, label: t('notes.insert.table'), disabled: state.table, run: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
              { icon: Paperclip, label: t('notes.insert.file'), disabled: isUploading, run: () => fileInputRef.current?.click() },
              { icon: Sigma, label: t('notes.insert.formula'), disabled: state.codeBlock, run: onInsertFormula },
              { icon: Quote, label: t('notes.insert.quote'), run: () => editor.chain().focus().toggleBlockquote().run() },
              { icon: CodeXml, label: t('notes.insert.codeBlock'), run: () => editor.chain().focus().toggleCodeBlock().run() },
              { icon: Minus, label: t('notes.insert.rule'), disabled: state.table, run: () => editor.chain().focus().setHorizontalRule().run() },
            ]
            return items.map(({ icon: ItemIcon, label, run, disabled }) => (
              <button className={menuItemClass} disabled={disabled} key={label} onClick={() => { close(); run() }} type="button">
                <ItemIcon aria-hidden="true" className="size-4.5 shrink-0" />{label}
              </button>
            ))
          }}
        </ToolPopover>
      )}
      <input accept={NOTE_IMAGE_FILE_ACCEPT} className="sr-only" multiple onChange={(event) => takeFiles(event.target)} ref={imageInputRef} type="file" />
      {isRich && <input accept={NOTE_FILE_ACCEPT} aria-label={t('notes.insert.file')} className="sr-only" multiple onChange={(event) => takeFiles(event.target)} ref={fileInputRef} tabIndex={-1} type="file" />}
    </div>
  )
}
