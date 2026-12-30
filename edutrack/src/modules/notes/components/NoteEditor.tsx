import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteBlockTools } from '@/modules/notes/components/NoteBlockTools'
import { NoteEditorToolbar } from '@/modules/notes/components/NoteEditorToolbar'
import { applySyncedContent, insertNoteFiles, saveNoteFormula } from '@/modules/notes/components/noteEditorCommands'
import {
  NoteCommentsExtension,
  quoteRange,
  readRangeText,
  readSelectedRange,
  setNoteCommentDraft,
  setNoteComments,
} from '@/modules/notes/components/noteCommentsExtension'
import { createNoteExtensions } from '@/modules/notes/components/noteExtensions'
import { NoteFormulaDialog, type NoteFormulaDraft } from '@/modules/notes/components/NoteFormulaDialog'
import {
  RemoteCursorsExtension,
  remoteCursorsPluginKey,
} from '@/modules/notes/components/remoteCursorsExtension'
import type { NoteTextRange } from '@/modules/notes/models/noteCommentAnchor'
import {
  compactNoteContent,
  NOTE_FORMULA_MAX_LENGTH,
  NOTE_TABLE_MAX_COLUMNS,
  NOTE_TABLE_MAX_ROWS,
} from '@/modules/notes/models/noteContentFormat'
import { unwrapLatex } from '@/modules/notes/models/noteLatex'
import type {
  NoteCommentAnchor,
  NoteCommentItem,
  NoteContentNode,
  NoteFileInfo,
  NoteImageUploadResult,
  NoteRemoteCursor,
} from '@/modules/notes/models/notes.types'
import { useToast } from '@/shared/viewmodels/useToast'

interface NoteEditorProps {
  noteId: string
  isRich?: boolean
  initialContent: NoteContentNode
  syncedContent?: NoteContentNode | null
  syncedVersion?: number
  remoteCursors?: NoteRemoteCursor[]
  isUploadingImage: boolean
  onChange: (content: NoteContentNode) => void
  onReady: (content: NoteContentNode) => void
  onUploadImage: (file: File) => Promise<NoteImageUploadResult | undefined>
  onUploadFile: (file: File) => Promise<NoteFileInfo | undefined>
  onCursorChange?: (selection: { from: number; to: number }) => void
  editable?: boolean
  canComment?: boolean
  comments?: NoteCommentItem[]
  hasCommentDraft?: boolean
  onCommentSelection?: (quote: string, anchor: NoteCommentAnchor) => void
  onEditorChange?: (editor: Editor | null) => void
}

const NO_COMMENTS: NoteCommentItem[] = []

interface SelectionCommentAction {
  range: NoteTextRange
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

const formulaFromSelection = (editor: Editor): NoteFormulaDraft => {
  const { from, to } = editor.state.selection
  const { latex, isBlock } = unwrapLatex(editor.state.doc.textBetween(from, to, '\n'))
  const isFormula = isBlock !== undefined || latex.includes('\\')
  return isFormula && latex.length <= NOTE_FORMULA_MAX_LENGTH ? { latex, isBlock: isBlock ?? false } : { latex: '', isBlock: false }
}

const readContent = (editor: Editor): NoteContentNode => compactNoteContent(editor.getJSON() as NoteContentNode)

export function NoteEditor({
  noteId,
  isRich = false,
  initialContent,
  syncedContent,
  syncedVersion = 0,
  remoteCursors = [],
  isUploadingImage,
  onChange,
  onReady,
  onUploadImage,
  onUploadFile,
  onCursorChange,
  editable = true,
  canComment = false,
  comments = NO_COMMENTS,
  hasCommentDraft = false,
  onEditorChange,
  onCommentSelection,
}: NoteEditorProps) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const editorContainerRef = useRef<HTMLDivElement>(null)
  const lastAppliedSyncRef = useRef(0)
  const onCursorChangeRef = useRef(onCursorChange)
  const isContentBrokenRef = useRef(false)
  const [isContentBroken, setIsContentBroken] = useState(false)
  const [formulaDraft, setFormulaDraft] = useState<NoteFormulaDraft | null>(null)
  const [selectionAction, setSelectionAction] = useState<SelectionCommentAction | null>(null)

  useEffect(() => {
    onCursorChangeRef.current = onCursorChange
  }, [onCursorChange])

  const syncSelectionAction = useCallback((target: Editor) => {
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
    const range = readSelectedRange(target)
    if (!range || !readRangeText(target, range)) {
      setSelectionAction(null)
      return
    }
    const position = resolveSelectionPosition(container)
    if (!position) {
      setSelectionAction(null)
      return
    }
    setSelectionAction({ range, ...position })
  }, [canComment])

  const insertFiles = (target: Editor, files: File[], position?: number) => insertNoteFiles(target, files, {
    uploadImage: onUploadImage,
    ...(isRich ? { uploadFile: onUploadFile } : {}),
  }, position)

  const editFormula = useCallback((target: Editor, position: number) => {
    const node = target.state.doc.nodeAt(position)
    if (node) setFormulaDraft({ latex: String(node.attrs.latex), isBlock: node.type.name === 'mathBlock', position })
  }, [])
  const closeFormula = useCallback(() => setFormulaDraft(null), [])

