import { describe, expect, it } from 'vitest'

import {
  canAddFolderInside,
  canMoveFolderTo,
  childFolders,
  folderPath,
  folderRows,
  groupNotesByTags,
  limitTagGroups,
  notesInFolder,
  repairFolderParents,
  sortPinnedFirst,
  rangeBetween,
  sortFolderNotes,
} from '@/modules/notes/models/noteOrganizer'
import type { NoteFolder, NoteListItem, NoteTag } from '@/modules/notes/models/notes.types'

const tag = (id: string, name: string): NoteTag => ({ id, name, color: '#548383', createdAt: '2026-12-30T00:00:00.000Z' })
const note = (id: string, tags: NoteTag[] = [], extra: Partial<NoteListItem> = {}): NoteListItem => ({
  id,
  title: id,
  preview: '',
  contentPreview: { type: 'doc', content: [] },
  background: 'default',
  version: 1,
  createdAt: '2026-12-30T00:00:00.000Z',
  updatedAt: '2026-12-30T00:00:00.000Z',
  access: { role: 'owner', canEdit: true, canComment: true, canManageAccess: true, isSharedWithMe: false },
  tags,
  ...extra,
})
const folder = (id: string, parentId: string | null = null, name = id): NoteFolder => ({ id, name, parentId })
const ids = (items: ReadonlyArray<{ id: string }>) => items.map((item) => item.id)

describe('note pinning and tag groups', () => {
  it('moves pinned notes to the front and keeps the existing order otherwise', () => {
    const notes = [note('a'), note('b', [], { isPinned: true }), note('c'), note('d', [], { isPinned: true })]
    expect(ids(sortPinnedFirst(notes))).toEqual(['b', 'd', 'a', 'c'])
  })

  it('shows only a few notes per group until the group is opened fully or collapsed', () => {
    const hsk = tag('2', 'HSK1.0')
    const groups = groupNotesByTags([...Array.from({ length: 9 }, (_, index) => note(`h${index}`, [hsk])), note('none')], 'vi-VN')
    const summary = (collapsed: string[], shown: string[], columns: number) =>
      limitTagGroups(groups, collapsed, new Set(shown), columns).map((group) => [group.shownNotes.length, group.hiddenCount, group.isFullyShown])
    expect(summary([], [], 1)).toEqual([[6, 3, false], [1, 0, false]])
    expect(summary([], [], 4)).toEqual([[8, 1, false], [1, 0, false]])
    expect(summary([], ['2', ''], 1)).toEqual([[9, 0, true], [1, 0, false]])
    expect(summary(['2'], ['2'], 1)[0]).toEqual([0, 9, true])
  })

  it('puts a note with several tags into one combined group only', () => {
    const [hsk, tet] = [tag('2', 'HSK1.0'), tag('1', 'Tết')]
    const groups = groupNotesByTags([
      note('none'), note('both', [tet, hsk]), note('tet', [tet]), note('both-reordered', [hsk, tet]), note('hsk', [hsk]),
    ], 'vi-VN')
    expect(groups.map((group) => [group.tags.map((item) => item.name).join(' + '), ids(group.notes)])).toEqual([
      ['HSK1.0', ['hsk']],
      ['HSK1.0 + Tết', ['both', 'both-reordered']],
      ['Tết', ['tet']],
      ['', ['none']],
    ])
  })
})

describe('note folders', () => {
  const chain = [folder('1'), folder('2', '1'), folder('3', '2'), folder('4', '3'), folder('5', '4')]

  it('lists folders as a tree with natural number order', () => {
    const folders = [folder('b', null, 'Chương 10'), folder('a', null, 'Chương 2'), folder('c', 'a', 'Bài tập')]
    expect(folderRows(folders, 'vi-VN').map((row) => [row.folder.id, row.depth])).toEqual([['a', 1], ['c', 2], ['b', 1]])
    expect(ids(childFolders(folders, null, 'vi-VN'))).toEqual(['a', 'b'])
    expect(ids(folderPath(folders, 'c'))).toEqual(['a', 'c'])
    expect(folderPath(folders, 'missing')).toEqual([])
  })

  it('shows folders with a missing or circular parent at the top level', () => {
    const repaired = repairFolderParents([folder('orphan', 'gone'), folder('x', 'y'), folder('y', 'x'), folder('z', 'x')])
    expect(repaired.map((item) => item.parentId)).toEqual([null, null, null, 'x'])
    expect(folderRows(repaired, 'vi-VN')).toHaveLength(4)
  })

  it('limits nesting to five levels when creating or moving', () => {
    expect(canAddFolderInside(chain, '4')).toBe(true)
    expect(canAddFolderInside(chain, '5')).toBe(false)
    const folders = [...chain, folder('p'), folder('q', 'p')]
    expect(canMoveFolderTo(folders, 'p', '3')).toBe(true)
    expect(canMoveFolderTo(folders, 'p', '4')).toBe(false)
    expect(canMoveFolderTo(folders, '1', '1')).toBe(false)
    expect(canMoveFolderTo(folders, '1', '3')).toBe(false)
    expect(canMoveFolderTo(folders, '3', null)).toBe(true)
  })

  it('treats notes in a deleted folder as having no folder', () => {
    const notes = [note('in', [], { folderId: '1' }), note('lost', [], { folderId: 'gone' }), note('free')]
    expect(ids(notesInFolder(notes, chain, '1'))).toEqual(['in'])
    expect(ids(notesInFolder(notes, chain, null))).toEqual(['lost', 'free'])
  })
})

describe('sắp xếp và chọn dãy ghi chú trong danh mục', () => {
  const notes = [
    { id: '1', title: 'Bài 10' },
    { id: '2', title: 'Ghi chú không tiêu đề' },
    { id: '3', title: 'bài 2' },
    { id: '4', title: 'Ánh sáng' },
    { id: '5', title: 'Đạo hàm', isPinned: true },
  ]
  const ids = (sort: 'updated' | 'az' | 'za') => sortFolderNotes(notes, sort, 'vi').map((note) => note.id)

  it('giữ ghim ở đầu, xếp theo tiếng Việt và số, ghi chú không tên luôn ở cuối', () => {
    expect(ids('updated')).toEqual(['5', '1', '2', '3', '4'])
    expect(ids('az')).toEqual(['5', '4', '3', '1', '2'])
    expect(ids('za')).toEqual(['5', '1', '3', '4', '2'])
    expect(notes[0]?.id).toBe('1')
  })

  it('chọn dãy theo cả hai chiều và bỏ qua mốc đã biến mất', () => {
    const order = ['a', 'b', 'c', 'd']
    expect(rangeBetween(order, 'b', 'd')).toEqual(['b', 'c', 'd'])
    expect(rangeBetween(order, 'd', 'b')).toEqual(['b', 'c', 'd'])
    expect(rangeBetween(order, null, 'c')).toEqual(['c'])
    expect(rangeBetween(order, 'x', 'c')).toEqual(['c'])
    expect(rangeBetween(order, 'a', 'x')).toEqual([])
  })
})
