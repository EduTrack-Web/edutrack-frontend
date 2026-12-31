import { Extension, type Editor, type Extensions } from '@tiptap/react'
import { Image } from '@tiptap/extension-image'
import { ListItem, OrderedList, TaskItem, TaskList } from '@tiptap/extension-list'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { Fragment, Slice, type Node as ProseMirrorNode } from '@tiptap/pm/model'
import { NodeSelection, Plugin, TextSelection } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'

import { allowsFormulaBlock, latexTextToSlice, normalizePastedHtml, toHexColor } from '@/modules/notes/components/noteClipboard'
import { createNoteRichExtensions, type NoteRichExtensionOptions } from '@/modules/notes/components/noteRichExtensions'

// Schema phải khớp note-content.validation.ts ở máy chủ, nếu lệch thì lưu bị 422.
const NoteTextStyle = TextStyle.extend({
  parseHTML() {
    return [{
      tag: 'span',
      consuming: false,
      getAttrs: (element) => (toHexColor((element as HTMLElement).style.color) ? {} : false),
    }]
  },
})

const NoteColor = Color.extend({
  addGlobalAttributes() {
    return [{
      types: ['textStyle'],
      attributes: {
        color: {
          default: null,
          parseHTML: (element) => toHexColor(element.style.color),
          renderHTML: (attributes) => (attributes.color ? { style: `color: ${attributes.color}; --note-color: ${attributes.color}` } : {}),
        },
      },
    }]
  },
})

const NoteOrderedList = OrderedList.extend({
  addAttributes() {
    return {
      start: {
        default: 1,
        parseHTML: (element) => {
          const start = Number.parseInt(element.getAttribute('start') ?? '1', 10)
          return start >= 0 ? start : 1
        },
      },
      type: { default: null, parseHTML: () => null },
    }
  },
})

const NoteListItem = ListItem.extend({ content: 'paragraph (paragraph | bulletList | orderedList)*' })
const NoteTaskItem = TaskItem.extend({ content: 'paragraph (paragraph | taskList)*' })

const NoteImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      publicId: { default: null, rendered: false },
    }
  },
})

const IMAGE_MIN_WIDTH = 48

const NoteRichImage = NoteImage.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: null,
        parseHTML: (element) => (['left', 'center', 'right'].includes(element.dataset.align ?? '') ? element.dataset.align : null),
        renderHTML: ({ align }) => (align ? { 'data-align': align } : {}),
      },
    }
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      let current = node
      const dom = document.createElement('div')
      const frame = document.createElement('div')
      const image = document.createElement('img')
      const handle = document.createElement('span')
      dom.className = 'note-image'
      frame.className = 'note-image-frame'
      handle.className = 'note-image-handle'
      image.draggable = false
      frame.append(image, handle)
      dom.append(frame)

      const show = (width: unknown, height: unknown) => {
        for (const [name, value] of [['width', width], ['height', height]] as const) {
          if (value) image.setAttribute(name, String(value))
          else image.removeAttribute(name)
        }
      }
      const render = () => {
        if (image.getAttribute('src') !== current.attrs.src) image.src = String(current.attrs.src)
        image.alt = String(current.attrs.alt ?? '')
        image.title = String(current.attrs.title ?? '')
        dom.dataset.align = String(current.attrs.align ?? 'center')
        show(current.attrs.width, current.attrs.height)
      }
      render()

      handle.addEventListener('pointerdown', (event) => {
        if (!editor.isEditable) return
        event.preventDefault()
        event.stopPropagation()
        const { width, height } = image.getBoundingClientRect()
        if (!width || !height) return
        const startX = event.clientX
        const direction = dom.dataset.align === 'center' ? 2 : dom.dataset.align === 'right' ? -1 : 1
        let next = { width: Math.round(width), height: Math.round(height) }
        const move = (moveEvent: PointerEvent) => {
          const wanted = width + (moveEvent.clientX - startX) * direction
          const size = Math.round(Math.min(dom.clientWidth, Math.max(IMAGE_MIN_WIDTH, wanted)))
          next = { width: size, height: Math.max(1, Math.round(size * height / width)) }
          show(next.width, next.height)
        }
        const finish = (endEvent: PointerEvent) => {
          handle.removeEventListener('pointermove', move)
          handle.removeEventListener('pointerup', finish)
          handle.removeEventListener('pointercancel', finish)
          const position = getPos()
          if (endEvent.type === 'pointercancel' || position === undefined) render()
          else editor.chain().setNodeSelection(position).updateAttributes('image', next).run()
        }
        handle.setPointerCapture(event.pointerId)
        handle.addEventListener('pointermove', move)
        handle.addEventListener('pointerup', finish)
        handle.addEventListener('pointercancel', finish)
      })

      return {
        dom,
        update: (updated) => {
          if (updated.type !== current.type) return false
          current = updated
          render()
          return true
        },
        stopEvent: (event) => event.target === handle,
        ignoreMutation: () => true,
      }
    }
  },
})

export const FORMULA_INSERTED = 'noteFormulaInserted'

interface NoteClipboardOptions {
  isRich: boolean
  onImageSkipped: () => void
  onFileSkipped: () => void
  onFiles: (editor: Editor, files: File[], position?: number) => void
}

