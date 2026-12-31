import { describe, expect, it } from 'vitest'

import { describeEventMessage, eventMessageState, nextFullHour, readEventMessage } from './eventFromMessage'

describe('eventFromMessage', () => {
  it('fills the title and keeps the whole message in the description only when it does not fit', () => {
    expect(describeEventMessage('  Họp nhóm 9h mai  ')).toMatchObject({ title: 'Họp nhóm 9h mai', description: '', aiPrompt: 'Họp nhóm 9h mai', canUseAi: true })
    const long = `Họp nhóm\n${'x'.repeat(600)}`
    const result = describeEventMessage(long)
    expect(result.title).toBe(`Họp nhóm ${'x'.repeat(111)}`)
    expect(result.description).toBe(long)
    expect(result.aiPrompt).toHaveLength(500)
    expect(result.isAiPromptCut).toBe(true)
    expect(describeEventMessage('y'.repeat(5_000)).description).toHaveLength(2_000)
    expect(describeEventMessage('ok').canUseAi).toBe(false)
  })

  it('never cuts an emoji in half', () => {
    expect(describeEventMessage(`${'a'.repeat(119)}😀`).title).toBe('a'.repeat(119))
  })

  it('reads only a usable message from the navigation state', () => {
    expect(readEventMessage(eventMessageState(' Họp '))).toBe('Họp')
    for (const state of [null, undefined, 'x', {}, { eventMessage: 3 }, { eventMessage: '  ' }]) expect(readEventMessage(state)).toBeNull()
  })

  it('moves to the next day after 23:00', () => {
    expect(nextFullHour(new Date(2026, 11, 31, 23, 40))).toEqual(new Date(2027, 0, 1, 0, 0))
  })
})
