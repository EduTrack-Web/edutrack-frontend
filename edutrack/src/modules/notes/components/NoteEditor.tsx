import { Image } from '@tiptap/extension-image'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { EditorToolbarIcon } from '@/modules/notes/components/EditorToolbarIcon'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import {
  RemoteCursorsExtension,
  remoteCursorsPluginKey,
} from '@/modules/notes/components/remoteCursorsExtension'
import { NOTE_IMAGE_FILE_ACCEPT } from '@/modules/notes/config/notes.config'
import type {
  NoteContentNode,
  NoteImageUploadResult,
  NoteRemoteCursor,
} from '@/modules/notes/models/notes.types'
import { GlassSelect } from '@/shared/components/GlassSelect'

interface NoteEditorProps {
  initialContent: NoteContentNode
  syncedContent?: NoteContentNode | null
  syncedVersion?: number
  remoteCursors?: NoteRemoteCursor[]
  isUploadingImage: boolean
  onChange: (content: NoteContentNode) => void
  onReady: (content: NoteContentNode) => void
  onUploadImage: (file: File) => Promise<NoteImageUploadResult | undefined>
  onCursorChange?: (selection: { from: number; to: number }) => void
  editable?: boolean
  canComment?: boolean
  onCommentSelection?: (quote: string) => void
}

const NOTE_COMMENT_QUOTE_MAX_LENGTH = 300

interface SelectionCommentAction {
  quote: string
  top: number
  left: number
}

const resolveSelectionPosition = (container: HTMLElement): { top: number; left: number } | null => {
  const domSelection = window.getSelection()
  if (!domSelection || domSelection.rangeCount === 0 || domSelection.isCollapsed) return null
  const range = domSelection.getRangeAt(0)
  const rawRect = range.getBoundingClientRect()
  const rect = rawRect.width > 0 || rawRect.height > 0 ? rawRect : range.getClientRects()[0]
  if (!rect) return null
  const containerRect = container.getBoundingClientRect()
  const relativeTop = rect.top - containerRect.top
  const top = relativeTop >= 44 ? relativeTop - 40 : rect.bottom - containerRect.top + 6
  const left = Math.min(
    Math.max(8, rect.right - containerRect.left - 36),
    Math.max(8, containerRect.width - 44),
  )
  return { top: Math.max(6, top), left }
}

const NoteImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      publicId: { default: null, rendered: false },
    }
  },
})

type TextStyleValue = 'paragraph' | 'h1' | 'h2' | 'h3'

const toolbarButtonClass = (active: boolean): string =>
  `note-toolbar-control${active ? ' is-active' : ''}`

