import { Extension } from '@tiptap/react'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

import type { NoteRemoteCursor } from '@/modules/notes/models/notes.types'

export const remoteCursorsPluginKey = new PluginKey<DecorationSet>('noteRemoteCursors')

const createCursorWidget = (cursor: NoteRemoteCursor): HTMLElement => {
  const wrapper = document.createElement('span')
  wrapper.className = 'note-remote-cursor'
  wrapper.style.borderLeftColor = cursor.color
  wrapper.setAttribute('aria-hidden', 'true')

  const label = document.createElement('span')
  label.className = 'note-remote-cursor-label'
  label.style.backgroundColor = cursor.color
  label.textContent = cursor.fullName

  wrapper.appendChild(label)
  return wrapper
}

const buildDecorations = (
  doc: Parameters<typeof DecorationSet.create>[0],
  cursors: readonly NoteRemoteCursor[],
): DecorationSet => {
  const docSize = doc.content.size
  const decorations: Decoration[] = []

  for (const cursor of cursors) {
    const start = Math.max(0, Math.min(Math.min(cursor.from, cursor.to), docSize))
    const end = Math.max(0, Math.min(Math.max(cursor.from, cursor.to), docSize))
    const head = Math.max(0, Math.min(cursor.to, docSize))

    if (start < end) {
      decorations.push(
        Decoration.inline(start, end, {
          class: 'note-remote-selection',
          style: `background-color: ${cursor.color}29;`,
        }),
      )
    }

    decorations.push(
      Decoration.widget(head, () => createCursorWidget(cursor), {
        side: 1,
        key: `remote-cursor-${cursor.userId}`,
      }),
    )
  }

  return DecorationSet.create(doc, decorations)
}

export const RemoteCursorsExtension = Extension.create({
  name: 'remoteCursors',

  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: remoteCursorsPluginKey,
        state: {
          init: (_config, state) => DecorationSet.create(state.doc, []),
          apply: (tr, currentSet) => {
            const nextCursors = tr.getMeta(remoteCursorsPluginKey) as NoteRemoteCursor[] | undefined
            if (nextCursors) {
              return buildDecorations(tr.doc, nextCursors)
            }
            if (tr.docChanged) {
              return currentSet.map(tr.mapping, tr.doc)
            }
            return currentSet
          },
        },
        props: {
          decorations: (state) => remoteCursorsPluginKey.getState(state),
        },
      }),
    ]
  },
})
