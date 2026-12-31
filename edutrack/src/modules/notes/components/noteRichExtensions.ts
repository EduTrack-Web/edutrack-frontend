import { Blockquote } from '@tiptap/extension-blockquote'
import { CodeBlock } from '@tiptap/extension-code-block'
import { Highlight } from '@tiptap/extension-highlight'
import { Link } from '@tiptap/extension-link'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import { Plugin } from '@tiptap/pm/state'
import { TableMap } from '@tiptap/pm/tables'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'
import { Extension, mergeAttributes, Node, ReactNodeViewRenderer, type Editor, type Extensions } from '@tiptap/react'

import { NoteFileView } from '@/modules/notes/components/NoteFileView'
import { NoteFormulaView } from '@/modules/notes/components/NoteFormulaView'
import { toHexColor } from '@/modules/notes/components/noteClipboard'
import {
  isSafeLink,
  NOTE_INDENT_MAX,
  NOTE_TABLE_MAX_COLUMNS,
  NOTE_TABLE_MAX_ROWS,
} from '@/modules/notes/models/noteContentFormat'
import { needsLightText } from '@/modules/notes/models/tagColor'

export type NoteTextAlign = 'left' | 'center' | 'right' | 'justify'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    noteTextLayout: {
      setNoteAlign: (align: NoteTextAlign) => ReturnType
      changeNoteIndent: (delta: 1 | -1) => ReturnType
    }
  }
}

const TEXT_BLOCKS = ['paragraph', 'heading']
const QUOTE_CONTENT = '(paragraph | heading | bulletList | orderedList | taskList)+'
const CELL_CONTENT = '(paragraph | heading | bulletList | orderedList | taskList | blockquote | codeBlock | image | mathBlock)+'
const DEFAULT_HIGHLIGHT = '#fff3a3'

const clampIndent = (value: unknown): number => Math.min(NOTE_INDENT_MAX, Math.max(0, Math.trunc(Number(value)) || 0))

const NoteTextLayout = Extension.create({
  name: 'noteTextLayout',

  addGlobalAttributes() {
    return [{
      types: TEXT_BLOCKS,
      attributes: {
        textAlign: {
          default: null,
          parseHTML: (element) => (['center', 'right', 'justify'].includes(element.style.textAlign) ? element.style.textAlign : null),
          renderHTML: ({ textAlign }) => (textAlign ? { style: `text-align: ${textAlign}` } : {}),
        },
        indent: {
          default: 0,
          parseHTML: (element) => clampIndent(element.dataset.indent),
          renderHTML: ({ indent }) => (indent ? { 'data-indent': indent } : {}),
        },
      },
    }]
  },

  addCommands() {
    const update = (change: (node: ProseMirrorNode) => Record<string, unknown>) => ({ state, tr, dispatch }: {
      state: { selection: { ranges: readonly { $from: { pos: number }; $to: { pos: number } }[] }; doc: ProseMirrorNode }
      tr: { setNodeMarkup: (pos: number, type: undefined, attrs: Record<string, unknown>) => unknown }
      dispatch: unknown
    }) => {
      let changed = false
      for (const { $from, $to } of state.selection.ranges) {
        state.doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
          if (!TEXT_BLOCKS.includes(node.type.name)) return
          changed = true
          if (dispatch) tr.setNodeMarkup(pos, undefined, { ...node.attrs, ...change(node) })
        })
      }
      return changed
    }
    return {
      setNoteAlign: (align) => update(() => ({ textAlign: align === 'left' ? null : align })),
      changeNoteIndent: (delta) => update((node) => ({ indent: clampIndent(Number(node.attrs.indent) + delta) })),
    }
  },
})

const NoteLink = Link.extend({
  addAttributes() {
    return { href: { default: null, parseHTML: (element: HTMLElement) => element.getAttribute('href') } }
  },
}).configure({
  openOnClick: false,
  defaultProtocol: 'https',
  isAllowedUri: (url) => isSafeLink(url),
  HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer nofollow' },
})

const NoteHighlight = Highlight.extend({
  addAttributes() {
    return {
      color: {
        default: DEFAULT_HIGHLIGHT,
        parseHTML: (element: HTMLElement) => toHexColor(element.style.backgroundColor) ?? DEFAULT_HIGHLIGHT,
        renderHTML: ({ color }: { color?: string }) => ({ style: `background-color: ${color}` }),
      },
    }
  },
}).configure({ multicolor: true })

const spanOf = (element: HTMLElement, name: 'colspan' | 'rowspan', max: number): number =>
  Math.min(max, Math.max(1, Number.parseInt(element.getAttribute(name) ?? '1', 10) || 1))