export function NoteEditor({
  initialContent,
  syncedContent,
  syncedVersion = 0,
  remoteCursors = [],
  isUploadingImage,
  onChange,
  onReady,
  onUploadImage,
  onCursorChange,
  editable = true,
  canComment = false,
  onCommentSelection,
}: NoteEditorProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const editorContainerRef = useRef<HTMLDivElement>(null)
  const lastAppliedSyncRef = useRef(0)
  const onCursorChangeRef = useRef(onCursorChange)
  const [contentError, setContentError] = useState<string | null>(null)
  const [selectionAction, setSelectionAction] = useState<SelectionCommentAction | null>(null)

  useEffect(() => {
    onCursorChangeRef.current = onCursorChange
  }, [onCursorChange])

  const syncSelectionAction = useCallback((explicitQuote?: string) => {
    if (!canComment) {
      setSelectionAction(null)
      return
    }
    const container = editorContainerRef.current
    const domSelection = window.getSelection()
    if (!container || !domSelection) return
    const anchor = domSelection.anchorNode
    const focus = domSelection.focusNode
    const isInside = Boolean(anchor && focus && container.contains(anchor) && container.contains(focus))
    if (!isInside) return
    if (domSelection.isCollapsed) {
      setSelectionAction(null)
      return
    }
    const quote = (explicitQuote ?? domSelection.toString())
      .replace(/\s+/gu, ' ')
      .trim()
      .slice(0, NOTE_COMMENT_QUOTE_MAX_LENGTH)
    if (!quote) {
      setSelectionAction(null)
      return
    }
    const position = resolveSelectionPosition(container)
    if (!position) {
      setSelectionAction(null)
      return
    }
    setSelectionAction({ quote, ...position })
  }, [canComment])

  const textStyleOptions: ReadonlyArray<{ value: TextStyleValue; label: string }> = [
    { value: 'paragraph', label: t('notes.toolbar.paragraph') },
    { value: 'h1', label: t('notes.toolbar.h1') },
    { value: 'h2', label: t('notes.toolbar.h2') },
    { value: 'h3', label: t('notes.toolbar.h3') },
  ]

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        blockquote: false,
        codeBlock: false,
        heading: { levels: [1, 2, 3] },
        horizontalRule: false,
        link: false,
        strike: false,
      }),
      TextStyle,
      Color,
      TaskList,
      TaskItem.configure({ nested: true }),
      NoteImage.configure({ allowBase64: false, inline: false }),
      RemoteCursorsExtension,
    ],
    content: initialContent,
    enableContentCheck: true,
    editable,
    editorProps: {
      attributes: {
        class: 'note-editor-content',
        'aria-label': t('notes.editor.contentAria'),
      },
    },
    onCreate: ({ editor: currentEditor }) => onReady(currentEditor.getJSON() as NoteContentNode),
    onContentError: () => setContentError(t('notes.toolbar.incompatibleContent')),
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getJSON() as NoteContentNode)
      if (currentEditor.isFocused) {
        const { from, to } = currentEditor.state.selection
        onCursorChangeRef.current?.({ from, to })
      }
    },
    onFocus: ({ editor: currentEditor }) => {
      const { from, to } = currentEditor.state.selection
      onCursorChangeRef.current?.({ from, to })
    },
    onSelectionUpdate: ({ editor: currentEditor }) => {
      const { from, to, empty } = currentEditor.state.selection
      if (currentEditor.isFocused) {
        onCursorChangeRef.current?.({ from, to })
      }
      if (empty) {
        setSelectionAction(null)
        return
      }
      const excerpt = currentEditor.state.doc.textBetween(from, to, ' ')
      syncSelectionAction(excerpt)
    },
  })

  const toolbarState = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      heading: currentEditor.isActive('heading', { level: 1 })
        ? 'h1'
        : currentEditor.isActive('heading', { level: 2 })
          ? 'h2'
          : currentEditor.isActive('heading', { level: 3 })
            ? 'h3'
            : 'paragraph',
      bold: currentEditor.isActive('bold'),
      italic: currentEditor.isActive('italic'),
      underline: currentEditor.isActive('underline'),
      bulletList: currentEditor.isActive('bulletList'),
      orderedList: currentEditor.isActive('orderedList'),
      taskList: currentEditor.isActive('taskList'),
      textColor: currentEditor.getAttributes('textStyle').color,
    }),
  })

  useEffect(() => {
    editor?.setEditable(editable)
  }, [editable, editor])

  useEffect(() => {
    if (!canComment) return undefined
    const handleSelectionChange = () => syncSelectionAction()
    const handlePointerDown = (event: PointerEvent) => {
      if (!editorContainerRef.current?.contains(event.target as Node)) {
        setSelectionAction(null)
      }
    }
    document.addEventListener('selectionchange', handleSelectionChange)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [canComment, syncSelectionAction])

  useEffect(() => {
    if (!editor || !syncedContent || syncedVersion <= lastAppliedSyncRef.current) return
    lastAppliedSyncRef.current = syncedVersion
    const wasFocused = editor.isFocused
    const { from, to } = editor.state.selection
    editor.commands.setContent(syncedContent, { emitUpdate: false })
    if (wasFocused) {
      const maxPos = editor.state.doc.content.size
      editor.commands.setTextSelection({
        from: Math.max(0, Math.min(from, maxPos)),
        to: Math.max(0, Math.min(to, maxPos)),
      })
    }
  }, [editor, syncedContent, syncedVersion])

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    editor.view.dispatch(editor.state.tr.setMeta(remoteCursorsPluginKey, remoteCursors))
  }, [editor, remoteCursors])

  const applyTextStyle = (value: TextStyleValue) => {
    if (!editor) return
    if (value === 'paragraph') editor.chain().focus().setParagraph().run()
    else editor.chain().focus().setHeading({ level: Number(value.slice(1)) as 1 | 2 | 3 }).run()
  }

  const selectImage = async (file: File | undefined) => {
    if (!file || !editor) return
    const uploaded = await onUploadImage(file)
    if (uploaded) {
      editor.chain().focus().insertContent({
        type: 'image',
        attrs: {
          src: uploaded.src,
          publicId: uploaded.publicId,
          alt: file.name,
          title: null,
          width: uploaded.width,
          height: uploaded.height,
        },
      }).run()
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  if (!editor) return <div className="h-72 animate-pulse rounded-2xl bg-palette-100 dark:bg-white/5" />

  return (
    <div className="note-editor min-w-0 rounded-2xl border border-palette-200/80 bg-white/20 dark:border-white/10 dark:bg-black/5">
      {editable && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-palette-200/70 p-1.5 dark:border-white/10" role="toolbar" aria-label={t('notes.toolbar.aria')}>
          <GlassSelect
            ariaLabel={t('notes.toolbar.textStyleAria')}
            className="note-text-style-trigger"
            menuClassName="note-text-style-menu"
            onChange={applyTextStyle}
            options={textStyleOptions}
            value={(toolbarState?.heading ?? 'paragraph') as TextStyleValue}
          />
          <label aria-label={t('notes.toolbar.textColor')} className={`${toolbarButtonClass(false)} relative cursor-pointer`} title={t('notes.toolbar.textColor')}>
            <EditorToolbarIcon name="textColor" />
            <span className="absolute inset-x-3 bottom-1.5 h-1 rounded-full" style={{ backgroundColor: typeof toolbarState?.textColor === 'string' ? toolbarState.textColor : '#052659' }} />
            <input
              className="absolute inset-0 cursor-pointer opacity-0"
              onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}
              type="color"
              value={typeof toolbarState?.textColor === 'string' ? toolbarState.textColor : '#052659'}
            />
          </label>
          <button aria-label={t('notes.toolbar.bold')} aria-pressed={toolbarState?.bold ?? false} className={toolbarButtonClass(toolbarState?.bold ?? false)} onClick={() => editor.chain().focus().toggleBold().run()} title={t('notes.toolbar.bold')} type="button"><EditorToolbarIcon name="bold" /></button>
          <button aria-label={t('notes.toolbar.italic')} aria-pressed={toolbarState?.italic ?? false} className={toolbarButtonClass(toolbarState?.italic ?? false)} onClick={() => editor.chain().focus().toggleItalic().run()} title={t('notes.toolbar.italic')} type="button"><EditorToolbarIcon name="italic" /></button>
          <button aria-label={t('notes.toolbar.underline')} aria-pressed={toolbarState?.underline ?? false} className={toolbarButtonClass(toolbarState?.underline ?? false)} onClick={() => editor.chain().focus().toggleUnderline().run()} title={t('notes.toolbar.underline')} type="button"><EditorToolbarIcon name="underline" /></button>
          <button aria-label={t('notes.toolbar.bulletList')} aria-pressed={toolbarState?.bulletList ?? false} className={toolbarButtonClass(toolbarState?.bulletList ?? false)} onClick={() => editor.chain().focus().toggleBulletList().run()} title={t('notes.toolbar.bulletList')} type="button"><EditorToolbarIcon name="bulletList" /></button>
          <button aria-label={t('notes.toolbar.orderedList')} aria-pressed={toolbarState?.orderedList ?? false} className={toolbarButtonClass(toolbarState?.orderedList ?? false)} onClick={() => editor.chain().focus().toggleOrderedList().run()} title={t('notes.toolbar.orderedList')} type="button"><EditorToolbarIcon name="orderedList" /></button>
          <button aria-label={t('notes.toolbar.taskList')} aria-pressed={toolbarState?.taskList ?? false} className={toolbarButtonClass(toolbarState?.taskList ?? false)} onClick={() => editor.chain().focus().toggleTaskList().run()} title={t('notes.toolbar.taskList')} type="button"><EditorToolbarIcon name="taskList" /></button>
          <button aria-label={t('notes.toolbar.insertImage')} className={toolbarButtonClass(false)} disabled={isUploadingImage} onClick={() => fileInputRef.current?.click()} title={t('notes.toolbar.insertImage')} type="button">
            {isUploadingImage
              ? <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              : <EditorToolbarIcon name="image" />}
          </button>
          <input
            accept={NOTE_IMAGE_FILE_ACCEPT}
            className="sr-only"
            onChange={(event) => void selectImage(event.target.files?.[0])}
            ref={fileInputRef}
            type="file"
          />
        </div>
      )}
      {contentError && <p className="m-3 text-sm font-semibold text-red-600" role="alert">{contentError}</p>}
      <div className="relative min-w-0" ref={editorContainerRef}>
        {canComment && selectionAction && onCommentSelection && (
          <button
            aria-label={t('notes.comments.quoteAction')}
            className="absolute z-20 grid size-9 place-items-center rounded-full border border-palette-200/90 bg-white text-palette-800 shadow-lg transition hover:scale-105 hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:border-white/20 dark:bg-[#0d182b] dark:text-palette-100 dark:hover:bg-[#15243d]"
            onClick={() => {
              onCommentSelection(selectionAction.quote)
              setSelectionAction(null)
            }}
            onMouseDown={(event) => event.preventDefault()}
            style={{ top: selectionAction.top, left: selectionAction.left }}
            title={t('notes.comments.quoteAction')}
            type="button"
          >
            <NoteActionIcon className="size-4" name="comment" />
          </button>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
