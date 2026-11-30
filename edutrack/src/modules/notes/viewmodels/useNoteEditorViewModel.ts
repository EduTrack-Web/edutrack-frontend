import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { useAuth } from '@/modules/auth/viewmodels/useAuth'
import { useLanguage } from '@/modules/i18n/viewmodels/useLanguage'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import {
  NOTE_AUTOSAVE_INTERVAL_MS,
  NOTE_TAG_COLOR_OPTIONS,
  NOTE_TAG_MAX_PER_NOTE,
  NOTE_TAG_NAME_MAX_LENGTH,
  validateNoteImageFile,
  type NoteBackground,
} from '@/modules/notes/config/notes.config'
import { NoteAutosaveTracker, type NoteDraft } from '@/modules/notes/models/noteAutosave'
import type {
  NoteCommentItem,
  NoteContentNode,
  NoteDetail,
  NoteImageUploadResult,
  NotePermission,
  NotePresenceViewer,
  NoteTag,
} from '@/modules/notes/models/notes.types'
import { noteOfflineDraftStorage } from '@/modules/notes/services/noteOfflineDraftStorage'
import { notesApi } from '@/modules/notes/services/notesApi'
import { createNotesSocket } from '@/modules/notes/services/notesSocket'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

export type NoteSaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'offline' | 'error'

const isBrowserOnline = (): boolean =>
  typeof navigator === 'undefined' ? true : navigator.onLine

const isPermanentSaveError = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 403 || error.status === 404 || error.status === 422)

const fetchNoteEditorData = async (noteId: string): Promise<{
  note: NoteDetail
  tags: NoteTag[]
  comments: NoteCommentItem[]
  tagsUnavailable: boolean
}> => {
  const noteResult = await notesApi.getNote(noteId)
  const [tagsResult, commentsResult] = await Promise.allSettled([
    notesApi.getNoteTags(noteId),
    notesApi.getComments(noteId),
  ])
  return {
    note: noteResult.data.note,
    tags: tagsResult.status === 'fulfilled' ? tagsResult.value.data.tags : [],
    comments: commentsResult.status === 'fulfilled' ? commentsResult.value.data.comments : [],
    tagsUnavailable: tagsResult.status === 'rejected',
  }
}

