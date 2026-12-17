import { useEffect, useMemo, useRef, useState } from 'react'

import type { CalendarEvent, SharedEventPreview } from '@/modules/calendar/models/calendar.types'
import { calendarApi } from '@/modules/calendar/services/calendarApi'
import { extractSharedLinks } from '@/modules/chat/models/chatGroupInteraction'
import {
  computeSharedEventConflictHints,
  extractShareTokenFromEventPath,
  type SharedEventConflictHint,
} from '@/modules/chat/models/chatSharedEventConflict'

const sharedPreviewCache = new Map<string, SharedEventPreview | 'unavailable'>()

/**
 * Batch-fetches shared event previews and the current user's calendar events for
 * the covered date window once per conversation update, returning per-token conflict hints.
 */
export function useSharedEventConflictHints(
  messages: ReadonlyArray<{ content: string }>,
): Readonly<Record<string, SharedEventConflictHint>> {
  const [hints, setHints] = useState<Record<string, SharedEventConflictHint>>({})
  const ownEventsRef = useRef<CalendarEvent[] | null>(null)

  const shareTokens = useMemo(() => {
    const tokens = new Set<string>()
    for (const message of messages) {
      const { eventPath } = extractSharedLinks(message.content)
      const token = extractShareTokenFromEventPath(eventPath)
      if (token) tokens.add(token)
    }
    return [...tokens]
  }, [messages])

  const tokenSignature = shareTokens.join('|')

  useEffect(() => {
    if (shareTokens.length === 0) return

    let cancelled = false

    const syncHints = async () => {
      const missingTokens = shareTokens.filter((token) => !sharedPreviewCache.has(token))

      if (missingTokens.length > 0) {
        const results = await Promise.allSettled(
          missingTokens.map(async (token) => {
            const response = await calendarApi.getSharedEvent(token)
            return { token, event: response.data?.event ?? null }
          }),
        )

        for (const [index, token] of missingTokens.entries()) {
          const result = results[index]
          if (result && result.status === 'fulfilled' && result.value.event) {
            sharedPreviewCache.set(token, result.value.event)
          } else {
            sharedPreviewCache.set(token, 'unavailable')
          }
        }
      }

      if (cancelled) return

      const nowMs = Date.now()
      const conversationMap = new Map<string, SharedEventPreview | 'unavailable'>()
      let hasActiveSharedEvent = false

      for (const token of shareTokens) {
        const cached = sharedPreviewCache.get(token) ?? 'unavailable'
        conversationMap.set(token, cached)
        if (cached === 'unavailable') continue
        const startMs = new Date(cached.startDate).getTime()
        const endMs = new Date(cached.endDate).getTime()
        if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < nowMs) continue
        hasActiveSharedEvent = true
      }

      if (hasActiveSharedEvent && ownEventsRef.current === null) {
        try {
          // Query without from/to so backend does not exclude events that started
          // earlier (e.g. 11:00-14:00 overlapping 13:00-14:00) or recurring base events.
          const eventsResponse = await calendarApi.getEvents({ entryType: 'event' })
          if (cancelled) return
          ownEventsRef.current = eventsResponse.data?.events ?? []
        } catch {
          if (cancelled) return
          return
        }
      }

      if (cancelled) return
      setHints(computeSharedEventConflictHints(conversationMap, ownEventsRef.current ?? [], nowMs))
    }

    void syncHints()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokenSignature])

  return hints
}
