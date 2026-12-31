import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NotificationItem } from '@/modules/notifications/models/notification.types'
import {
  groupNotificationsByDay,
  isNotificationGroup,
  notificationTarget,
  type NotificationTab,
  type NotificationUnreadCounts,
} from '@/modules/notifications/models/notificationHistory'
import { notificationApi } from '@/modules/notifications/services/notificationApi'
import { NOTIFICATIONS_REFRESH_EVENT, requestNotificationsRefresh } from '@/modules/notifications/services/notificationEvents'
import { useNotificationReply } from '@/modules/notifications/viewmodels/useNotificationReply'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

const PAGE_SIZE = 30
const MAX_COUNT = 200

interface LoadedList {
  key: string
  items: NotificationItem[]
  nextCursor: string | null
}

type PendingDelete = { kind: 'selected'; ids: string[]; hasUnanswered: boolean } | { kind: 'read' }

const isUnanswered = (item: NotificationItem): boolean => item.metadata?.status === 'pending'

const inChunks = async (ids: string[], run: (chunk: string[]) => Promise<unknown>): Promise<void> => {
  for (let start = 0; start < ids.length; start += MAX_COUNT) await run(ids.slice(start, start + MAX_COUNT))
}

export function useNotificationsPage() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const reply = useNotificationReply()
  const [searchParams, setSearchParams] = useSearchParams()
  const group = searchParams.get('group')
  const tab: NotificationTab = isNotificationGroup(group) ? group : 'all'
  const unreadOnly = searchParams.get('unread') === '1'
  const key = `${tab}/${unreadOnly}`

  const [list, setList] = useState<LoadedList | null>(null)
  const [failedKey, setFailedKey] = useState<string | null>(null)
  const [unreadCounts, setUnreadCounts] = useState<NotificationUnreadCounts | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [isBusy, setIsBusy] = useState(false)
  const [selected, setSelected] = useState<{ key: string; ids: ReadonlySet<string> }>({ key, ids: new Set() })
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null)
  const requestRef = useRef(0)
  const shownCountRef = useRef(0)

  const current = list?.key === key ? list : null
  const items = useMemo(() => current?.items ?? [], [current])
  useEffect(() => { shownCountRef.current = items.length }, [items])

  const load = useCallback(async (count = PAGE_SIZE) => {
    const requestId = ++requestRef.current
    try {
      const { data } = await notificationApi.getHistory({ tab, unreadOnly, limit: Math.min(MAX_COUNT, Math.max(PAGE_SIZE, count)) })
      if (requestRef.current !== requestId) return
      setList({ key, items: data.notifications, nextCursor: data.nextCursor })
      setUnreadCounts(data.unreadCounts)
      setFailedKey(null)
    } catch {
      if (requestRef.current === requestId) setFailedKey(key)
    }
  }, [key, tab, unreadOnly])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void load(), 0)
    const refresh = (event: Event) => {
      if ((event as CustomEvent).detail !== 'page') void load(shownCountRef.current)
    }
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void load(shownCountRef.current)
    }
    window.addEventListener(NOTIFICATIONS_REFRESH_EVENT, refresh)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      requestRef.current += 1
      window.clearTimeout(initialLoad)
      window.removeEventListener(NOTIFICATIONS_REFRESH_EVENT, refresh)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [load])

  const loadMore = async () => {
    if (!current?.nextCursor || isLoadingMore) return
    const requestId = ++requestRef.current
    setIsLoadingMore(true)
    try {
      const { data } = await notificationApi.getHistory({ tab, unreadOnly, before: current.nextCursor, limit: PAGE_SIZE })
      if (requestRef.current !== requestId) return
      setList({ key, items: [...current.items, ...data.notifications], nextCursor: data.nextCursor })
      setUnreadCounts(data.unreadCounts)
    } catch {
      showToast(t('notifications.toast.loadError'), 'error')
    } finally {
      setIsLoadingMore(false)
    }
  }

  const selectedIds = useMemo(() => {
    if (selected.key !== key) return new Set<string>()
    return new Set(items.filter((item) => selected.ids.has(item.id)).map((item) => item.id))
  }, [items, key, selected])
  const clearSelection = () => setSelected({ key, ids: new Set() })

  const toggleSelected = (id: string) => {
    const ids = new Set(selectedIds)
    if (!ids.delete(id)) ids.add(id)
    setSelected({ key, ids })
  }
  const isAllSelected = items.length > 0 && selectedIds.size === items.length
  const toggleAll = () => setSelected({ key, ids: new Set(isAllSelected ? [] : items.map((item) => item.id)) })

  const change = async (action: () => Promise<unknown>, errorText: string): Promise<boolean> => {
    if (isBusy) return false
    setIsBusy(true)
    try {
      await action()
      return true
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : errorText, 'error')
      return false
    } finally {
      await load(shownCountRef.current)
      requestNotificationsRefresh('page')
      setIsBusy(false)
    }
  }

  const setReadState = async (ids: string[], isRead: boolean) => {
    if (await change(() => inChunks(ids, (chunk) => notificationApi.setReadState(chunk, isRead)), t('notifications.toast.markReadError'))) {
      clearSelection()
    }
  }

  const deleteNow = async (ids: string[]) => {
    const isDeleted = await change(() => inChunks(ids, (chunk) => notificationApi.deleteMany(chunk)), t('notifications.toast.deleteError'))
    if (isDeleted) showToast(t('notifications.page.deletedToast', { count: ids.length }), 'success')
  }

  const requestDelete = (ids: string[]) => {
    const hasUnanswered = items.some((item) => ids.includes(item.id) && isUnanswered(item))
    if (ids.length === 1 && !hasUnanswered) void deleteNow(ids)
    else setPendingDelete({ kind: 'selected', ids, hasUnanswered })
  }

  const confirmDelete = async () => {
    if (!pendingDelete || isBusy) return
    if (pendingDelete.kind === 'selected') {
      await deleteNow(pendingDelete.ids)
    } else {
      let deletedCount = 0
      const isDeleted = await change(async () => {
        deletedCount = (await notificationApi.deleteRead(tab)).data.deletedCount
      }, t('notifications.toast.deleteError'))
      if (isDeleted) {
        showToast(t(deletedCount > 0 ? 'notifications.page.deletedToast' : 'notifications.page.noReadToast', { count: deletedCount }), deletedCount > 0 ? 'success' : 'info')
      }
    }
    setPendingDelete(null)
  }

  const open = (item: NotificationItem) => {
    if (!item.isRead) {
      void notificationApi.markAsRead(item.id).then(
        () => requestNotificationsRefresh(),
        () => showToast(t('notifications.toast.markReadError'), 'error'),
      )
    }
    const target = notificationTarget(item)
    if (target) navigate(target)
  }

  const setFilter = (next: { tab?: NotificationTab; unreadOnly?: boolean }) => {
    const nextTab = next.tab ?? tab
    const params = new URLSearchParams()
    if (nextTab !== 'all') params.set('group', nextTab)
    if (next.unreadOnly ?? unreadOnly) params.set('unread', '1')
    setSearchParams(params, { replace: true })
  }

  return {
    tab,
    unreadOnly,
    setFilter,
    unreadCounts,
    days: groupNotificationsByDay(items),
    isEmpty: Boolean(current) && items.length === 0,
    isLoading: !current && failedKey !== key,
    loadFailed: !current && failedKey === key,
    retry: () => { setFailedKey(null); void load() },
    hasMore: Boolean(current?.nextCursor),
    isLoadingMore,
    loadMore,
    isBusy,
    selectedIds,
    isAllSelected,
    toggleSelected,
    toggleAll,
    clearSelection,
    setReadState,
    markTabAsRead: () => change(() => notificationApi.markTabAsRead(tab), t('notifications.toast.markAllError')),
    requestDelete,
    requestDeleteRead: () => setPendingDelete({ kind: 'read' }),
    pendingDelete,
    confirmDelete,
    cancelDelete: () => { if (!isBusy) setPendingDelete(null) },
    replyTo: (item: NotificationItem, isAccepted: boolean) => change(() => reply(item, isAccepted), ''),
    open,
  }
}