const cellAttributes = () => ({
  colspan: { default: 1, parseHTML: (element: HTMLElement) => spanOf(element, 'colspan', NOTE_TABLE_MAX_COLUMNS) },
  rowspan: { default: 1, parseHTML: (element: HTMLElement) => spanOf(element, 'rowspan', NOTE_TABLE_MAX_ROWS) },
  colwidth: {
    default: null,
    parseHTML: (element: HTMLElement) => {
      const widths = (element.getAttribute('colwidth') ?? '').split(',').map((width) => Number.parseInt(width, 10))
      const isValid = widths.length === spanOf(element, 'colspan', NOTE_TABLE_MAX_COLUMNS) && widths.every((width) => width > 0 && width <= 5_000)
      return isValid ? widths : null
    },
  },
  background: {
    default: null,
    parseHTML: (element: HTMLElement) => toHexColor(element.style.backgroundColor),
    renderHTML: ({ background }: { background?: string | null }) => (background
      ? { style: `background-color: ${background}`, 'data-cell-tone': needsLightText(background) ? 'dark' : 'light' }
      : {}),
  },
})

const isTableTooLarge = (node: ProseMirrorNode): boolean => {
  if (node.type.name !== 'table') return false
  const map = TableMap.get(node)
  return map.width > NOTE_TABLE_MAX_COLUMNS || map.height > NOTE_TABLE_MAX_ROWS
}

const createNoteTable = (onTooLarge: () => void) => Table.extend({
  addProseMirrorPlugins() {
    return [
      ...this.parent?.() ?? [],
      new Plugin({
        filterTransaction: (transaction) => {
          if (!transaction.docChanged) return true
          let isTooLarge = false
          transaction.doc.forEach((node) => { isTooLarge ||= isTableTooLarge(node) })
          if (isTooLarge) onTooLarge()
          return !isTooLarge
        },
      }),
    ]
  },
}).configure({ resizable: true, cellMinWidth: 72, lastColumnResizable: false, renderWrapper: true })

const formulaAttributes = () => ({
  latex: {
    default: '',
    parseHTML: (element: HTMLElement) => element.dataset.latex ?? '',
    renderHTML: ({ latex }: { latex?: string }) => ({ 'data-latex': latex }),
  },
})

export interface NoteFormulaOptions {
  onEdit: (editor: Editor, position: number) => void
}

const createFormulaNode = (name: 'mathInline' | 'mathBlock', onEdit: NoteFormulaOptions['onEdit']) => Node.create<NoteFormulaOptions>({
  name,
  group: name === 'mathInline' ? 'inline' : 'block',
  inline: name === 'mathInline',
  atom: true,
  draggable: name === 'mathBlock',
  addOptions: () => ({ onEdit }),
  addAttributes: formulaAttributes,
  parseHTML: () => [{ tag: `[data-note-formula="${name}"]`, getAttrs: (element) => (element.dataset.latex?.trim() ? {} : false) }],
  renderHTML: ({ HTMLAttributes, node }) => [
    name === 'mathInline' ? 'span' : 'div',
    mergeAttributes(HTMLAttributes, { 'data-note-formula': name }),
    String(node.attrs.latex),
  ],
  renderText: ({ node }) => String(node.attrs.latex),
  addNodeView: () => ReactNodeViewRenderer(NoteFormulaView, { as: name === 'mathInline' ? 'span' : 'div' }),
})

const dataAttribute = (name: string, isNumber = false) => ({
  default: isNumber ? 0 : '',
  parseHTML: (element: HTMLElement) => (isNumber ? Number(element.dataset[name]) : element.dataset[name] ?? ''),
  renderHTML: (attributes: Record<string, unknown>) => ({ [`data-${name}`]: attributes[name === 'fileid' ? 'fileId' : name === 'mimetype' ? 'mimeType' : name] }),
})

export interface NoteFileOptions {
  noteId: string
}

const NoteFile = Node.create<NoteFileOptions>({
  name: 'noteFile',
  group: 'block',
  atom: true,
  draggable: true,
  addOptions: () => ({ noteId: '' }),
  addAttributes: () => ({
    fileId: dataAttribute('fileid'),
    name: dataAttribute('name'),
    size: dataAttribute('size', true),
    mimeType: dataAttribute('mimetype'),
  }),
  parseHTML: () => [{ tag: 'div[data-note-file]' }],
  renderHTML: ({ HTMLAttributes, node }) => ['div', mergeAttributes(HTMLAttributes, { 'data-note-file': '' }), String(node.attrs.name)],
  renderText: ({ node }) => String(node.attrs.name),
  addNodeView: () => ReactNodeViewRenderer(NoteFileView),
})

export interface NoteRichExtensionOptions {
  noteId: string
  onEditFormula: NoteFormulaOptions['onEdit']
  onTableTooLarge: () => void
}

export const createNoteRichExtensions = ({ noteId, onEditFormula, onTableTooLarge }: NoteRichExtensionOptions): Extensions => [
  NoteTextLayout,
  NoteLink,
  NoteHighlight,
  Blockquote.extend({ content: QUOTE_CONTENT }),
  CodeBlock.extend({ addAttributes: () => ({}) }),
  createNoteTable(onTableTooLarge),
  TableRow,
  TableCell.extend({ content: CELL_CONTENT, addAttributes: cellAttributes }),
  TableHeader.extend({ content: CELL_CONTENT, addAttributes: cellAttributes }),
  createFormulaNode('mathInline', onEditFormula),
  createFormulaNode('mathBlock', onEditFormula),
  NoteFile.configure({ noteId }),
]
