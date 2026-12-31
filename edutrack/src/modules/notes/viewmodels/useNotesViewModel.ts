import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import {
  NOTE_BULK_MAX_COUNT,
  NOTE_TAG_COLOR_OPTIONS,
  NOTE_TAG_MAX_PER_NOTE,
  NOTE_TAG_NAME_MAX_LENGTH,
} from '@/modules/notes/config/notes.config'
import type { NoteFolder, NoteListItem, NoteListView, NotePlacement, NoteSummary, NoteTag } from '@/modules/notes/models/notes.types'
import { getNotesColumnCountForWidth, sortNotesNewestFirst } from '@/modules/notes/models/noteLayout'
import {
  canTrashNote,
  childFolders,
  groupNotesByTags,
  NOTE_FOLDER_SORTS,
  notesInFolder,
  sortFolderNotes,
  sortPinnedFirst,
  type NoteFolderSort,
} from '@/modules/notes/models/noteOrganizer'
import { rememberNoteListSearch } from '@/modules/notes/services/noteListLocation'
import { notesApi } from '@/modules/notes/services/notesApi'
import { useBlankNoteGuard } from '@/modules/notes/viewmodels/useBlankNoteGuard'
import { useNoteOrganizer } from '@/modules/notes/viewmodels/useNoteOrganizer'
import { useNoteSelection } from '@/modules/notes/viewmodels/useNoteSelection'
import { useNoteTagGroups } from '@/modules/notes/viewmodels/useNoteTagGroups'
import { NOTIFICATIONS_REFRESH_EVENT } from '@/modules/notifications/services/notificationEvents'
import { useUserProfilePatch } from '@/shared/viewmodels/useUserProfilePatch'

const getInitialColumnCount = (): number => {
  if (typeof window === 'undefined') return 3
  const estimatedContentWidth = window.innerWidth >= 768 ? window.innerWidth - 292 : window.innerWidth
  return getNotesColumnCountForWidth(estimatedContentWidth)
}

interface NoteSection {
  key: string
  title?: string
  notes: NoteListItem[]
}

const isListView = (value: string | null): value is NoteListView =>
  value === 'all' || value === 'tags' || value === 'folders'

