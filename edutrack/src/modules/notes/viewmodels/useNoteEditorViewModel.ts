import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useLanguage } from '@/modules/i18n/viewmodels/useLanguage'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import {
  NOTE_AUTOSAVE_INTERVAL_MS,
  NOTE_LEAVE_SAVE_TIMEOUT_MS,
  NOTE_TAG_COLOR_OPTIONS,
  NOTE_TAG_MAX_PER_NOTE,
  NOTE_TAG_NAME_MAX_LENGTH,
  toEditableNoteTitle,
  validateNoteImageFile,
  type NoteBackground,
} from '@/modules/notes/config/notes.config'
import { getCollaboratorColor } from '@/modules/notes/models/collaboratorColor'
import {
  createEmptyDraft,
  isBlankDraft,
  NEW_NOTE_ROUTE_ID,
  newNoteTargetFrom,
} from '@/modules/notes/models/newNote'
import { NoteAutosaveTracker, type NoteDraft } from '@/modules/notes/models/noteAutosave'
import type {
  NoteCommentItem,
  NoteContentNode,
  NoteDetail,
  NoteImageUploadResult,
  NotePermission,
  NotePlacement,
  NotePresenceViewer,
  NoteRealtimeUpdatePayload,
  NoteRemoteCursor,
  NoteTag,
} from '@/modules/notes/models/notes.types'
import { createNoteFromDraft } from '@/modules/notes/services/createNoteFromDraft'
import { noteOfflineDraftStorage } from '@/modules/notes/services/noteOfflineDraftStorage'
import { noteListPath } from '@/modules/notes/services/noteListLocation'
import { notesApi } from '@/modules/notes/services/notesApi'
import { createNotesSocket, type NotesSocket } from '@/modules/notes/services/notesSocket'
import { NOTIFICATIONS_REFRESH_EVENT } from '@/modules/notifications/services/notificationEvents'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

export type NoteSaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'offline' | 'error'

const isBrowserOnline = (): boolean =>
  typeof navigator === 'undefined' ? true : navigator.onLine

const isPermanentSaveError = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 403 || error.status === 404 || error.status === 422)

const fetchNoteEditorData = async (
  noteId: string,
  requestedEventId: string | null,
): Promise<{
  note: NoteDetail
  tags: NoteTag[]
  comments: NoteCommentItem[]
  tagsUnavailable: boolean
  verifiedReturnEventId: string | null
}> => {
  const noteResult = await notesApi.getNote(noteId)
  const [tagsResult, commentsResult, linkedEventsResult] = await Promise.allSettled([
    notesApi.getNoteTags(noteId),
    notesApi.getComments(noteId),
    requestedEventId ? notesApi.getLinkedEvents(noteId) : Promise.resolve(null),
  ])
  const verifiedReturnEventId =
    requestedEventId &&
    linkedEventsResult.status === 'fulfilled' &&
    linkedEventsResult.value !== null &&
    linkedEventsResult.value.data.events.some((event) => event.id === requestedEventId)
      ? requestedEventId
      : null
  return {
    note: noteResult.data.note,
    tags: tagsResult.status === 'fulfilled' ? tagsResult.value.data.tags : [],
    comments: commentsResult.status === 'fulfilled' ? commentsResult.value.data.comments : [],
    tagsUnavailable: tagsResult.status === 'rejected',
    verifiedReturnEventId,
  }
}