  const editor = useEditor({
    extensions: [
      ...createNoteExtensions({
        isRich,
        noteId,
        onImageSkipped: () => showToast(t('notes.toolbar.pastedImageSkipped'), 'warning'),
        onFileSkipped: () => showToast(t('notes.files.pasteSkipped'), 'warning'),
        onFiles: (target, files, position) => void insertFiles(target, files, position),
        onEditFormula: editFormula,
        onTableTooLarge: () => showToast(t('notes.tableTools.tooLarge', { rows: NOTE_TABLE_MAX_ROWS, columns: NOTE_TABLE_MAX_COLUMNS }), 'warning'),
      }),
      RemoteCursorsExtension,
      NoteCommentsExtension,
    ],
    content: initialContent,
    enableContentCheck: true,
    editable,
    editorProps: {
      scrollMargin: { top: 150, right: 5, bottom: 24, left: 5 },
      scrollThreshold: { top: 150, right: 0, bottom: 24, left: 0 },
      attributes: {
        class: 'note-editor-content',
        'aria-label': t('notes.editor.contentAria'),
      },
    },
    onCreate: ({ editor: currentEditor }) => {
      if (!isContentBrokenRef.current) onReady(readContent(currentEditor))
    },
    onContentError: () => {
      isContentBrokenRef.current = true
      setIsContentBroken(true)
    },
    onUpdate: ({ editor: currentEditor }) => {
      if (isContentBrokenRef.current) return
      onChange(readContent(currentEditor))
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
      syncSelectionAction(currentEditor)
    },
  })

  useEffect(() => {
    editor?.setEditable(editable && !isContentBroken, false)
  }, [editable, editor, isContentBroken])

  useEffect(() => {
    if (!canComment || !editor) return undefined
    const handleSelectionChange = () => { if (!editor.isDestroyed) syncSelectionAction(editor) }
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
  }, [canComment, editor, syncSelectionAction])

  useEffect(() => {
    onEditorChange?.(editor)
    return () => onEditorChange?.(null)
  }, [editor, onEditorChange])

  useEffect(() => { if (editor) setNoteComments(editor, comments) }, [comments, editor])

  useEffect(() => { if (editor && !hasCommentDraft) setNoteCommentDraft(editor, null) }, [editor, hasCommentDraft])

  useEffect(() => {
    if (!editor || !syncedContent || syncedVersion <= lastAppliedSyncRef.current) return
    lastAppliedSyncRef.current = syncedVersion
    if (applySyncedContent(editor, syncedContent)) return
    isContentBrokenRef.current = true
    queueMicrotask(() => setIsContentBroken(true))
  }, [editor, syncedContent, syncedVersion])

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    editor.view.dispatch(editor.state.tr.setMeta(remoteCursorsPluginKey, remoteCursors))
  }, [editor, remoteCursors])

  if (!editor) return <div className="h-72 animate-pulse rounded-2xl bg-palette-100 dark:bg-white/5" />

  return (
    <div className="note-editor min-w-0 rounded-2xl border border-palette-200/80 bg-white/20 dark:border-white/10 dark:bg-black/5">
      {editable && !isContentBroken && (
        <NoteEditorToolbar
          editor={editor}
          isRich={isRich}
          isUploading={isUploadingImage}
          onInsertFiles={(files) => void insertFiles(editor, files)}
          onInsertFormula={() => setFormulaDraft(formulaFromSelection(editor))}
        />
      )}
      {isContentBroken && <p className="m-3 text-sm font-semibold text-red-600 dark:text-red-300" role="alert">{t('notes.toolbar.incompatibleContent')}</p>}
      <div className="relative min-w-0" ref={editorContainerRef}>
        {canComment && selectionAction && onCommentSelection && (
          <button
            aria-label={t('notes.comments.quoteAction')}
            className="absolute z-20 grid size-9 place-items-center rounded-full border border-palette-200/90 bg-white text-palette-800 shadow-lg transition hover:scale-105 hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 dark:border-white/20 dark:bg-[#0d182b] dark:text-palette-100 dark:hover:bg-[#15243d]"
            onClick={() => {
              const selected = quoteRange(editor, selectionAction.range)
              if (!selected) return
              setNoteCommentDraft(editor, selectionAction.range)
              onCommentSelection(selected.quote, selected.anchor)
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
        {isRich && editable && <NoteBlockTools containerRef={editorContainerRef} editor={editor} />}
        <EditorContent editor={editor} />
      </div>
      {formulaDraft && (
        <NoteFormulaDialog
          draft={formulaDraft}
          onCancel={closeFormula}
          onSave={(latex, isBlock) => {
            setFormulaDraft(null)
            saveNoteFormula(editor, {
              latex,
              type: isBlock ? 'mathBlock' : 'mathInline',
              ...(formulaDraft.position === undefined ? {} : { original: { position: formulaDraft.position, latex: formulaDraft.latex } }),
            })
          }}
        />
      )}
    </div>
  )
}