export function useNoteEditorViewModel() {
  const { noteId = '' } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const requestedEventId = searchParams.get('returnEventId')
  const returnEventId = requestedEventId && /^[a-f\d]{24}$/i.test(requestedEventId) ? requestedEventId : null
  const { user } = useAuth()
  const { language } = useLanguage()
  const { t } = useTranslation()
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
  const retryPausedRef = useRef(false)
  const restoredOfflineDraftRef = useRef(false)

  const canEdit = Boolean(note?.access.canEdit)
  const canComment = Boolean(note?.access.canComment)
  const hasLoadedNote = Boolean(note)
  const currentUserId = user?.id ?? ''
  const isOwner = note?.access.role === 'owner'

  const applyLoadedNote = useCallback((loaded: NoteDetail, tags: NoteTag[], loadedComments: NoteCommentItem[]) => {
    const serverDraft: NoteDraft = {
      title: loaded.title,
      content: loaded.content,
      background: loaded.background,
    }
    latestServerVersionRef.current = loaded.version
    retryPausedRef.current = false
    setIsAccessDenied(false)
    setNote(loaded)
    setNoteTags(tags)
    setComments(loadedComments)

    const offlineDraft = loaded.access.canEdit ? noteOfflineDraftStorage.read(loaded.id) : null
    autosaveRef.current.initialize(serverDraft)

    if (offlineDraft && JSON.stringify(offlineDraft) !== JSON.stringify(serverDraft)) {
      restoredOfflineDraftRef.current = true
      autosaveRef.current.change(offlineDraft)
      setTitle(offlineDraft.title)
      setContent(offlineDraft.content)
      setBackground(offlineDraft.background)
      setSaveStatus(isBrowserOnline() ? 'unsaved' : 'offline')
      showToast(t('notes.editor.offlineRestoredToast'), 'warning')
      return
    }

    restoredOfflineDraftRef.current = false
    if (offlineDraft) noteOfflineDraftStorage.clear(loaded.id)
    setTitle(loaded.title)
    setContent(loaded.content)
    setBackground(loaded.background)
    setSaveStatus('saved')
  }, [showToast, t])

  const loadNote = useCallback(async () => {
    if (!noteId) {
      setLoadError('Không tìm thấy ghi chú.')
      setIsAccessDenied(false)
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    setLoadError(null)
    setIsAccessDenied(false)
    try {
      const result = await fetchNoteEditorData(noteId)
      applyLoadedNote(result.note, result.tags, result.comments)
      if (result.tagsUnavailable) {
        showToast('Ghi chú đã được mở nhưng chưa thể tải danh sách thẻ.', 'warning')
      }
    } catch (error) {
      if (error instanceof ApiError && error.code === 'NOTE_ACCESS_DENIED') {
        setIsAccessDenied(true)
        setNote(null)
        setContent(null)
      } else {
        setLoadError(error instanceof ApiError ? error.message : 'Không thể tải ghi chú.')
      }
    } finally {
      setIsLoading(false)
    }
  }, [applyLoadedNote, noteId, showToast])

  useEffect(() => {
    let active = true
    if (!noteId) {
      Promise.resolve().then(() => {
        if (!active) return
        setLoadError('Không tìm thấy ghi chú.')
        setIsLoading(false)
      })
      return () => { active = false }
    }
    void fetchNoteEditorData(noteId)
      .then((result) => {
        if (!active) return
        applyLoadedNote(result.note, result.tags, result.comments)
        if (result.tagsUnavailable) {
          showToast('Ghi chú đã được mở nhưng chưa thể tải danh sách thẻ.', 'warning')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        if (error instanceof ApiError && error.code === 'NOTE_ACCESS_DENIED') {
          setIsAccessDenied(true)
          setNote(null)
          setContent(null)
          return
        }
        setLoadError(error instanceof ApiError ? error.message : 'Không thể tải ghi chú.')
      })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [applyLoadedNote, noteId, showToast])

  const markChanged = useCallback((nextDraft: NoteDraft) => {
    if (!canEdit) return
    retryPausedRef.current = false
    const hasPendingChanges = autosaveRef.current.change(nextDraft)
    lastErrorSnapshotRef.current = null
    if (!hasPendingChanges) {
      noteOfflineDraftStorage.clear(noteId)
      setSaveStatus('saved')
      return
    }
    if (!isBrowserOnline()) {
      noteOfflineDraftStorage.write(noteId, nextDraft)
      setSaveStatus('offline')
      return
    }
    setSaveStatus('unsaved')
  }, [canEdit, noteId])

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
    setSaveStatus('saved')
  }, [])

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
    if (!noteId) return false
    if (!canEdit) return true
    if (!force && retryPausedRef.current) return false

    const pendingDraft = autosaveRef.current.currentDraft
    if (!isBrowserOnline()) {
      if (pendingDraft && autosaveRef.current.hasPendingChanges) {
        noteOfflineDraftStorage.write(noteId, pendingDraft)
        setSaveStatus('offline')
        return false
      }
      return true
    }

    const attempt = autosaveRef.current.beginSave()
    if (!attempt) return !autosaveRef.current.hasPendingChanges
    setSaveStatus('saving')
    try {
      const result = await notesApi.updateNote(noteId, attempt.draft)
      const savedDraft: NoteDraft = {
        title: result.data.note.title,
        content: result.data.note.content,
        background: result.data.note.background,
      }
      latestServerVersionRef.current = result.data.note.version
      const isFullySaved = autosaveRef.current.completeSave(attempt, savedDraft)
      if (isFullySaved) {
        noteOfflineDraftStorage.clear(noteId)
        setTitle(savedDraft.title)
        setContent(savedDraft.content)
        setBackground(savedDraft.background)
        setSaveStatus('saved')
      } else {
        setSaveStatus('unsaved')
      }
      setNote(result.data.note)
      lastErrorSnapshotRef.current = null
      retryPausedRef.current = false
      return isFullySaved
    } catch (error) {
      autosaveRef.current.failSave()
      const hasPendingChanges = autosaveRef.current.hasPendingChanges
      if (!isBrowserOnline()) {
        if (autosaveRef.current.currentDraft) {
          noteOfflineDraftStorage.write(noteId, autosaveRef.current.currentDraft)
        }
        setSaveStatus(hasPendingChanges ? 'offline' : 'saved')
        return !hasPendingChanges
      }
      if (isPermanentSaveError(error)) {
        retryPausedRef.current = true
      }
      setSaveStatus(hasPendingChanges ? 'error' : 'saved')
      if (hasPendingChanges && lastErrorSnapshotRef.current !== attempt.snapshot) {
        showToast(error instanceof ApiError ? error.message : 'Không thể lưu ghi chú. Hệ thống sẽ thử lại.', 'error')
        lastErrorSnapshotRef.current = attempt.snapshot
      }
      if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
        void loadNote()
      }
      return !hasPendingChanges
    }
  }, [canEdit, loadNote, noteId, showToast])

  useEffect(() => {
    if (!canEdit || !noteId) return undefined
    const timer = window.setInterval(() => { void save() }, NOTE_AUTOSAVE_INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [canEdit, noteId, save])

  useEffect(() => {
    if (!canEdit || !noteId) return undefined
    const handleOffline = () => {
      if (autosaveRef.current.hasPendingChanges && autosaveRef.current.currentDraft) {
        noteOfflineDraftStorage.write(noteId, autosaveRef.current.currentDraft)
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
  }, [canEdit, noteId, save])

  useEffect(() => {
    if (!noteId || !hasLoadedNote) return undefined
    const socket = createNotesSocket()

    const joinRoom = () => {
      socket.emit('notes:join', { noteId }, (ack) => {
        if (ack.success && ack.viewers) {
          setActiveViewers(ack.viewers)
        }
      })
    }

    socket.on('connect', joinRoom)
    socket.on('notes:presence-updated', (payload) => {
      if (payload.noteId === noteId) {
        setActiveViewers(payload.viewers)
      }
    })
    socket.on('notes:updated', (payload) => {
      if (payload.noteId !== noteId) return
      if (payload.updatedBy === currentUserId) return
      if (payload.note.version <= latestServerVersionRef.current) return

      latestServerVersionRef.current = payload.note.version
      const incomingDraft: NoteDraft = {
        title: payload.note.title,
        content: payload.note.content,
        background: payload.note.background,
      }
      autosaveRef.current.initialize(incomingDraft)
      noteOfflineDraftStorage.clear(noteId)
      setTitle(incomingDraft.title)
      setBackground(incomingDraft.background)
      setContent(incomingDraft.content)
      setSyncedContent(incomingDraft.content)
      setSyncedVersion(payload.note.version)
      setNote((current) => (current ? {
        ...current,
        title: payload.note.title,
        content: payload.note.content,
        background: payload.note.background,
        version: payload.note.version,
        updatedAt: payload.note.updatedAt,
      } : current))
      setSaveStatus('saved')
      showToast(t('notes.editor.syncedRemoteToast'), 'info')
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
      socket.emit('notes:leave', { noteId })
      socket.disconnect()
      setActiveViewers([])
    }
  }, [currentUserId, hasLoadedNote, isOwner, noteId, showToast, t])

  useEffect(() => {
    if (!returnAfterSave || saveStatus !== 'saved' || !returnEventId || autosaveRef.current.hasPendingChanges) return
    navigate(`/calendar?linkedEventId=${encodeURIComponent(returnEventId)}`)
  }, [navigate, returnAfterSave, returnEventId, saveStatus])

  const saveAndReturnToEvent = async () => {
    if (!returnEventId) return
    if (await save(true)) setReturnAfterSave(true)
  }

  useEffect(() => {
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!autosaveRef.current.hasPendingChanges) return
      if (noteId && autosaveRef.current.currentDraft && !isBrowserOnline()) {
        noteOfflineDraftStorage.write(noteId, autosaveRef.current.currentDraft)
      }
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [noteId])

  const requestAccess = async (requestedPermission?: NotePermission) => {
    if (!noteId || isRequestingAccess) return
    setIsRequestingAccess(true)
    try {
      const result = await notesApi.createAccessRequest(noteId, requestedPermission)
      setHasRequestedAccess(true)
      showToast(result.message ?? t('notes.access.requestedToast'), 'success')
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
        showToast(error instanceof ApiError ? error.message : 'Không thể gửi nhận xét.', 'error')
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
      showToast(error instanceof ApiError ? error.message : 'Không thể xóa nhận xét.', 'error')
    } finally {
      setDeletingCommentId(null)
    }
  }

  const uploadImage = async (file: File): Promise<NoteImageUploadResult | undefined> => {
    const validationError = validateNoteImageFile(file)
    if (validationError) {
      showToast(validationError, 'error')
      return undefined
    }
    setIsUploadingImage(true)
    try {
      const result = await notesApi.uploadImage(file)
      return result.data.image
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể tải ảnh lên.', 'error')
      return undefined
    } finally {
      setIsUploadingImage(false)
    }
  }

  const moveToTrash = async () => {
    if (!noteId || isDeleting) return
    if (note?.access.role !== 'owner') {
      showToast('Chỉ chủ sở hữu mới có thể xóa ghi chú.', 'warning')
      return
    }
    setIsDeleting(true)
    const isSaved = await save(true)
    if (!isSaved) {
      showToast('Vui lòng đợi ghi chú lưu xong rồi thử xóa lại.', 'warning')
      setIsDeleting(false)
      return
    }
    try {
      const result = await notesApi.moveToTrash(noteId)
      noteOfflineDraftStorage.clear(noteId)
      setIsDeleteDialogOpen(false)
      showToast(result.message ?? 'Đã chuyển ghi chú vào thùng rác.', 'success')
      navigate('/notes', { replace: true })
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể chuyển ghi chú vào thùng rác.', 'error')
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
      showToast(error instanceof ApiError ? error.message : 'Không thể tải danh sách thẻ.', 'error')
      setIsTagDialogOpen(false)
    } finally {
      setIsLoadingTags(false)
    }
  }

  const toggleSelectedTag = (tagId: string) => {
    setSelectedTagIds((current) => {
      if (current.includes(tagId)) return current.filter((id) => id !== tagId)
      if (current.length >= NOTE_TAG_MAX_PER_NOTE) {
        showToast(`Mỗi ghi chú chỉ được gắn tối đa ${NOTE_TAG_MAX_PER_NOTE} thẻ.`, 'warning')
        return current
      }
      return [...current, tagId]
    })
  }

  const createTag = async () => {
    if (isCreatingTag) return
    const normalizedName = tagName.trim().replace(/\s+/gu, ' ')
    if (!normalizedName) {
      setTagFieldError('Vui lòng nhập tên thẻ.')
      return
    }
    if (normalizedName.length > NOTE_TAG_NAME_MAX_LENGTH) {
      setTagFieldError(`Tên thẻ không được vượt quá ${NOTE_TAG_NAME_MAX_LENGTH} ký tự.`)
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
        return [...withoutSavedTag, savedTag].sort((left, right) => left.name.localeCompare(right.name, 'vi'))
      })
      setNoteTags((current) => current.map((tag) => tag.id === savedTag.id ? savedTag : tag))
      if (!editingTagId) {
        setSelectedTagIds((current) => current.length < NOTE_TAG_MAX_PER_NOTE ? [...current, savedTag.id] : current)
      }
      setTagName('')
      setEditingTagId(null)
      showToast(result.message ?? (editingTagId ? 'Đã cập nhật thẻ.' : 'Đã tạo và chọn thẻ.'), 'success')
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors?.name) setTagFieldError(error.fieldErrors.name)
      else showToast(error instanceof ApiError ? error.message : 'Không thể tạo thẻ.', 'error')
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
      showToast(result.message ?? 'Đã xóa thẻ.', 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể xóa thẻ.', 'error')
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
      showToast(result.message ?? 'Gắn thẻ thành công.', 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể cập nhật thẻ.', 'error')
    } finally {
      setIsSavingTags(false)
    }
  }

  const removeTag = async (tagId: string) => {
    if (!noteId) return
    try {
      const result = await notesApi.removeNoteTag(noteId, tagId)
      setNoteTags((current) => current.filter((tag) => tag.id !== tagId))
      showToast(result.message ?? 'Đã bỏ thẻ khỏi ghi chú.', 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể bỏ thẻ.', 'error')
    }
  }

  const duplicateNote = async () => {
    if (!noteId || isDuplicating) return
    setIsDuplicating(true)
    const isSaved = await save(true)
    if (!isSaved) {
      showToast('Vui lòng đợi ghi chú lưu xong rồi thử nhân bản lại.', 'warning')
      setIsDuplicating(false)
      return
    }
    try {
      const result = await notesApi.duplicateNote(noteId, language === 'EN' ? 'en' : 'vi')
      showToast(result.message ?? 'Đã nhân bản ghi chú.', 'success')
      navigate(`/notes/${result.data.note.id}`)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : 'Không thể nhân bản ghi chú.', 'error')
      setIsDuplicating(false)
    }
  }

  return {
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
    saveNow: () => save(true),
    saveAndReturnToEvent,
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
    goToNotes: () => navigate(returnEventId ? `/calendar?linkedEventId=${encodeURIComponent(returnEventId)}` : '/notes'),
  }
}
