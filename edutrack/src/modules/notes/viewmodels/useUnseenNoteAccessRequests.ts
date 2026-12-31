import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'

import { notesApi } from '@/modules/notes/services/notesApi'
import { NOTIFICATIONS_REFRESH_EVENT } from '@/modules/notifications/services/notificationEvents'

export function useUnseenNoteAccessRequests(): number {
  const { pathname } = useLocation()
  const [unseenCount, setUnseenCount] = useState(0)
  const isNotesList = pathname === '/notes'
  const openNoteId = pathname.match(/^\/notes\/([a-f\d]{24})$/i)?.[1]

  useEffect(() => {
    let active = true
    const sync = async () => {
      try {
        let result = await notesApi.getUnseenAccessRequestCount()
        if (active && result.data.unseenCount > 0 && (isNotesList || openNoteId)) {
          result = await notesApi.markAccessRequestsSeen(openNoteId)
        }
        if (active) setUnseenCount(result.data.unseenCount)
      } catch {
        return
      }
    }
    const handleRefresh = () => void sync()
    handleRefresh()
    window.addEventListener(NOTIFICATIONS_REFRESH_EVENT, handleRefresh)
    return () => {
      active = false
      window.removeEventListener(NOTIFICATIONS_REFRESH_EVENT, handleRefresh)
    }
  }, [isNotesList, openNoteId])

  return unseenCount
}
