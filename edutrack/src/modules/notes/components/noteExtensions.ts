import { Extension, type Extensions } from '@tiptap/react'
import { Image } from '@tiptap/extension-image'
import { ListItem, OrderedList, TaskItem, TaskList } from '@tiptap/extension-list'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { Fragment, Slice, type Node as ProseMirrorNode } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'

import { normalizePastedHtml, toHexColor } from '@/modules/notes/components/noteClipboard'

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
          renderHTML: (attributes) => (attributes.color ? { style: `color: ${attributes.color}` } : {}),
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

interface NoteClipboardOptions {
  onImageSkipped: () => void
}

// Ảnh dán mất publicId: khôi phục nếu là ảnh của ghi chú này, còn lại thì bỏ.
const NoteClipboard = Extension.create<NoteClipboardOptions, { images: Map<string, ProseMirrorNode['attrs']> }>({
  name: 'noteClipboard',

  addOptions() {
    return { onImageSkipped: () => undefined }
  },

  addStorage() {
    return { images: new Map() }
  },

  addProseMirrorPlugins() {
    const { images } = this.storage
    const remember = (doc: ProseMirrorNode) => doc.forEach((node) => {
      if (node.type.name === 'image' && node.attrs.publicId) images.set(String(node.attrs.src), node.attrs)
    })

    return [new Plugin({
      state: {
        init: (_config, state) => remember(state.doc),
        apply: (transaction) => { if (transaction.docChanged) remember(transaction.doc) },
      },
      props: {
        transformPastedHTML: normalizePastedHtml,
        transformPasted: (slice) => {
          let skipped = false
          const nodes: ProseMirrorNode[] = []
          slice.content.forEach((node) => {
            if (node.type.name !== 'image' || node.attrs.publicId) {
              nodes.push(node)
              return
            }
            const known = images.get(String(node.attrs.src))
            if (known) nodes.push(node.type.create(known))
            else skipped = true
          })
          if (skipped) this.options.onImageSkipped()
          return new Slice(Fragment.fromArray(nodes), nodes.length ? slice.openStart : 0, nodes.length ? slice.openEnd : 0)
        },
      },
    })]
  },
})

export const createNoteExtensions = (onImageSkipped: () => void): Extensions => [
  StarterKit.configure({
    blockquote: false,
    code: false,
    codeBlock: false,
    heading: { levels: [1, 2, 3] },
    horizontalRule: false,
    link: false,
    listItem: false,
    orderedList: false,
    strike: false,
  }),
  NoteTextStyle,
  NoteColor,
  NoteOrderedList,
  NoteListItem,
  TaskList,
  NoteTaskItem.configure({ nested: true }),
  NoteImage.configure({ allowBase64: false, inline: false }),
  NoteClipboard.configure({ onImageSkipped }),
]
