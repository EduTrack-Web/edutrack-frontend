import { useEffect, useState } from 'react'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useToast } from '@/shared/viewmodels/useToast'
import { chatApi } from '@/modules/chat/services/chatApi'
import type { ChatGroupSummary, DirectConversationSummary } from '@/modules/chat/models/chat.types'
import type { CalendarEvent } from '../models/calendar.types'
import { resolveEventBaseId } from '../models/calendarHelpers'
import { calendarApi } from '../services/calendarApi'

export interface EventShareChatTarget {
  key: string
  kind: 'direct' | 'group'
  id: string
  label: string
  subtitle: string
  lastActivityAt: number
}

const sentStorageKey = (eventId: string) => `edutrack:event-share-sent:${eventId}`

const readSentKeys = (eventId: string): string[] => {
  try {
    const raw = sessionStorage.getItem(sentStorageKey(eventId))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

const writeSentKeys = (eventId: string, keys: string[]) => {
  try {
    if (keys.length === 0) {
      sessionStorage.removeItem(sentStorageKey(eventId))
    } else {
      sessionStorage.setItem(sentStorageKey(eventId), JSON.stringify(keys))
    }
  } catch {
    // ignore storage errors
  }
}

interface UseEventShareModalViewModelParams {
  isOpen: boolean
  event: CalendarEvent | null
  onClose: () => void
  onUpdated: (shareToken: string | null) => void
}

export function useEventShareModalViewModel({
  isOpen,
  event,
  onClose,
  onUpdated,
}: UseEventShareModalViewModelParams) {
  const { t } = useTranslation()
  const { showToast } = useToast()

  const [shareToken, setShareToken] = useState<string | null>(null)
  const [isLoadingToken, setIsLoadingToken] = useState(false)
  const [isRevoking, setIsRevoking] = useState(false)

  const [targets, setTargets] = useState<EventShareChatTarget[]>([])
  const [isLoadingTargets, setIsLoadingTargets] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [sentKeys, setSentKeys] = useState<string[]>([])
  const [noteMessage, setNoteMessage] = useState('')
  const [isSendingChat, setIsSendingChat] = useState(false)
  const [isRecurringNoteOpen, setIsRecurringNoteOpen] = useState(false)

  const realEventId = resolveEventBaseId(event)
  const initialShareToken = event?.isShareEnabled ? (event.shareToken ?? null) : null

  useEffect(() => {
    if (!isOpen || !realEventId) return
    let active = true

    const init = async () => {
      setSearch('')
      setSelectedKeys([])
      setSentKeys(readSentKeys(realEventId))
      setNoteMessage('')
      setIsRecurringNoteOpen(false)

      if (initialShareToken) {
        setShareToken(initialShareToken)
      } else {
        try {
          setIsLoadingToken(true)
          const res = await calendarApi.enableEventShare(realEventId)
          if (active && res.data?.shareToken) {
            setShareToken(res.data.shareToken)
            onUpdated(res.data.shareToken)
          }
        } catch {
          if (active) showToast(t('calendar.share.toastCreateError'), 'error')
        } finally {
          if (active) setIsLoadingToken(false)
        }
      }

      try {
        setIsLoadingTargets(true)
        const [directRes, groupRes] = await Promise.all([
          chatApi.getDirectConversations().catch(() => null),
          chatApi.getGroups().catch(() => null),
        ])
        if (!active) return

        const directItems: EventShareChatTarget[] = (directRes?.data?.conversations ?? []).map(
          (c: DirectConversationSummary) => ({
            key: `direct:${c.id}`,
            kind: 'direct',
            id: c.id,
            label: c.participant.fullName || c.participant.username || t('calendar.share.defaultUser'),
            subtitle: c.participant.username
              ? t('calendar.share.directWithUser', { username: c.participant.username })
              : t('calendar.share.directLabel'),
            lastActivityAt: Date.parse(c.lastMessage?.createdAt ?? c.updatedAt ?? c.createdAt) || 0,
          }),
        )
        const groupItems: EventShareChatTarget[] = (groupRes?.data?.groups ?? []).map(
          (g: ChatGroupSummary) => ({
            key: `group:${g.id}`,
            kind: 'group',
            id: g.id,
            label: g.name,
            subtitle: t('calendar.share.groupMembers', { count: g.memberCount }),
            lastActivityAt: Date.parse(g.lastMessage?.createdAt ?? g.updatedAt ?? g.createdAt) || 0,
          }),
        )
        const mergedTargets = [...directItems, ...groupItems].sort((a, b) => {
          if (b.lastActivityAt !== a.lastActivityAt) {
            return b.lastActivityAt - a.lastActivityAt
          }
          return a.label.localeCompare(b.label, 'vi')
        })
        setTargets(mergedTargets)
      } finally {
        if (active) setIsLoadingTargets(false)
      }
    }

    void init()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, realEventId])

  const shareUrl = shareToken ? `${window.location.origin}/calendar/shared/${shareToken}` : ''

  const handleCopyLink = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      showToast(t('calendar.share.toastCopied'), 'success')
    } catch {
      showToast(t('calendar.share.toastCopyError'), 'error')
    }
  }

  const handleRegenerateLink = async () => {
    try {
      setIsLoadingToken(true)
      const res = await calendarApi.enableEventShare(realEventId, true)
      if (res.data?.shareToken) {
        setShareToken(res.data.shareToken)
        setSentKeys([])
        writeSentKeys(realEventId, [])
        onUpdated(res.data.shareToken)
        showToast(t('calendar.share.toastRegenerated'), 'info')
      }
    } catch {
      showToast(t('calendar.share.toastCreateError'), 'error')
    } finally {
      setIsLoadingToken(false)
    }
  }

  const handleRevokeLink = async () => {
    try {
      setIsRevoking(true)
      await calendarApi.revokeEventShare(realEventId)
      setShareToken(null)
      setSentKeys([])
      writeSentKeys(realEventId, [])
      onUpdated(null)
      showToast(t('calendar.share.toastRevoked'), 'info')
      onClose()
    } catch {
      showToast(t('calendar.share.toastRevokeError'), 'error')
    } finally {
      setIsRevoking(false)
    }
  }

  const toggleTarget = (key: string) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    )
  }

  const handleSendToChat = async () => {
    if (!event || !shareUrl || selectedKeys.length === 0) return
    try {
      setIsSendingChat(true)
      const chosen = targets.filter((target) => selectedKeys.includes(target.key))
      const text = [
        noteMessage.trim() || t('calendar.share.defaultInviteText', { title: event.title }),
        shareUrl,
      ].join('\n')

      await Promise.all(
        chosen.map((target) => {
          const clientMessageId =
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
          return target.kind === 'direct'
            ? chatApi.sendDirectConversationMessage(target.id, text, clientMessageId)
            : chatApi.sendGroupMessage(target.id, text, clientMessageId)
        }),
      )

      showToast(t('calendar.share.toastSent', { count: chosen.length }), 'success')
      const nextSent = Array.from(new Set([...sentKeys, ...chosen.map((target) => target.key)]))
      setSentKeys(nextSent)
      writeSentKeys(realEventId, nextSent)
      setSelectedKeys([])
      setNoteMessage('')
    } catch {
      showToast(t('calendar.share.toastSendError'), 'error')
    } finally {
      setIsSendingChat(false)
    }
  }

  const filteredTargets = targets.filter((target) =>
    `${target.label} ${target.subtitle}`.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return {
    shareToken,
    shareUrl,
    isLoadingToken,
    isRevoking,
    isLoadingTargets,
    filteredTargets,
    search,
    setSearch,
    selectedKeys,
    sentKeys,
    noteMessage,
    setNoteMessage,
    isSendingChat,
    isRecurringNoteOpen,
    setIsRecurringNoteOpen,
    handleCopyLink,
    handleRegenerateLink,
    handleRevokeLink,
    toggleTarget,
    handleSendToChat,
  }
}