export function useNoteEditorViewModel() {
  const { noteId: routeNoteId = '' } = useParams()
  const [createdNoteId, setCreatedNoteId] = useState('')
  const noteId = routeNoteId === NEW_NOTE_ROUTE_ID ? createdNoteId : routeNoteId
  const isNewNote = routeNoteId === NEW_NOTE_ROUTE_ID && !createdNoteId
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedEventId = searchParams.get('returnEventId')
  const candidateEventId = requestedEventId && /^[a-f\d]{24}$/i.test(requestedEventId) ? requestedEventId : null
  const [returnEventId, setReturnEventId] = useState<string | null>(null)
  const { user } = useAuth()
  const { language } = useLanguage()
  const { t, tApi } = useTranslation()
  const locale = interfaceLocale(language)
  const { showToast } = useToast()

  const [note, setNote] = useState<NoteDetail | null>(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState<NoteContentNode | null>(null)
  const [syncedContent, setSyncedContent] = useState<NoteContentNode | null>(null)
  const [syncedVersion, setSyncedVersion] = useState(0)
  const [background, setBackground] = useState<NoteBackground>('default')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isAccessDenied, setIsAccessDenied] = useState(false)
  const [isRequestingAccess, setIsRequestingAccess] = useState(false)
  const [hasRequestedAccess, setHasRequestedAccess] = useState(false)
  const [saveStatus, setSaveStatus] = useState<NoteSaveStatus>('idle')
  const [returnAfterSave, setReturnAfterSave] = useState(false)
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [noteTags, setNoteTags] = useState<NoteTag[]>([])
  const [availableTags, setAvailableTags] = useState<NoteTag[]>([])
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [isTagDialogOpen, setIsTagDialogOpen] = useState(false)
  const [isLoadingTags, setIsLoadingTags] = useState(false)
  const [isSavingTags, setIsSavingTags] = useState(false)
  const [isCreatingTag, setIsCreatingTag] = useState(false)
  const [tagName, setTagName] = useState('')
  const [tagColor, setTagColor] = useState<string>(NOTE_TAG_COLOR_OPTIONS[1])
  const [tagFieldError, setTagFieldError] = useState<string | null>(null)
  const [editingTagId, setEditingTagId] = useState<string | null>(null)
  const [tagPendingDelete, setTagPendingDelete] = useState<NoteTag | null>(null)
  const [isDeletingTag, setIsDeletingTag] = useState(false)
  const [isDuplicating, setIsDuplicating] = useState(false)

  const [activeViewers, setActiveViewers] = useState<NotePresenceViewer[]>([])
  const [remoteCursors, setRemoteCursors] = useState<NoteRemoteCursor[]>([])
  const [collabSyncedBy, setCollabSyncedBy] = useState<string | null>(null)
  const [comments, setComments] = useState<NoteCommentItem[]>([])
  const [commentInput, setCommentInput] = useState('')
  const [commentQuote, setCommentQuote] = useState('')
  const [commentFocusToken, setCommentFocusToken] = useState(0)
  const [commentFieldError, setCommentFieldError] = useState<string | null>(null)
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)

  const autosaveRef = useRef(new NoteAutosaveTracker())
  const lastErrorSnapshotRef = useRef<string | null>(null)
  const latestServerVersionRef = useRef(0)
  const isNewNoteReadyRef = useRef(false)
  const skipLoadNoteIdRef = useRef('')
  const createdNoteIdRef = useRef('')
  const retryPausedRef = useRef(false)
  const restoredOfflineDraftRef = useRef(false)
  const inFlightSavePromiseRef = useRef<Promise<boolean> | null>(null)
  const socketRef = useRef<NotesSocket | null>(null)
  const activeViewersRef = useRef<NotePresenceViewer[]>([])
  const lastCursorSentAtRef = useRef(0)
  const cursorThrottleTimerRef = useRef<number | null>(null)
  const pendingCursorRef = useRef<{ from: number; to: number } | null>(null)

  const canEdit = isNewNote || Boolean(note?.access.canEdit)
  const canComment = Boolean(note?.access.canComment)
  const canManageAccess = Boolean(note?.access.canManageAccess)
  const hasLoadedNote = Boolean(note)
  const currentUserId = user?.id ?? ''
  const draftId = noteId || (isNewNote && currentUserId ? `new-${currentUserId}` : '')
  const isOwner = note?.access.role === 'owner'

  const applyLoadedNote = useCallback((
    loaded: NoteDetail,
    tags: NoteTag[],
    loadedComments: NoteCommentItem[],
    verifiedReturnEventId: string | null,
  ) => {
    const serverDraft: NoteDraft = {
      title: toEditableNoteTitle(loaded.title),
      content: loaded.content,
      background: loaded.background,
    }
    latestServerVersionRef.current = loaded.version
    retryPausedRef.current = false
    setIsAccessDenied(false)
    setHasRequestedAccess(Boolean(loaded.hasPendingAccessRequest))
    setReturnEventId(verifiedReturnEventId)
    setNote(loaded)
    setNoteTags(tags)
    setComments(loadedComments)

    const offlineDraft = loaded.access.canEdit ? noteOfflineDraftStorage.read(loaded.id) : null
    autosaveRef.current.initialize(serverDraft)

    if (offlineDraft) {
      const normalizedOfflineDraft: NoteDraft = {
        ...offlineDraft,
        title: toEditableNoteTitle(offlineDraft.title),
      }
      if (JSON.stringify(normalizedOfflineDraft) !== JSON.stringify(serverDraft)) {
        restoredOfflineDraftRef.current = true
        autosaveRef.current.change(normalizedOfflineDraft)
        setTitle(normalizedOfflineDraft.title)
        setContent(normalizedOfflineDraft.content)
        setBackground(normalizedOfflineDraft.background)
        setSaveStatus(isBrowserOnline() ? 'unsaved' : 'offline')
        showToast(t('notes.editor.offlineRestoredToast'), 'warning')
        return
      }
    }

    restoredOfflineDraftRef.current = false
    if (offlineDraft) noteOfflineDraftStorage.clear(loaded.id)
    setTitle(serverDraft.title)
    setContent(loaded.content)
    setBackground(loaded.background)
    setSaveStatus('saved')
  }, [showToast, t])

  const loadNote = useCallback(async () => {
    if (!noteId) {
      setLoadError(t('notes.vm.notFound'))
      setIsAccessDenied(false)
      setReturnEventId(null)
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    setLoadError(null)
    setIsAccessDenied(false)
    try {
      const result = await fetchNoteEditorData(noteId, candidateEventId)
      applyLoadedNote(result.note, result.tags, result.comments, result.verifiedReturnEventId)
      if (result.tagsUnavailable) {
        showToast(t('notes.vm.tagsUnavailableWarning'), 'warning')
      }
    } catch (error) {
      if (error instanceof ApiError && (error.code === 'NOTE_ACCESS_DENIED' || error.code === 'NOTE_ACCESS_REQUEST_PENDING')) {
        setIsAccessDenied(true)
        setHasRequestedAccess(error.code === 'NOTE_ACCESS_REQUEST_PENDING')
        setReturnEventId(null)
        setNote(null)
        setContent(null)
      } else {
        setReturnEventId(null)
        setLoadError(error instanceof ApiError ? error.message : t('notes.vm.loadNoteError'))
      }
    } finally {
      setIsLoading(false)
    }
  }, [applyLoadedNote, candidateEventId, noteId, showToast, t])

  useEffect(() => {
    if (!isNewNote) return undefined
    let active = true
    Promise.resolve().then(() => {
      if (!active || isNewNoteReadyRef.current) return
      isNewNoteReadyRef.current = true
      const emptyDraft = createEmptyDraft()
      const storedDraft = noteOfflineDraftStorage.read(draftId)
      const draft = storedDraft && !isBlankDraft(storedDraft) ? storedDraft : emptyDraft
      autosaveRef.current.initialize(emptyDraft)
      setReturnEventId(candidateEventId)
      setTitle(draft.title)
      setContent(draft.content)
      setBackground(draft.background)
      if (draft !== emptyDraft) {
        restoredOfflineDraftRef.current = true
        autosaveRef.current.change(draft)
        setSaveStatus(isBrowserOnline() ? 'unsaved' : 'offline')
        showToast(t('notes.editor.offlineRestoredToast'), 'warning')
      }
      setIsLoading(false)
    })
    return () => { active = false }
  }, [candidateEventId, draftId, isNewNote, showToast, t])

  useEffect(() => {
    if (isNewNote || (noteId && skipLoadNoteIdRef.current === noteId)) return undefined
    skipLoadNoteIdRef.current = ''
    let active = true
    if (!noteId) {
      Promise.resolve().then(() => {
        if (!active) return
        setReturnEventId(null)
        setLoadError(t('notes.vm.notFound'))
        setIsLoading(false)
      })
      return () => { active = false }
    }
    void fetchNoteEditorData(noteId, candidateEventId)
      .then((result) => {
        if (!active) return
        applyLoadedNote(result.note, result.tags, result.comments, result.verifiedReturnEventId)
        if (result.tagsUnavailable) {
          showToast(t('notes.vm.tagsUnavailableWarning'), 'warning')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof ApiError && (error.code === 'NOTE_ACCESS_DENIED' || error.code === 'NOTE_ACCESS_REQUEST_PENDING')) {
          setIsAccessDenied(true)
          setHasRequestedAccess(error.code === 'NOTE_ACCESS_REQUEST_PENDING')
          setReturnEventId(null)
          setNote(null)
          setContent(null)
          return
        }
        setReturnEventId(null)
        setLoadError(error instanceof ApiError ? error.message : t('notes.vm.loadNoteError'))
      })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [applyLoadedNote, candidateEventId, isNewNote, noteId, showToast, t])

  const applyPlacement = useCallback((targetNoteId: string, placement: NotePlacement) => {
    setNote((current) => (current?.id === targetNoteId ? { ...current, ...placement } : current))
  }, [])

  const setPendingAccessRequestCount = useCallback((targetNoteId: string, count: number) => {
    setNote((current) => (
      current?.id === targetNoteId ? { ...current, pendingAccessRequestCount: count } : current
    ))
  }, [])

  useEffect(() => {
    if (!canManageAccess) return undefined
    const refreshCount = () => {
      void notesApi.getAccessRequests(noteId)
        .then((result) => setPendingAccessRequestCount(noteId, result.data.requests.length))
        .catch(() => undefined)
    }
    window.addEventListener(NOTIFICATIONS_REFRESH_EVENT, refreshCount)
    return () => window.removeEventListener(NOTIFICATIONS_REFRESH_EVENT, refreshCount)
  }, [canManageAccess, noteId, setPendingAccessRequestCount])

  const markChanged = useCallback((nextDraft: NoteDraft) => {
    if (!canEdit) return
    retryPausedRef.current = false
    lastErrorSnapshotRef.current = null
    if (isNewNote && isBlankDraft(nextDraft)) {
      autosaveRef.current.initialize(nextDraft)
      noteOfflineDraftStorage.clear(draftId)
      setSaveStatus('idle')
      return
    }
    const hasPendingChanges = autosaveRef.current.change(nextDraft)
    if (!hasPendingChanges) {
      noteOfflineDraftStorage.clear(draftId)
      setSaveStatus('saved')
      return
    }
    if (!isBrowserOnline()) {
      noteOfflineDraftStorage.write(draftId, nextDraft)
      setSaveStatus('offline')
      return
    }
    setSaveStatus('unsaved')
  }, [canEdit, draftId, isNewNote])

  const initializeEditorContent = useCallback((value: NoteContentNode) => {
    const currentDraft = autosaveRef.current.currentDraft
    if (!currentDraft) return
    if (restoredOfflineDraftRef.current) {
      restoredOfflineDraftRef.current = false
      const offlineDraft = { ...currentDraft, content: value }
      autosaveRef.current.change(offlineDraft)
      setContent(value)
      return
    }
    const editorDraft = { ...currentDraft, content: value }
    autosaveRef.current.initialize(editorDraft)
    setContent(value)
    lastErrorSnapshotRef.current = null
    setSaveStatus(isNewNote ? 'idle' : 'saved')
  }, [isNewNote])

  const updateTitle = (value: string) => {
    setTitle(value)
    const currentContent = autosaveRef.current.currentDraft?.content ?? content
    if (currentContent) {
      markChanged({
        title: value,
        content: currentContent,
        background: autosaveRef.current.currentDraft?.background ?? background,
      })
    }
  }

  const updateContent = (value: NoteContentNode) => {
    setContent(value)
    markChanged({
      title: autosaveRef.current.currentDraft?.title ?? title,
      content: value,
      background: autosaveRef.current.currentDraft?.background ?? background,
    })
  }

  const updateBackground = (value: NoteBackground) => {
    setBackground(value)
    const currentDraft = autosaveRef.current.currentDraft
    if (currentDraft) markChanged({ ...currentDraft, background: value })
  }

  const save = useCallback(async (force = false): Promise<boolean> => {
    if (!noteId && !isNewNote) return false
    if (!canEdit) return true
    if (!force && retryPausedRef.current) return false

    while (true) {
      if (inFlightSavePromiseRef.current) {
        if (!force) return false
        await inFlightSavePromiseRef.current
        if (!autosaveRef.current.hasPendingChanges) return true
        continue
      }

      const pendingDraft = autosaveRef.current.currentDraft
      if (!isBrowserOnline()) {
        if (pendingDraft && autosaveRef.current.hasPendingChanges) {
          noteOfflineDraftStorage.write(createdNoteIdRef.current || draftId, pendingDraft)
          setSaveStatus('offline')
          return false
        }
        return true
      }

      const attempt = autosaveRef.current.beginSave()
      if (!attempt) return !autosaveRef.current.hasPendingChanges

      const runSave = async (): Promise<boolean> => {
        setSaveStatus('saving')
        try {
          const savedNoteId = noteId || createdNoteIdRef.current
          const created = !savedNoteId
            ? await createNoteFromDraft(attempt.draft, newNoteTargetFrom(searchParams, candidateEventId))
            : null
          const savedNote = created?.note ?? (await notesApi.updateNote(savedNoteId, attempt.draft)).data.note
          const savedDraft: NoteDraft = {
            title: toEditableNoteTitle(savedNote.title),
            content: savedNote.content,
            background: savedNote.background,
          }
          latestServerVersionRef.current = savedNote.version
          const isFullySaved = autosaveRef.current.completeSave(attempt, savedDraft)
          if (isFullySaved) {
            noteOfflineDraftStorage.clear(createdNoteIdRef.current || draftId)
            setTitle(savedDraft.title)
            setContent(savedDraft.content)
            setBackground(savedDraft.background)
            setSaveStatus('saved')
          } else {
            setSaveStatus('unsaved')
          }
          setNote((current) => (created ? savedNote : {
            ...savedNote,
            pendingAccessRequestCount: current?.pendingAccessRequestCount,
            isPinned: current?.isPinned,
            folderId: current?.folderId,
          }))
          if (created) {
            noteOfflineDraftStorage.clear(draftId)
            createdNoteIdRef.current = savedNote.id
            skipLoadNoteIdRef.current = savedNote.id
            setCreatedNoteId(savedNote.id)
            if (created.lostTarget) {
              if (created.lostTarget === 'event') setReturnEventId(null)
              showToast(t(created.lostTarget === 'event' ? 'notes.vm.newNoteEventLost' : 'notes.vm.newNoteFolderLost'), 'warning')
            }
            if (savedNote.isPinned === undefined) {
              void notesApi.getNote(savedNote.id).then(({ data }) => {
                const { isPinned, folderId } = data.note
                setNote((current) => (current?.id === savedNote.id ? { ...current, isPinned, folderId } : current))
              }).catch(() => undefined)
            }
          }
          lastErrorSnapshotRef.current = null
          retryPausedRef.current = false
          return isFullySaved
        } catch (error) {
          autosaveRef.current.failSave()
          const hasPendingChanges = autosaveRef.current.hasPendingChanges
          if (!isBrowserOnline()) {
            if (autosaveRef.current.currentDraft) {
              noteOfflineDraftStorage.write(createdNoteIdRef.current || draftId, autosaveRef.current.currentDraft)
            }
            setSaveStatus(hasPendingChanges ? 'offline' : 'saved')
            return !hasPendingChanges
          }
          if (isPermanentSaveError(error)) {
            retryPausedRef.current = true
          }
          if (hasPendingChanges && autosaveRef.current.currentDraft) {
            noteOfflineDraftStorage.write(createdNoteIdRef.current || draftId, autosaveRef.current.currentDraft)
          }
          setSaveStatus(hasPendingChanges ? 'error' : 'saved')
          if (hasPendingChanges && lastErrorSnapshotRef.current !== attempt.snapshot) {
            showToast(error instanceof ApiError ? error.message : t('notes.vm.saveRetryError'), 'error')
            lastErrorSnapshotRef.current = attempt.snapshot
          }
          if (!isNewNote && error instanceof ApiError && (error.status === 403 || error.status === 404)) {
            void loadNote()
          }
          return !hasPendingChanges
        }
      }

      const activePromise = runSave()
      inFlightSavePromiseRef.current = activePromise
      let ok: boolean
      try {
        ok = await activePromise
      } finally {
        if (inFlightSavePromiseRef.current === activePromise) {
          inFlightSavePromiseRef.current = null
        }
      }
      if (force && ok && autosaveRef.current.hasPendingChanges) {
        continue
      }
      return ok
    }
  }, [candidateEventId, canEdit, draftId, isNewNote, loadNote, noteId, searchParams, showToast, t])

  const hasOtherViewers = activeViewers.some((viewer) => viewer.id !== currentUserId)

  useEffect(() => {
    if (!canEdit || !draftId) return undefined
    const intervalMs = hasOtherViewers || isNewNote ? 1_200 : NOTE_AUTOSAVE_INTERVAL_MS
    const timer = window.setInterval(() => { void save() }, intervalMs)
    return () => window.clearInterval(timer)
  }, [canEdit, draftId, hasOtherViewers, isNewNote, save])

  useEffect(() => {
    if (!canEdit || !draftId) return undefined
    const handleOffline = () => {
      if (autosaveRef.current.hasPendingChanges && autosaveRef.current.currentDraft) {
        noteOfflineDraftStorage.write(draftId, autosaveRef.current.currentDraft)
        setSaveStatus('offline')
      }
    }
    const handleOnline = () => {
      if (autosaveRef.current.hasPendingChanges) {
        void save(true)
      }
    }
    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)
    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [canEdit, draftId, save])

  const emitCursorSelection = useCallback((selection: { from: number; to: number }) => {
    if (!noteId) return
    const socket = socketRef.current
    if (!socket || !socket.connected) return

    const sendNow = (next: { from: number; to: number }) => {
      lastCursorSentAtRef.current = Date.now()
      socket.emit('notes:cursor', { noteId, from: next.from, to: next.to })
    }

    const elapsed = Date.now() - lastCursorSentAtRef.current
    if (elapsed >= 100) {
      if (cursorThrottleTimerRef.current !== null) {
        window.clearTimeout(cursorThrottleTimerRef.current)
        cursorThrottleTimerRef.current = null
      }
      pendingCursorRef.current = null
      sendNow(selection)
      return
    }

    pendingCursorRef.current = selection
    if (cursorThrottleTimerRef.current === null) {
      cursorThrottleTimerRef.current = window.setTimeout(() => {
        cursorThrottleTimerRef.current = null
        const latest = pendingCursorRef.current
        pendingCursorRef.current = null
        if (latest && socketRef.current?.connected) {
          sendNow(latest)
        }
      }, 100 - elapsed)
    }
  }, [noteId])

  useEffect(() => {
    if (!noteId || !hasLoadedNote) return undefined
    const socket = createNotesSocket()
    socketRef.current = socket

    const applyRemoteNote = (remote: NoteRealtimeUpdatePayload['note'], updatedBy?: string) => {
      if (socketRef.current !== socket || remote.version <= latestServerVersionRef.current) return

      latestServerVersionRef.current = remote.version
      if (autosaveRef.current.hasPendingChanges) {
        return
      }
      const incomingDraft: NoteDraft = {
        title: toEditableNoteTitle(remote.title),
        content: remote.content,
        background: remote.background,
      }
      autosaveRef.current.initialize(incomingDraft)
      noteOfflineDraftStorage.clear(noteId)
      setTitle(incomingDraft.title)
      setBackground(incomingDraft.background)
      setContent(incomingDraft.content)
      setSyncedContent(incomingDraft.content)
      setSyncedVersion(remote.version)
      setNote((current) => (current ? {
        ...current,
        title: remote.title,
        content: remote.content,
        background: remote.background,
        version: remote.version,
        updatedAt: remote.updatedAt,
      } : current))
      const updater = activeViewersRef.current.find((viewer) => viewer.id === updatedBy)
      setCollabSyncedBy(updater?.fullName ?? '')
      setSaveStatus('saved')
    }

    let hasConnectedBefore = false
    const joinRoom = () => {
      if (hasConnectedBefore) {
        void notesApi.getNote(noteId).then((result) => applyRemoteNote(result.data.note)).catch(() => undefined)
      }
      hasConnectedBefore = true
      socket.emit('notes:join', { noteId }, (ack) => {
        if (ack.success && ack.viewers) {
          activeViewersRef.current = ack.viewers
          setActiveViewers(ack.viewers)
        }
      })
    }

    socket.on('connect', joinRoom)
    socket.on('notes:presence-updated', (payload) => {
      if (payload.noteId !== noteId) return
      activeViewersRef.current = payload.viewers
      setActiveViewers(payload.viewers)
      const activeIds = new Set(payload.viewers.map((viewer) => viewer.id))
      setRemoteCursors((current) => current.filter((cursor) => activeIds.has(cursor.userId)))
    })
    socket.on('notes:cursor-updated', (payload) => {
      if (payload.noteId !== noteId || payload.userId === currentUserId) return
      const nextCursor: NoteRemoteCursor = {
        ...payload,
        color: getCollaboratorColor(payload.userId),
      }
      setRemoteCursors((current) => {
        const withoutUser = current.filter((cursor) => cursor.userId !== payload.userId)
        return [...withoutUser, nextCursor]
      })
    })
    socket.on('notes:cursor-removed', (payload) => {
      if (payload.noteId !== noteId) return
      setRemoteCursors((current) => current.filter((cursor) => cursor.userId !== payload.userId))
    })
    socket.on('notes:updated', (payload) => {
      if (payload.noteId !== noteId || payload.updatedBy === currentUserId) return
      applyRemoteNote(payload.note, payload.updatedBy)
    })
    socket.on('notes:comment-created', (payload) => {
      if (payload.noteId !== noteId) return
      setComments((current) => {
        if (current.some((item) => item.id === payload.comment.id)) return current
        const normalized: NoteCommentItem = {
          ...payload.comment,
          canDelete: isOwner || payload.comment.author.id === currentUserId,
        }
        return [...current, normalized]
      })
    })
    socket.on('notes:comment-deleted', (payload) => {
      if (payload.noteId !== noteId) return
      setComments((current) => current.filter((item) => item.id !== payload.commentId))
    })

    socket.connect()

    return () => {
      if (cursorThrottleTimerRef.current !== null) {
        window.clearTimeout(cursorThrottleTimerRef.current)
        cursorThrottleTimerRef.current = null
      }
      socket.emit('notes:leave', { noteId })
      socket.disconnect()
      socketRef.current = null
      activeViewersRef.current = []
      setActiveViewers([])
      setRemoteCursors([])
      setCollabSyncedBy(null)
    }
  }, [currentUserId, hasLoadedNote, isOwner, noteId])

  const saveBeforeLeave = async (): Promise<boolean> => {
    let timer = 0
    const timedOut = new Promise<boolean>((resolve) => {
      timer = window.setTimeout(() => resolve(false), NOTE_LEAVE_SAVE_TIMEOUT_MS)
    })
    const isSaved = await Promise.race([save(true), timedOut])
    window.clearTimeout(timer)
    const draft = autosaveRef.current.currentDraft
    if (!isSaved && draftId && draft && autosaveRef.current.hasPendingChanges) {
      noteOfflineDraftStorage.write(createdNoteIdRef.current || draftId, draft)
    }
    return isSaved
  }

  const saveAndReturnToEvent = async () => {
    if (!returnEventId) return
    if (await save(true)) {
      setReturnAfterSave(true)
    }
  }

  useEffect(() => {
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!autosaveRef.current.hasPendingChanges) return
      if (draftId && autosaveRef.current.currentDraft && !isBrowserOnline()) {
        noteOfflineDraftStorage.write(draftId, autosaveRef.current.currentDraft)
      }
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [draftId])

  const requestAccess = async (requestedPermission?: NotePermission, message = '') => {
    if (!noteId || isRequestingAccess) return
    setIsRequestingAccess(true)
    try {
      const result = await notesApi.createAccessRequest(noteId, requestedPermission, message)
      setHasRequestedAccess(true)
      showToast(tApi(result.message, 'notes.access.requestedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.events.loadError'), 'error')
    } finally {
      setIsRequestingAccess(false)
    }
  }

  const submitComment = async () => {
    if (!noteId || !canComment || isSubmittingComment) return
    const trimmed = commentInput.trim()
    if (!trimmed) {
      setCommentFieldError(t('notes.comments.emptyError'))
      return
    }
    setIsSubmittingComment(true)
    setCommentFieldError(null)
    try {
      const result = await notesApi.createComment(noteId, trimmed, commentQuote)
      setComments((current) => (
        current.some((item) => item.id === result.data.comment.id)
          ? current
          : [...current, result.data.comment]
      ))
      setCommentInput('')
      setCommentQuote('')
    } catch (error) {
      if (error instanceof ApiError && (error.fieldErrors?.content || error.fieldErrors?.quote)) {
        setCommentFieldError(error.fieldErrors.content ?? error.fieldErrors.quote ?? null)
      } else {
        showToast(error instanceof ApiError ? error.message : t('notes.vm.commentSendError'), 'error')
      }
    } finally {
      setIsSubmittingComment(false)
    }
  }

  const removeComment = async (commentId: string) => {
    if (!noteId || deletingCommentId) return
    setDeletingCommentId(commentId)
    try {
      await notesApi.deleteComment(noteId, commentId)
      setComments((current) => current.filter((item) => item.id !== commentId))
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.commentDeleteError'), 'error')
    } finally {
      setDeletingCommentId(null)
    }
  }

  const uploadImage = async (file: File): Promise<NoteImageUploadResult | undefined> => {
    const validationError = validateNoteImageFile(file, language)
    if (validationError) {
      showToast(validationError, 'error')
      return undefined
    }
    setIsUploadingImage(true)
    try {
      const result = await notesApi.uploadImage(file)
      return result.data.image
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.imageUploadError'), 'error')
      return undefined
    } finally {
      setIsUploadingImage(false)
    }
  }

  const moveToTrash = async () => {
    if (!noteId || isDeleting) return
    if (note?.access.role !== 'owner') {
      showToast(t('notes.vm.onlyOwnerDelete'), 'warning')
      return
    }
    setIsDeleting(true)
    const isSaved = await save(true)
    if (!isSaved) {
      showToast(t('notes.vm.waitSaveBeforeDelete'), 'warning')
      setIsDeleting(false)
      return
    }
    try {
      const result = await notesApi.moveToTrash(noteId)
      noteOfflineDraftStorage.clear(noteId)
      setIsDeleteDialogOpen(false)
      showToast(tApi(result.message, 'notes.vm.trashedToast'), 'success')
      navigate(noteListPath(), { replace: true })
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.trashError'), 'error')
      setIsDeleting(false)
    }
  }

  const openTagDialog = async () => {
    if (!noteId || isLoadingTags) return
    setIsTagDialogOpen(true)
    setIsLoadingTags(true)
    setTagFieldError(null)
    setEditingTagId(null)
    setTagPendingDelete(null)
    try {
      const [allTagsResult, noteTagsResult] = await Promise.all([
        notesApi.getTags(),
        notesApi.getNoteTags(noteId),
      ])
      setAvailableTags(allTagsResult.data.tags)
      setNoteTags(noteTagsResult.data.tags)
      setSelectedTagIds(noteTagsResult.data.tags.map((tag) => tag.id))
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.loadTagsError'), 'error')
      setIsTagDialogOpen(false)
    } finally {
      setIsLoadingTags(false)
    }
  }

  const toggleSelectedTag = (tagId: string) => {
    setSelectedTagIds((current) => {
      if (current.includes(tagId)) return current.filter((id) => id !== tagId)
      if (current.length >= NOTE_TAG_MAX_PER_NOTE) {
        showToast(t('notes.vm.maxTagsToast', { max: NOTE_TAG_MAX_PER_NOTE }), 'warning')
        return current
      }
      return [...current, tagId]
    })
  }

  const createTag = async () => {
    if (isCreatingTag) return
    const normalizedName = tagName.trim().replace(/\s+/gu, ' ')
    if (!normalizedName) {
      setTagFieldError(t('notes.vm.tagNameRequired'))
      return
    }
    if (normalizedName.length > NOTE_TAG_NAME_MAX_LENGTH) {
      setTagFieldError(t('notes.vm.tagNameMaxLength', { max: NOTE_TAG_NAME_MAX_LENGTH }))
      return
    }
    setIsCreatingTag(true)
    setTagFieldError(null)
    try {
      const result = editingTagId
        ? await notesApi.updateTag(editingTagId, normalizedName, tagColor)
        : await notesApi.createTag(normalizedName, tagColor)
      const savedTag = result.data.tag
      setAvailableTags((current) => {
        const withoutSavedTag = current.filter((tag) => tag.id !== savedTag.id)
        return [...withoutSavedTag, savedTag].sort((left, right) => left.name.localeCompare(right.name, locale))
      })
      setNoteTags((current) => current.map((tag) => tag.id === savedTag.id ? savedTag : tag))
      if (!editingTagId) {
        setSelectedTagIds((current) => current.length < NOTE_TAG_MAX_PER_NOTE ? [...current, savedTag.id] : current)
      }
      setTagName('')
      setEditingTagId(null)
      showToast(tApi(result.message, editingTagId ? 'notes.vm.tagUpdatedToast' : 'notes.vm.tagCreatedToast'), 'success')
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors?.name) setTagFieldError(error.fieldErrors.name)
      else showToast(error instanceof ApiError ? error.message : t('notes.vm.tagCreateError'), 'error')
    } finally {
      setIsCreatingTag(false)
    }
  }

  const deletePersonalTag = async () => {
    if (!tagPendingDelete || isDeletingTag) return
    const tagId = tagPendingDelete.id
    setIsDeletingTag(true)
    try {
      const result = await notesApi.deleteTag(tagId)
      setAvailableTags((current) => current.filter((tag) => tag.id !== tagId))
      setSelectedTagIds((current) => current.filter((id) => id !== tagId))
      setNoteTags((current) => current.filter((tag) => tag.id !== tagId))
      if (editingTagId === tagId) {
        setEditingTagId(null)
        setTagName('')
      }
      setTagPendingDelete(null)
      showToast(tApi(result.message, 'notes.vm.tagDeletedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.tagDeleteError'), 'error')
    } finally {
      setIsDeletingTag(false)
    }
  }

  const saveTags = async () => {
    if (!noteId || isSavingTags) return
    setIsSavingTags(true)
    try {
      const result = await notesApi.setNoteTags(noteId, selectedTagIds)
      setNoteTags(result.data.tags)
      setIsTagDialogOpen(false)
      showToast(tApi(result.message, 'notes.vm.tagsSavedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.tagsSaveError'), 'error')
    } finally {
      setIsSavingTags(false)
    }
  }

  const removeTag = async (tagId: string) => {
    if (!noteId) return
    try {
      const result = await notesApi.removeNoteTag(noteId, tagId)
      setNoteTags((current) => current.filter((tag) => tag.id !== tagId))
      showToast(tApi(result.message, 'notes.vm.tagRemovedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.tagRemoveError'), 'error')
    }
  }

  const duplicateNote = async () => {
    if (!noteId || isDuplicating) return
    setIsDuplicating(true)
    const isSaved = await save(true)
    if (!isSaved) {
      showToast(t('notes.vm.waitSaveBeforeDuplicate'), 'warning')
      setIsDuplicating(false)
      return
    }
    try {
      const result = await notesApi.duplicateNote(noteId, language === 'EN' ? 'en' : 'vi')
      showToast(tApi(result.message, 'notes.vm.duplicatedToast'), 'success')
      navigate(`/notes/${result.data.note.id}`)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.duplicateError'), 'error')
      setIsDuplicating(false)
    }
  }

  return {
    isNewNote,
    createdNoteId,
    isBlankNewNote: isNewNote && saveStatus === 'idle',
    editorKey: note && note.id !== createdNoteId ? note.id : NEW_NOTE_ROUTE_ID,
    applyPlacement,
    setPendingAccessRequestCount,
    note,
    title,
    content,
    syncedContent,
    syncedVersion,
    background,
    isLoading,
    loadError,
    isAccessDenied,
    isRequestingAccess,
    hasRequestedAccess,
    saveStatus,
    isUploadingImage,
    isDeleteDialogOpen,
    isDeleting,
    noteTags,
    availableTags,
    selectedTagIds,
    isTagDialogOpen,
    isLoadingTags,
    isSavingTags,
    isCreatingTag,
    tagName,
    tagColor,
    tagFieldError,
    editingTagId,
    tagPendingDelete,
    isDeletingTag,
    isDuplicating,
    activeViewers,
    remoteCursors,
    collabSyncedBy,
    emitCursorSelection,
    currentUserId,
    comments,
    commentInput,
    commentQuote,
    commentFocusToken,
    commentFieldError,
    isSubmittingComment,
    deletingCommentId,
    hasUnsavedChanges: saveStatus === 'unsaved' || saveStatus === 'saving' || saveStatus === 'offline' || saveStatus === 'error',
    updateTitle,
    updateContent,
    initializeEditorContent,
    updateBackground,
    saveBeforeLeave,
    saveAndReturnToEvent,
    isReturningToEvent: returnAfterSave,
    returnEventId,
    requestAccess,
    updateCommentInput: (value: string) => {
      setCommentInput(value)
      setCommentFieldError(null)
    },
    selectCommentQuote: (quote: string) => {
      setCommentQuote(quote)
      setCommentFieldError(null)
      setCommentFocusToken((current) => current + 1)
    },
    clearCommentQuote: () => setCommentQuote(''),
    submitComment,
    removeComment,
    openDeleteDialog: () => setIsDeleteDialogOpen(true),
    closeDeleteDialog: () => { if (!isDeleting) setIsDeleteDialogOpen(false) },
    moveToTrash,
    openTagDialog,
    closeTagDialog: () => { if (!isSavingTags) setIsTagDialogOpen(false) },
    toggleSelectedTag,
    updateTagName: (value: string) => { setTagName(value); setTagFieldError(null) },
    updateTagColor: setTagColor,
    createTag,
    startEditTag: (tag: NoteTag) => {
      setEditingTagId(tag.id)
      setTagName(tag.name)
      setTagColor(tag.color)
      setTagFieldError(null)
    },
    cancelEditTag: () => {
      setEditingTagId(null)
      setTagName('')
      setTagFieldError(null)
    },
    requestDeleteTag: (tag: NoteTag) => setTagPendingDelete(tag),
    cancelDeleteTag: () => { if (!isDeletingTag) setTagPendingDelete(null) },
    deletePersonalTag,
    saveTags,
    removeTag,
    duplicateNote,
    uploadImage,
    retry: loadNote,
    goToNotes: () => navigate(returnEventId ? `/calendar?linkedEventId=${encodeURIComponent(returnEventId)}` : noteListPath()),
    goToNotesList: () => navigate(noteListPath()),
  }
}
