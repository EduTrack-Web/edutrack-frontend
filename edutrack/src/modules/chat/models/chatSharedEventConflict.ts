import type { CalendarEvent, SharedEventPreview } from '@/modules/calendar/models/calendar.types'
import { resolveEventBaseId } from '@/modules/calendar/models/calendarHelpers'
import { expandAllRecurringEvents } from '@/modules/calendar/utils/recurrenceExpander'

export type SharedEventConflictStatus = 'free' | 'conflict' | 'past' | 'unavailable'

export interface SharedEventConflictHint {
  shareToken: string
  eventTitle: string
  startDate: string
  endDate: string
  isAllDay: boolean
  viewerStatus?: SharedEventPreview['viewerStatus']
  status: SharedEventConflictStatus
  conflictCount: number
  conflictTitles: string[]
}

const SHARED_EVENT_PATH_REGEX = /^\/calendar\/shared\/([^/?#]+)/

export const extractShareTokenFromEventPath = (eventPath: string | null | undefined): string | null => {
  if (!eventPath) return null
  const match = SHARED_EVENT_PATH_REGEX.exec(eventPath.trim())
  return match?.[1] ? decodeURIComponent(match[1]) : null
}

/**
 * Two intervals [startA, endA] and [startB, endB] overlap iff startA < endB && startB < endA.
 * Touching boundaries (e.g. 09:00-10:00 and 10:00-11:00) do not conflict.
 */
export const doTimeRangesOverlap = (
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean => {
  if (!Number.isFinite(startA) || !Number.isFinite(endA) || !Number.isFinite(startB) || !Number.isFinite(endB)) {
    return false
  }
  const safeEndA = endA > startA ? endA : startA
  const safeEndB = endB > startB ? endB : startB
  if (safeEndA === startA && safeEndB === startB) {
    return startA === startB
  }
  return startA < safeEndB && startB < safeEndA
}

export const evaluateSharedEventConflict = (
  shareToken: string,
  sharedEvent: SharedEventPreview,
  expandedOwnEvents: readonly CalendarEvent[],
  nowMs: number,
): SharedEventConflictHint => {
  const sharedStart = new Date(sharedEvent.startDate).getTime()
  const sharedEnd = new Date(sharedEvent.endDate).getTime()

  if (Number.isNaN(sharedStart) || Number.isNaN(sharedEnd)) {
    return {
      shareToken,
      eventTitle: sharedEvent.title,
      startDate: sharedEvent.startDate,
      endDate: sharedEvent.endDate,
      isAllDay: sharedEvent.isAllDay,
      viewerStatus: sharedEvent.viewerStatus,
      status: 'unavailable',
      conflictCount: 0,
      conflictTitles: [],
    }
  }

  if (sharedEnd < nowMs) {
    return {
      shareToken,
      eventTitle: sharedEvent.title,
      startDate: sharedEvent.startDate,
      endDate: sharedEvent.endDate,
      isAllDay: sharedEvent.isAllDay,
      viewerStatus: sharedEvent.viewerStatus,
      status: 'past',
      conflictCount: 0,
      conflictTitles: [],
    }
  }

  const conflictingTitles: string[] = []
  const seenKeys = new Set<string>()

  for (const ownEvent of expandedOwnEvents) {
    if (ownEvent.entryType === 'task') continue
    if (ownEvent.availability === 'free') continue

    const baseId = resolveEventBaseId(ownEvent)
    if (ownEvent.id === sharedEvent.id || baseId === sharedEvent.id) continue

    const ownStart = new Date(ownEvent.startDate).getTime()
    const ownEnd = new Date(ownEvent.endDate).getTime()
    if (!doTimeRangesOverlap(sharedStart, sharedEnd, ownStart, ownEnd)) continue

    const dedupeKey = `${baseId || ownEvent.id}::${ownEvent.startDate}`
    if (seenKeys.has(dedupeKey)) continue
    seenKeys.add(dedupeKey)

    const title = ownEvent.title.trim()
    if (title) conflictingTitles.push(title)
  }

  const conflictCount = seenKeys.size
  return {
    shareToken,
    eventTitle: sharedEvent.title,
    startDate: sharedEvent.startDate,
    endDate: sharedEvent.endDate,
    isAllDay: sharedEvent.isAllDay,
    viewerStatus: sharedEvent.viewerStatus,
    status: conflictCount > 0 ? 'conflict' : 'free',
    conflictCount,
    conflictTitles: [...new Set(conflictingTitles)],
  }
}

export const computeSharedEventConflictHints = (
  previewsByToken: ReadonlyMap<string, SharedEventPreview | 'unavailable'>,
  ownEvents: CalendarEvent[],
  nowMs: number,
): Record<string, SharedEventConflictHint> => {
  const activePreviews: Array<{ token: string; preview: SharedEventPreview; startMs: number; endMs: number }> = []
  let minStart = Number.POSITIVE_INFINITY
  let maxEnd = Number.NEGATIVE_INFINITY

  for (const [token, preview] of previewsByToken.entries()) {
    if (preview === 'unavailable') continue
    const startMs = new Date(preview.startDate).getTime()
    const endMs = new Date(preview.endDate).getTime()
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < nowMs) continue
    activePreviews.push({ token, preview, startMs, endMs })
    if (startMs < minStart) minStart = startMs
    if (endMs > maxEnd) maxEnd = endMs
  }

  const expandedOwnEvents =
    activePreviews.length > 0 && Number.isFinite(minStart) && Number.isFinite(maxEnd)
      ? expandAllRecurringEvents(ownEvents, new Date(minStart), new Date(maxEnd))
      : []

  const result: Record<string, SharedEventConflictHint> = {}
  for (const [token, preview] of previewsByToken.entries()) {
    if (preview === 'unavailable') {
      result[token] = {
        shareToken: token,
        eventTitle: '',
        startDate: '',
        endDate: '',
        isAllDay: false,
        status: 'unavailable',
        conflictCount: 0,
        conflictTitles: [],
      }
      continue
    }
    result[token] = evaluateSharedEventConflict(token, preview, expandedOwnEvents, nowMs)
  }

  return result
}
