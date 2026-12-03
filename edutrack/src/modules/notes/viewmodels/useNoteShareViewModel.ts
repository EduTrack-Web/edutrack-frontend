import { useEffect, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type {
  NoteAccessRequestItem,
  NoteAccessRole,
  NoteCollaborator,
  NotePermission,
  NoteShareUser,
  NoteSummary,
} from '@/modules/notes/models/notes.types'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

type PendingShareAction =
  | { type: 'set'; user: NoteShareUser; permission: NotePermission }
  | { type: 'remove'; user: NoteCollaborator }

export function useNoteShareViewModel() {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [noteId, setNoteId] = useState<string | null>(null)
  const [canManageAccess, setCanManageAccess] = useState(false)
  const [currentRole, setCurrentRole] = useState<NoteAccessRole>('view')
  const [owner, setOwner] = useState<NoteShareUser | null>(null)
  const [collaborators, setCollaborators] = useState<NoteCollaborator[]>([])
  const [accessRequests, setAccessRequests] = useState<NoteAccessRequestItem[]>([])
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<NoteShareUser[]>([])
  const [permission, setPermission] = useState<NotePermission>('view')
  const [isLoading, setIsLoading] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [respondingRequestId, setRespondingRequestId] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<PendingShareAction | null>(null)

  const open = async (targetNote: NoteSummary) => {
    setNoteId(targetNote.id)
    setCanManageAccess(targetNote.access.canManageAccess)
    setCurrentRole(targetNote.access.role)
    setOwner(targetNote.owner ?? null)
    setCollaborators([])
    setAccessRequests([])
    setQuery('')
    setResults([])

    if (!targetNote.access.canManageAccess) {
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    try {
      const [collabResult, requestsResult] = await Promise.all([
        notesApi.getCollaborators(targetNote.id),
        notesApi.getAccessRequests(targetNote.id).catch(() => ({ data: { requests: [] as NoteAccessRequestItem[] } })),
      ])
      setOwner(collabResult.data.owner)
      setCollaborators(collabResult.data.collaborators)
      setAccessRequests(requestsResult.data.requests)
    } catch (error) {
      setNoteId(null)
      showToast(error instanceof ApiError ? error.message : 'Không thể tải quyền truy cập ghi chú.', 'error')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!noteId || !canManageAccess || query.trim().length < 2) {
      return undefined
    }
    let active = true
    const timer = window.setTimeout(() => {
      setIsSearching(true)
      void notesApi.searchShareUsers(noteId, query.trim())
        .then((result) => { if (active) setResults(result.data.users) })
        .catch((error: unknown) => {
          if (active) showToast(error instanceof ApiError ? error.message : 'Không thể tìm người dùng.', 'error')
        })
        .finally(() => { if (active) setIsSearching(false) })
    }, 300)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [canManageAccess, noteId, query, showToast])

  const shareUrl = noteId && typeof window !== 'undefined'
    ? `${window.location.origin}/notes/${noteId}`
    : ''

  const copyLink = async () => {
    if (!shareUrl || typeof navigator === 'undefined' || !navigator.clipboard) {
      showToast(t('notes.editor.copyLinkFailed'), 'error')
      return
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      showToast(t('notes.editor.linkCopied'), 'success')
    } catch {
      showToast(t('notes.editor.copyLinkFailed'), 'error')
    }
  }

  const confirmAction = async () => {
    if (!noteId || !pendingAction || isSaving) return
    setIsSaving(true)
    try {
      if (pendingAction.type === 'set') {
        const result = await notesApi.setCollaborator(noteId, pendingAction.user.id, pendingAction.permission)
        setCollaborators((current) => {
          const withoutTarget = current.filter((item) => item.id !== result.data.collaborator.id)
          return [...withoutTarget, result.data.collaborator].sort((left, right) => left.username.localeCompare(right.username))
        })
        showToast(result.message ?? 'Đã cập nhật quyền truy cập ghi chú.', 'success')
      } else {
        const result = await notesApi.removeCollaborator(noteId, pendingAction.user.id)
        setCollaborators((current) => current.filter((item) => item.id !== pendingAction.user.id))
        showToast(result.message ?? 'Đã thu hồi quyền truy cập ghi chú.', 'success')
      }
      setPendingAction(null)
      setQuery('')
      setResults([])
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể cập nhật quyền truy cập.', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const respondAccessRequest = async (
    requestId: string,
    decision: 'approved' | 'rejected',
    grantedPermission?: NotePermission,
  ) => {
    if (!noteId || respondingRequestId) return
    setRespondingRequestId(requestId)
    try {
      const result = await notesApi.respondAccessRequest(noteId, requestId, decision, grantedPermission)
      setAccessRequests((current) => current.filter((item) => item.id !== requestId))
      if (decision === 'approved') {
        const refreshed = await notesApi.getCollaborators(noteId)
        setCollaborators(refreshed.data.collaborators)
      }
      showToast(result.message ?? 'Đã xử lý yêu cầu quyền truy cập.', 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể xử lý yêu cầu truy cập.', 'error')
    } finally {
      setRespondingRequestId(null)
    }
  }

  return {
    noteId,
    canManageAccess,
    currentRole,
    shareUrl,
    owner,
    collaborators,
    accessRequests,
    query,
    results,
    permission,
    isLoading,
    isSearching,
    isSaving,
    respondingRequestId,
    pendingAction,
    open,
    copyLink,
    close: () => { if (!isSaving) setNoteId(null) },
    updateQuery: (value: string) => {
      setQuery(value)
      if (value.trim().length < 2) {
        setResults([])
        setIsSearching(false)
      }
    },
    updatePermission: setPermission,
    requestShare: (user: NoteShareUser) => setPendingAction({ type: 'set', user, permission }),
    requestPermissionChange: (user: NoteCollaborator, nextPermission: NotePermission) =>
      setPendingAction({ type: 'set', user, permission: nextPermission }),
    requestRemove: (user: NoteCollaborator) => setPendingAction({ type: 'remove', user }),
    cancelPendingAction: () => { if (!isSaving) setPendingAction(null) },
    confirmAction,
    respondAccessRequest,
  }
}
