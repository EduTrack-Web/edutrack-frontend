import { describe, expect, it } from 'vitest'

import {
  applyMentionSelection,
  applyMessageReactionsUpdate,
  buildTextNoteContentNode,
  extractSharedLinks,
  filterMentionMembers,
  findMentionTrigger,
  resolveMentionUserIds,
  splitMessageWithMentions,
  validateChatPollDraft,
} from '@/modules/chat/models/chatGroupInteraction'
import type { ChatGroupMemberItem, ChatMessage, ChatUserSummary } from '@/modules/chat/models/chat.types'

const currentUser: ChatUserSummary = {
  id: 'u1',
  fullName: 'Nguyễn Văn A',
  username: 'nguyen-van-a-1234',
}

const secondUser: ChatUserSummary = {
  id: 'u2',
  fullName: 'Trần Thị Bình',
  username: 'tran-thi-binh-5678',
}

const members: ChatGroupMemberItem[] = [
  { role: 'owner', joinedAt: '2026-11-12T00:00:00.000Z', user: currentUser },
  { role: 'member', joinedAt: '2026-11-12T00:00:00.000Z', user: secondUser },
]

describe('chatGroupInteraction', () => {
  it('detects @mention triggers at start or after whitespace and ignores email addresses', () => {
    expect(findMentionTrigger('@binh', 5)).toEqual({ start: 0, end: 5, query: 'binh' })
    expect(findMentionTrigger('Chào @tr', 8)).toEqual({ start: 5, end: 8, query: 'tr' })
    expect(findMentionTrigger('user@example.com', 16)).toBeNull()
  })

  it('filters group members excluding current user with accent-insensitive matching and applies selection', () => {
    const filtered = filterMentionMembers(members, 'u1', 'binh')
    expect(filtered.map((item) => item.user.id)).toEqual(['u2'])

    const applied = applyMentionSelection('Nhờ @bin', { start: 4, end: 8, query: 'bin' }, secondUser)
    expect(applied.nextDraft).toBe('Nhờ @Trần Thị Bình ')
    expect(applied.nextCursor).toBe('Nhờ @Trần Thị Bình '.length)
  })

  it('resolves selected and typed @username mentions while excluding removed or self users', () => {
    const ids = resolveMentionUserIds(
      'Nhờ @Trần Thị Bình và @nguyen-van-a-1234 xem giúp',
      [secondUser, { id: 'left-user', fullName: 'Đã Rời Nhóm', username: 'left' }],
      members,
      'u1',
    )
    expect(ids).toEqual(['u2'])
  })

  it('splits message text into plain and highlighted mention segments cleanly', () => {
    const segments = splitMessageWithMentions('Xin chào @Trần Thị Bình nhé!', [secondUser])
    expect(segments).toEqual([
      { text: 'Xin chào ' },
      { text: '@Trần Thị Bình', mention: secondUser },
      { text: ' nhé!' },
    ])
  })

  it('updates reactions only on the targeted message id', () => {
    const initial: ChatMessage[] = [
      {
        id: 'm1',
        groupId: 'g1',
        clientMessageId: 'cid-1',
        content: 'Hello',
        sender: currentUser,
        createdAt: '2026-12-01T10:00:00.000Z',
      },
    ]
    const updated = applyMessageReactionsUpdate(initial, {
      groupId: 'g1',
      messageId: 'm1',
      reactions: [{ emoji: '👍', count: 1, userIds: ['u2'] }],
    })
    expect(updated[0]?.reactions).toEqual([{ emoji: '👍', count: 1, userIds: ['u2'] }])
  })

  it('validates group poll drafts simultaneously and extracts shared event/note links', () => {
    const invalid = validateChatPollDraft('   ', ['Trưa nay', 'trưa nay'])
    expect(invalid.fieldErrors.question).toBeTruthy()
    expect(invalid.fieldErrors.options).toBeTruthy()

    const valid = validateChatPollDraft('Họp nhóm?', ['19:00', '20:00'])
    expect(valid.fieldErrors).toEqual({})
    expect(valid.options).toEqual(['19:00', '20:00'])

    const extracted = extractSharedLinks('Xem lịch /calendar/shared/abc_123 và note https://app.local/notes/674012345678901234567890')
    expect(extracted.eventPath).toBe('/calendar/shared/abc_123')
    expect(extracted.notePath).toBe('/notes/674012345678901234567890')

    const noteDoc = buildTextNoteContentNode('Dòng 1\n\nDòng 2', 'An')
    expect(noteDoc.type).toBe('doc')
    expect(noteDoc.content).toHaveLength(4)
  })
})
