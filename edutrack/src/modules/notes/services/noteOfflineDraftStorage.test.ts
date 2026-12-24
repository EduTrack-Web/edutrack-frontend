import { beforeEach, describe, expect, it } from 'vitest'

import type { NoteDraft } from '@/modules/notes/models/noteAutosave'
import { noteOfflineDraftStorage } from '@/modules/notes/services/noteOfflineDraftStorage'

const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => { store.delete(key) },
    setItem: (key: string, value: string) => { store.set(key, value) },
  }
}

describe('noteOfflineDraftStorage', () => {
  beforeEach(() => {
    const storage = createMemoryStorage()
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: storage },
      configurable: true,
      writable: true,
    })
  })

  it('persists, restores, and clears a valid offline note draft', () => {
    const draft = {
      title: 'Ghi chú ngoại tuyến',
      background: 'blue' as const,
      content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Nội dung tạm' }] }] },
    }

    noteOfflineDraftStorage.write('note-1', draft)
    expect(noteOfflineDraftStorage.read('note-1')).toEqual(draft)

    noteOfflineDraftStorage.clear('note-1')
    expect(noteOfflineDraftStorage.read('note-1')).toBeNull()
  })

  it('discards corrupted or invalid draft payloads safely', () => {
    window.localStorage.setItem('edutrack:note-offline-draft:note-2', JSON.stringify({ title: 123 }))
    expect(noteOfflineDraftStorage.read('note-2')).toBeNull()
    expect(window.localStorage.getItem('edutrack:note-offline-draft:note-2')).toBeNull()
  })

  it('drops marks the editor no longer supports but keeps the text of an old draft', () => {
    const draft = (marks: Array<{ type: string; attrs?: Record<string, unknown> }>) => ({
      title: 'Nháp cũ',
      background: 'blue' as const,
      content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'notes.ts', marks }] }] },
    }) as NoteDraft
    const color = { type: 'textStyle', attrs: { color: '#ff0000' } }
    noteOfflineDraftStorage.write('note-old', draft([{ type: 'code' }, { type: 'bold' }, color]))
    expect(noteOfflineDraftStorage.read('note-old')).toEqual(draft([{ type: 'bold' }, color]))
    noteOfflineDraftStorage.write('note-old', draft([{ type: 'textStyle', attrs: { color: 'rgb(1, 2, 3)' } }]))
    expect(noteOfflineDraftStorage.read('note-old')).toEqual(draft([]))
  })
})