const isImageOnlyHtml = (html: string): boolean =>
  !new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim()

const NoteClipboard = Extension.create<NoteClipboardOptions, {
  images: Map<string, ProseMirrorNode['attrs']>
  fileIds: Set<string>
}>({
  name: 'noteClipboard',

  addOptions() {
    return { isRich: false, onImageSkipped: () => undefined, onFileSkipped: () => undefined, onFiles: () => undefined }
  },

  addStorage() {
    return { images: new Map(), fileIds: new Set() }
  },

  addProseMirrorPlugins() {
    const { images, fileIds } = this.storage
    const { editor, options } = this
    const remember = (doc: ProseMirrorNode) => doc.descendants((node) => {
      if (node.type.name === 'image' && node.attrs.publicId) images.set(String(node.attrs.src), node.attrs)
      if (node.type.name === 'noteFile') fileIds.add(String(node.attrs.fileId))
      return !node.isTextblock
    })
    const cleanPasted = (content: Fragment, skipped: Set<string>): Fragment => {
      const nodes: ProseMirrorNode[] = []
      content.forEach((node) => {
        const name = node.type.name
        if (name === 'image' && !node.attrs.publicId) {
          const known = images.get(String(node.attrs.src))
          if (known) nodes.push(node.type.create(known))
          else skipped.add(name)
          return
        }
        if (name === 'noteFile' && !fileIds.has(String(node.attrs.fileId))) {
          skipped.add(name)
          return
        }
        if (node.isLeaf || node.isTextblock) {
          nodes.push(node)
          return
        }
        const cleaned = cleanPasted(node.content, skipped)
        const next = cleaned.childCount > 0 || node.childCount === 0
          ? node.copy(cleaned)
          : node.type.createAndFill(node.attrs, null, node.marks)
        if (next) nodes.push(next)
      })
      return Fragment.fromArray(nodes)
    }

    return [new Plugin({
      state: {
        init: (_config, state) => remember(state.doc),
        apply: (transaction) => { if (transaction.docChanged) remember(transaction.doc) },
      },
      // Công thức vừa chèn không được giữ trạng thái đang chọn, nếu không gõ tiếp sẽ xóa mất nó
      appendTransaction: (transactions, _oldState, state) => {
        const isInserting = transactions.some((transaction) => {
          const root = (transaction.getMeta('appendedTransaction') as typeof transaction | undefined) ?? transaction
          return root.getMeta('uiEvent') === 'paste' || root.getMeta(FORMULA_INSERTED) === true
        })
        const { selection, tr } = state
        if (!isInserting || !(selection instanceof NodeSelection) || selection.node.type.name !== 'mathBlock') return null
        const next = tr.doc.resolve(selection.to)
        return next.nodeAfter?.isTextblock ? tr.setSelection(TextSelection.create(tr.doc, selection.to + 1)) : null
      },
      props: {
        transformPastedHTML: (html, view) => normalizePastedHtml(html, options.isRich, allowsFormulaBlock(view.state.selection.$from)),
        // Dán bằng Ctrl+Shift+V vẫn giữ nguyên chữ LaTeX; kiểu trả về của ProseMirror không ghi nhận null
        clipboardTextParser: (text, $context, plain) => (options.isRich && !plain ? latexTextToSlice(text, $context) : null) as Slice,
        handlePaste: (view, event) => {
          const files = [...event.clipboardData?.files ?? []]
          if (!view.editable || files.length === 0 || !isImageOnlyHtml(event.clipboardData?.getData('text/html') ?? '')) return false
          options.onFiles(editor, files)
          return true
        },
        handleDrop: (view, event, _slice, moved) => {
          const files = [...event.dataTransfer?.files ?? []]
          if (moved || !view.editable || files.length === 0) return false
          event.preventDefault()
          options.onFiles(editor, files, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos)
          return true
        },
        transformPasted: (slice) => {
          const skipped = new Set<string>()
          const content = cleanPasted(slice.content, skipped)
          if (skipped.has('image')) options.onImageSkipped()
          if (skipped.has('noteFile')) options.onFileSkipped()
          return new Slice(content, content.childCount ? slice.openStart : 0, content.childCount ? slice.openEnd : 0)
        },
      },
    })]
  },
})

export interface NoteExtensionOptions extends NoteRichExtensionOptions, Omit<NoteClipboardOptions, 'isRich'> {
  isRich: boolean
}

export const createNoteExtensions = ({ isRich, onImageSkipped, onFileSkipped, onFiles, ...rich }: NoteExtensionOptions): Extensions => [
  StarterKit.configure({
    blockquote: false,
    code: false,
    codeBlock: false,
    heading: { levels: [1, 2, 3] },
    ...(isRich ? {} : { horizontalRule: false, strike: false }),
    link: false,
    listItem: false,
    orderedList: false,
  }),
  NoteTextStyle,
  NoteColor,
  NoteOrderedList,
  NoteListItem,
  TaskList,
  NoteTaskItem.configure({ nested: true }),
  (isRich ? NoteRichImage : NoteImage).configure({ allowBase64: false, inline: false }),
  NoteClipboard.configure({ isRich, onImageSkipped, onFileSkipped, onFiles }),
  ...(isRich ? createNoteRichExtensions(rich) : []),
]