export function useNotesViewModel() {
  const navigate = useNavigate()
  const { language, t, tApi } = useTranslation()
  const locale = interfaceLocale(language)
  const { showToast } = useToast()
  const [notes, setNotes] = useState<NoteListItem[]>([])
  const [columnCount, setColumnCount] = useState(getInitialColumnCount)
  const [measuredCardHeights, setMeasuredCardHeights] = useState<Record<string, number>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [busyNoteId, setBusyNoteId] = useState<string | null>(null)
  const [noteToTrash, setNoteToTrash] = useState<NoteSummary | null>(null)
  const [bulkTrash, setBulkTrash] = useState<{ noteIds: string[]; skippedCount: number } | null>(null)
  const [isTrashingMany, setIsTrashingMany] = useState(false)
  const blankNoteGuard = useBlankNoteGuard()
  const [activeTagNoteId, setActiveTagNoteId] = useState<string | null>(null)
  const [availableTags, setAvailableTags] = useState<NoteTag[]>([])
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [isLoadingTags, setIsLoadingTags] = useState(false)
  const [isSavingTags, setIsSavingTags] = useState(false)
  const [isCreatingTag, setIsCreatingTag] = useState(false)
  const [tagName, setTagName] = useState('')
  const [tagColor, setTagColor] = useState<string>(NOTE_TAG_COLOR_OPTIONS[1])
  const [tagFieldError, setTagFieldError] = useState<string | null>(null)
  const [editingTagId, setEditingTagId] = useState<string | null>(null)
  const [tagPendingDelete, setTagPendingDelete] = useState<NoteTag | null>(null)
  const [isDeletingTag, setIsDeletingTag] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterTagIds, setFilterTagIds] = useState<string[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const searchRequestIdRef = useRef(0)
  const [searchParams, setSearchParams] = useSearchParams()
  const [canOrganize, setCanOrganize] = useState(false)
  const [savedDefaultView, setSavedDefaultView] = useState<NoteListView>('all')
  const [isSavingDefaultView, setIsSavingDefaultView] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  useUserProfilePatch((patch) => {
    setNotes(patch)
  })

  const applyPlacement = useCallback((noteId: string, placement: NotePlacement) => {
    setNotes((current) => current.map((note) => (note.id === noteId ? { ...note, ...placement } : note)))
  }, [])
  const stopSelectingRef = useRef<() => void>(() => undefined)
  const organizer = useNoteOrganizer({
    onPlacementChange: applyPlacement,
    onFolderDeleted: (folder: NoteFolder) => {
      setNotes((current) => current.map((note) => (
        note.folderId === folder.id ? { ...note, folderId: folder.parentId } : note
      )))
      setReloadToken((current) => current + 1)
    },
    onFolderMissing: () => setReloadToken((current) => current + 1),
    onNotesMoved: (skippedCount) => {
      stopSelectingRef.current()
      if (skippedCount > 0) setReloadToken((current) => current + 1)
    },
  })
  const { folders, setFolders, folderRevisionRef } = organizer

  const loadNotes = useCallback(async () => {
    const requestId = searchRequestIdRef.current + 1
    searchRequestIdRef.current = requestId
    setIsSearching(true)
    setLoadFailed(false)
    try {
      let revision: number
      let result: Awaited<ReturnType<typeof notesApi.getNotes>>
      // Danh mục vừa đổi trong lúc chờ thì câu trả lời đã cũ, phải tải lại.
      do {
        revision = folderRevisionRef.current
        result = await notesApi.getNotes(searchQuery, filterTagIds)
        if (searchRequestIdRef.current !== requestId) return
      } while (revision !== folderRevisionRef.current)
      const hasSearchKeyword = searchQuery.trim().length > 0
      setNotes(hasSearchKeyword ? result.data.notes : sortNotesNewestFirst(result.data.notes))
      setCanOrganize(Boolean(result.data.folders))
      setFolders(result.data.folders ?? [], result.data.sharedFolders)
      setSavedDefaultView(result.data.defaultView ?? 'all')
      if (result.data.invalidTagIds.length > 0) {
        setFilterTagIds((current) => current.filter((tagId) => !result.data.invalidTagIds.includes(tagId)))
        showToast(t('notes.vm.invalidFilterTags'), 'warning')
      }
    } catch (error) {
      if (searchRequestIdRef.current !== requestId) return
      setLoadFailed(true)
      showToast(error instanceof ApiError ? error.message : t('notes.vm.loadListError'), 'error')
    } finally {
      if (searchRequestIdRef.current === requestId) {
        setIsLoading(false)
        setIsSearching(false)
      }
    }
  }, [filterTagIds, folderRevisionRef, searchQuery, setFolders, showToast, t])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => { if (active) void loadNotes() }, searchQuery ? 300 : 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [loadNotes, reloadToken, searchQuery])

  const setPendingAccessRequestCount = useCallback((noteId: string, count: number) => {
    setNotes((current) => current.map((note) => (
      note.id === noteId ? { ...note, pendingAccessRequestCount: count } : note
    )))
  }, [])

  useEffect(() => {
    let active = true
    const refreshCounts = () => {
      void notesApi.getNotes(searchQuery, filterTagIds)
        .then((result) => {
          if (!active) return
          const counts = new Map(result.data.notes.map((note) => [note.id, note.pendingAccessRequestCount]))
          setNotes((current) => current.map((note) => (
            counts.has(note.id) ? { ...note, pendingAccessRequestCount: counts.get(note.id) } : note
          )))
        })
        .catch(() => undefined)
    }
    window.addEventListener(NOTIFICATIONS_REFRESH_EVENT, refreshCounts)
    return () => {
      active = false
      window.removeEventListener(NOTIFICATIONS_REFRESH_EVENT, refreshCounts)
    }
  }, [filterTagIds, searchQuery])

  useEffect(() => {
    let active = true
    void notesApi.getTags()
      .then((result) => { if (active) setAvailableTags(result.data.tags) })
      .catch((error: unknown) => {
        if (active) showToast(error instanceof ApiError ? error.message : t('notes.vm.loadTagsError'), 'error')
      })
    return () => { active = false }
  }, [showToast, t])

  const hasKeyword = searchQuery.trim().length > 0
  const hasSearchFilters = hasKeyword || filterTagIds.length > 0
  const availableViews: readonly NoteListView[] = canOrganize ? ['all', 'tags', 'folders'] : ['all', 'tags']
  const requestedView = searchParams.get('view')
  const chosenView = isListView(requestedView) ? requestedView : savedDefaultView
  const view = isLoading || availableViews.includes(chosenView) ? chosenView : 'all'
  const requestedFolderId = searchParams.get('folder')
  const currentFolderId = view === 'folders' && folders.some((folder) => folder.id === requestedFolderId)
    ? requestedFolderId
    : null
  const isBrowsingFolders = view === 'folders' && !hasSearchFilters
  const currentPermission = folders.find((folder) => folder.id === currentFolderId)?.permission
  const isReadOnlyFolder = isBrowsingFolders && Boolean(currentPermission) && currentPermission !== 'edit'
  const folderSort = NOTE_FOLDER_SORTS.find((sort) => sort === searchParams.get('sort')) ?? 'updated'

  useEffect(() => {
    const search = searchParams.toString()
    rememberNoteListSearch(search ? `?${search}` : '')
  }, [searchParams])

  const tagGroups = useMemo(
    () => (view === 'tags' ? groupNotesByTags(hasKeyword ? notes : sortPinnedFirst(notes), locale) : []),
    [hasKeyword, locale, notes, view],
  )
  const tagView = useNoteTagGroups(tagGroups, columnCount, !hasSearchFilters)
  const sections = useMemo((): NoteSection[] => {
    if (view === 'tags') return []
    if (hasKeyword) return [{ key: 'results', notes }]
    if (isBrowsingFolders) {
      return [{ key: 'folder', notes: sortFolderNotes(notesInFolder(notes, folders, currentFolderId), folderSort, locale) }]
    }
    const pinned = notes.filter((note) => note.isPinned)
    if (pinned.length === 0) return [{ key: 'others', notes }]
    const others = notes.filter((note) => !note.isPinned)
    return [
      { key: 'pinned', title: t('notes.pin.pinned'), notes: pinned },
      ...(others.length > 0 ? [{ key: 'others', title: t('notes.pin.others'), notes: others }] : []),
    ]
  }, [currentFolderId, folderSort, folders, hasKeyword, isBrowsingFolders, locale, notes, t, view])
  const visibleNotes = useMemo(
    () => (view === 'tags' ? tagView.items.flatMap((group) => group.shownNotes) : sections.flatMap((section) => section.notes)),
    [sections, tagView.items, view],
  )
  const selection = useNoteSelection(visibleNotes, `${view}/${currentFolderId ?? ''}`, canOrganize)
  const { stop: stopSelecting } = selection
  useEffect(() => { stopSelectingRef.current = stopSelecting }, [stopSelecting])
  const isCurrentFolderEmpty = isBrowsingFolders
    && sections.every((section) => section.notes.length === 0)
    && childFolders(folders, currentFolderId, locale).length === 0

  const saveDefaultView = async () => {
    if (isSavingDefaultView || view === savedDefaultView) return
    setIsSavingDefaultView(true)
    try {
      setSavedDefaultView((await notesApi.setDefaultView(view)).data.defaultView)
      showToast(t('notes.view.defaultSaved'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.view.defaultError'), 'error')
    } finally {
      setIsSavingDefaultView(false)
    }
  }

  const createNote = () => {
    const folderId = isBrowsingFolders ? currentFolderId : null
    const reportError = (error: unknown) => {
      if (error instanceof ApiError && error.code === 'NOTE_FOLDER_NOT_FOUND') setReloadToken((current) => current + 1)
      showToast(error instanceof ApiError ? error.message : t('notes.vm.createError'), 'error')
    }
    void blankNoteGuard.request({
      create: () => notesApi.createNote(folderId)
        .then((result) => navigate(`/notes/${result.data.note.id}`), reportError),
      reuse: async (noteId) => {
        try {
          if (folderId) await notesApi.updatePlacement(noteId, { folderId })
          navigate(`/notes/${noteId}`)
        } catch (error) {
          reportError(error)
        }
      },
    })
  }

  const requestTrashSelected = () => {
    const deletable = selection.selectedNotes.filter(canTrashNote)
    if (deletable.length === 0) {
      showToast(t('notes.select.trashOnlyShared'), 'warning')
      return
    }
    setBulkTrash({
      noteIds: deletable.map((note) => note.id),
      skippedCount: selection.selectedNotes.length - deletable.length,
    })
  }

  const trashSelected = async () => {
    if (!bulkTrash || isTrashingMany) return
    setIsTrashingMany(true)
    const trashedIds = new Set<string>()
    try {
      for (let start = 0; start < bulkTrash.noteIds.length; start += NOTE_BULK_MAX_COUNT) {
        const { data } = await notesApi.moveNotesToTrash(bulkTrash.noteIds.slice(start, start + NOTE_BULK_MAX_COUNT))
        for (const id of data.noteIds) trashedIds.add(id)
      }
      showToast(t('notes.select.trashedToast', { count: trashedIds.size }), 'success')
      stopSelecting()
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.trashError'), 'error')
    } finally {
      setNotes((current) => current.filter((note) => !trashedIds.has(note.id)))
      setBulkTrash(null)
      setIsTrashingMany(false)
      if (trashedIds.size < bulkTrash.noteIds.length) setReloadToken((current) => current + 1)
    }
  }

  const duplicateNote = async (noteId: string) => {
    if (busyNoteId) return
    setBusyNoteId(noteId)
    try {
      const result = await notesApi.duplicateNote(noteId, language === 'EN' ? 'en' : 'vi')
      setNotes((current) => {
        const sourceTags = current.find((note) => note.id === noteId)?.tags ?? []
        return sortNotesNewestFirst([{ ...result.data.note, tags: sourceTags }, ...current])
      })
      showToast(tApi(result.message, 'notes.vm.duplicatedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.duplicateError'), 'error')
    } finally {
      setBusyNoteId(null)
    }
  }

  const moveToTrash = async () => {
    if (!noteToTrash || busyNoteId) return
    const noteId = noteToTrash.id
    setBusyNoteId(noteId)
    try {
      const result = await notesApi.moveToTrash(noteId)
      setNotes((current) => current.filter((note) => note.id !== noteId))
      setNoteToTrash(null)
      showToast(tApi(result.message, 'notes.vm.trashedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.trashError'), 'error')
    } finally {
      setBusyNoteId(null)
    }
  }

  const openTagDialog = async (noteId: string) => {
    if (isLoadingTags) return
    setActiveTagNoteId(noteId)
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
      setSelectedTagIds(noteTagsResult.data.tags.map((tag) => tag.id))
    } catch (error) {
      setActiveTagNoteId(null)
      showToast(error instanceof ApiError ? error.message : t('notes.vm.loadTagsError'), 'error')
    } finally {
      setIsLoadingTags(false)
    }
  }

  const toggleSelectedTag = (tagId: string) => {
    if (selectedTagIds.includes(tagId)) {
      setSelectedTagIds((current) => current.filter((id) => id !== tagId))
      return
    }
    if (selectedTagIds.length >= NOTE_TAG_MAX_PER_NOTE) {
      showToast(t('notes.vm.maxTagsToast', { max: NOTE_TAG_MAX_PER_NOTE }), 'warning')
      return
    }
    setSelectedTagIds((current) => [...current, tagId])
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
      setNotes((current) => current.map((note) => ({
        ...note,
        tags: note.tags.map((tag) => tag.id === savedTag.id ? savedTag : tag),
      })))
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
      setFilterTagIds((current) => current.filter((id) => id !== tagId))
      setNotes((current) => current.map((note) => ({
        ...note,
        tags: note.tags.filter((tag) => tag.id !== tagId),
      })))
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
    if (!activeTagNoteId || isSavingTags) return
    setIsSavingTags(true)
    try {
      const result = await notesApi.setNoteTags(activeTagNoteId, selectedTagIds)
      setNotes((current) => current.map((note) => (
        note.id === activeTagNoteId ? { ...note, tags: result.data.tags } : note
      )))
      setActiveTagNoteId(null)
      showToast(tApi(result.message, 'notes.vm.tagsSavedToast'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.vm.tagsSaveError'), 'error')
    } finally {
      setIsSavingTags(false)
    }
  }

  const updateContainerWidth = useCallback((width: number) => {
    setColumnCount(getNotesColumnCountForWidth(width))
  }, [])

  const reportCardHeights = useCallback((updates: Record<string, number>) => {
    setMeasuredCardHeights((current) => {
      let changed = false
      const next = { ...current }
      for (const [noteId, rawHeight] of Object.entries(updates)) {
        const rounded = Math.round(rawHeight)
        if (!Number.isFinite(rounded) || rounded <= 0) continue
        if (Math.abs((current[noteId] ?? 0) - rounded) >= 2) {
          next[noteId] = rounded
          changed = true
        }
      }
      return changed ? next : current
    })
  }, [])

  return {
    notes,
    sections,
    tagView,
    cardHeights: measuredCardHeights,
    columnCount,
    organizer,
    canOrganize,
    view,
    availableViews,
    defaultView: canOrganize ? savedDefaultView : null,
    isSavingDefaultView,
    selectView: (nextView: NoteListView) => setSearchParams({ view: nextView }, { replace: true }),
    saveDefaultView,
    isBrowsingFolders,
    isCurrentFolderEmpty,
    currentFolderId,
    openFolder: (folderId: string | null) =>
      setSearchParams({
        view: 'folders',
        ...(folderId ? { folder: folderId } : {}),
        ...(folderSort === 'updated' ? {} : { sort: folderSort }),
      }),
    selection,
    folderSort,
    setFolderSort: (sort: NoteFolderSort) => setSearchParams((current) => {
      const next = new URLSearchParams(current)
      next.set('view', 'folders')
      if (sort === 'updated') next.delete('sort')
      else next.set('sort', sort)
      return next
    }, { replace: true }),
    folderNameOf: (note: NoteListItem) => (
      view === 'folders' && hasSearchFilters
        ? folders.find((folder) => folder.id === (note.folderId ?? note.access.sharedFolderId))?.name
        : undefined
    ),
    updateContainerWidth,
    reportCardHeights,
    setPendingAccessRequestCount,
    isLoading,
    loadFailed,
    busyNoteId,
    noteToTrash,
    activeTagNoteId,
    availableTags,
    selectedTagIds,
    isLoadingTags,
    isSavingTags,
    isCreatingTag,
    tagName,
    tagColor,
    tagFieldError,
    editingTagId,
    tagPendingDelete,
    isDeletingTag,
    searchQuery,
    filterTagIds,
    isSearching,
    hasSearchFilters,
    createNote,
    isCreateBlocked: (isLoading && view === 'folders') || isReadOnlyFolder,
    isReadOnlyFolder,
    blankNoteGuard,
    bulkTrash,
    isTrashingMany,
    requestTrashSelected,
    trashSelected,
    cancelTrashSelected: () => { if (!isTrashingMany) setBulkTrash(null) },
    duplicateNote,
    moveToTrash,
    requestMoveToTrash: (note: NoteSummary) => setNoteToTrash(note),
    cancelMoveToTrash: () => { if (!busyNoteId) setNoteToTrash(null) },
    openTagDialog,
    closeTagDialog: () => { if (!isSavingTags) setActiveTagNoteId(null) },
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
    requestDeleteTag: setTagPendingDelete,
    cancelDeleteTag: () => { if (!isDeletingTag) setTagPendingDelete(null) },
    deletePersonalTag,
    saveTags,
    updateSearchQuery: setSearchQuery,
    toggleFilterTag: (tagId: string) => setFilterTagIds((current) => (
      current.includes(tagId) ? current.filter((id) => id !== tagId) : [...current, tagId]
    )),
    clearSearchFilters: () => { setSearchQuery(''); setFilterTagIds([]) },
    clearTagFilters: () => setFilterTagIds([]),
    openTrash: () => navigate('/notes/trash'),
    openNote: (noteId: string) => navigate(`/notes/${noteId}`),
    retry: loadNotes,
  }
}

