import type { NoteCommentAnchor } from '@/modules/notes/models/notes.types'

export interface NoteTextIndex {
  text: string
  positions: number[]
}

export interface NoteTextRange {
  from: number
  to: number
}

const CONTEXT_LENGTH = 40
const CONTEXT_MIN_LENGTH = 8
const MAX_MATCHES = 500

const withoutSpaces = (value: string): string => value.replace(/\s+/gu, '')
const withoutBrokenPairs = (value: string): string =>
  value.replace(/^[\uDC00-\uDFFF]/, '').replace(/[\uD800-\uDBFF]$/, '')

const sharedLength = (left: string, right: string, fromEnd: boolean): number => {
  const limit = Math.min(left.length, right.length)
  let length = 0
  while (length < limit && (fromEnd
    ? left[left.length - 1 - length] === right[right.length - 1 - length]
    : left[length] === right[length])) length += 1
  return length
}

const toRange = ({ positions }: NoteTextIndex, start: number, end: number): NoteTextRange | null => {
  const from = positions[start]
  const last = positions[end - 1]
  return from === undefined || last === undefined ? null : { from, to: last + 1 }
}

export const describeRange = (index: NoteTextIndex, { from, to }: NoteTextRange): NoteCommentAnchor | null => {
  const start = index.positions.findIndex((position) => position >= from)
  if (start < 0 || index.positions[start]! >= to) return null
  const next = index.positions.findIndex((position) => position >= to)
  const end = next < 0 ? index.positions.length : next
  return {
    before: withoutBrokenPairs(index.text.slice(Math.max(0, start - CONTEXT_LENGTH), start)),
    after: withoutBrokenPairs(index.text.slice(end, end + CONTEXT_LENGTH)),
    start,
  }
}

const locateByContext = (index: NoteTextIndex, quoteLength: number, { before, after, start }: NoteCommentAnchor): NoteTextRange | null => {
  if (before.length < CONTEXT_MIN_LENGTH || after.length < CONTEXT_MIN_LENGTH) return null
  let best: NoteTextRange | null = null
  let bestDistance = Infinity
  for (let at = index.text.indexOf(before), count = 0; at >= 0 && count < MAX_MATCHES; at = index.text.indexOf(before, at + 1), count += 1) {
    const from = at + before.length
    const to = index.text.indexOf(after, from)
    if (to <= from || to - from > quoteLength * 2 + CONTEXT_LENGTH || Math.abs(from - start) >= bestDistance) continue
    best = toRange(index, from, to)
    bestDistance = Math.abs(from - start)
  }
  return best
}

export const locateQuote = (index: NoteTextIndex, quote: string, anchor?: NoteCommentAnchor): NoteTextRange | null => {
  const needle = withoutSpaces(quote)
  if (!needle) return null
  let best = -1
  let bestScore = -1
  let bestDistance = Infinity
  for (let at = index.text.indexOf(needle), count = 0; at >= 0 && count < MAX_MATCHES; at = index.text.indexOf(needle, at + 1), count += 1) {
    if (!anchor) return toRange(index, at, at + needle.length)
    const score = sharedLength(index.text.slice(Math.max(0, at - CONTEXT_LENGTH), at), anchor.before, true)
      + sharedLength(index.text.slice(at + needle.length, at + needle.length + CONTEXT_LENGTH), anchor.after, false)
    const distance = Math.abs(at - anchor.start)
    if (score < bestScore || (score === bestScore && distance >= bestDistance)) continue
    best = at
    bestScore = score
    bestDistance = distance
  }
  if (best >= 0) return toRange(index, best, best + needle.length)
  return anchor ? locateByContext(index, needle.length, anchor) : null
}

export const toQuote = (value: string, maxLength: number): string =>
  withoutBrokenPairs(value.replace(/\s+/gu, ' ').trim().slice(0, maxLength)).trim()
