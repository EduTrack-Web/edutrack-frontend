import { describe, expect, it } from 'vitest'

import type { NoteSummary } from '@/modules/notes/models/notes.types'
import {
  distributeNotesIntoColumns,
  formatNoteCardTimestamp,
  getNotesColumnCountForWidth,
  sortNotesNewestFirst,
} from '@/modules/notes/models/noteLayout'

const createNote = (id: string, updatedAt: string): NoteSummary => ({
  id,
  title: id,
  preview: '',
  contentPreview: { type: 'doc', content: [] },
  background: 'default',
  version: 1,
  createdAt: updatedAt,
  updatedAt,
  access: { role: 'owner', canEdit: true, canComment: true, canManageAccess: true, isSharedWithMe: false },
})

describe('note masonry layout', () => {
  it('sorts notes from newest to oldest by update time', () => {
    const notes = [
      createNote('older', '2026-11-01T08:00:00.000Z'),
      createNote('newest', '2026-11-03T08:00:00.000Z'),
      createNote('middle', '2026-11-02T08:00:00.000Z'),
    ]

    expect(sortNotesNewestFirst(notes).map((note) => note.id)).toEqual(['newest', 'middle', 'older'])
  })

  it('places chronological items from left to right before continuing downward', () => {
    const notes = ['first', 'second', 'third', 'fourth', 'fifth'].map((id, index) =>
      createNote(id, `2026-11-0${5 - index}T08:00:00.000Z`),
    )

    const columns = distributeNotesIntoColumns(notes, 3)

    expect(columns.map((column) => column.map((note) => note.id))).toEqual([
      ['first', 'fourth'],
      ['second', 'fifth'],
      ['third'],
    ])
  })

  it('balances uneven note heights by placing the next note into the shortest column', () => {
    const notes = ['short-1', 'tall-1', 'short-2', 'short-3', 'short-4', 'tall-2'].map((id, index) =>
      createNote(id, `2026-11-0${9 - index}T08:00:00.000Z`),
    )
    const measuredHeights = {
      'short-1': 110,
      'tall-1': 260,
      'short-2': 110,
      'short-3': 110,
      'short-4': 110,
      'tall-2': 240,
    }

    const columns = distributeNotesIntoColumns(notes, 4, measuredHeights)

    expect(columns.map((column) => column.map((note) => note.id))).toEqual([
      ['short-1', 'short-4'],
      ['tall-1'],
      ['short-2', 'tall-2'],
      ['short-3'],
    ])
  })

  it('chooses masonry column counts based on available container width', () => {
    expect(getNotesColumnCountForWidth(360)).toBe(2)
    expect(getNotesColumnCountForWidth(640)).toBe(3)
    expect(getNotesColumnCountForWidth(920)).toBe(4)
  })

  it('formats note card timestamps concisely for today, same year, and past years', () => {
    const now = new Date(2026, 10, 29, 16, 30)
    const today = formatNoteCardTimestamp(new Date(2026, 10, 29, 13, 54).toISOString(), now)
    expect(today.compact).toBe('13:54')
    expect(today.full).toBe('Hôm nay, 13:54')

    const sameYear = formatNoteCardTimestamp(new Date(2026, 10, 7, 16, 48).toISOString(), now)
    expect(sameYear.compact).toBe('07/11')
    expect(sameYear.full).toBe('07/11 · 16:48')

    const olderYear = formatNoteCardTimestamp(new Date(2025, 4, 2, 9, 5).toISOString(), now)
    expect(olderYear.compact).toBe('02/05/2025')
    expect(olderYear.full).toBe('02/05/2025')
  })
})
