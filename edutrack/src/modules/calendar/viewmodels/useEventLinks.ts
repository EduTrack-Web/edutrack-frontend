import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  buildDisplayLinkedNotes,
  draftNeedsScope,
  EMPTY_LINKED_NOTES_DRAFT,
  hasPendingLinkedNoteDraftChanges,
  stageAddCandidatesToDraft,
  stagePermissionInDraft,
  stageRemoveFromDraft,
  undoRemovalInDraft,
  type LinkedNotesDraftState,
} from '@/modules/calendar/models/linkedNotesDraft'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type {
  LinkedNote,
  NoteEventSharePermission,
  NoteLinkScope,
  NoteLinkTarget,
} from '@/modules/notes/models/notes.types'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

export interface EventLinkOptions {
  staged?: boolean
  occurrence?: string | undefined
  isFirstOccurrence?: boolean | undefined
  copyFromEventId?: string | undefined
  copyFromOccurrence?: string | undefined
}

export interface CommitLinksOptions {
  scope?: NoteLinkScope | undefined
  isBeforeSave?: boolean
}

export interface EventLinkSource {
  list: (eventId: string, occurrence?: string) => Promise<{ links: LinkedNote[]; canScope: boolean }>
  link: (
    id: string,
    eventId: string,
    permission: NoteEventSharePermission,
    target?: NoteLinkTarget,
  ) => Promise<NoteEventSharePermission | undefined>
  unlink: (id: string, eventId: string, target?: NoteLinkTarget) => Promise<unknown>
  updatePermission: (id: string, eventId: string, permission: NoteEventSharePermission) => Promise<unknown>
  canCopy: (link: LinkedNote) => boolean
}

export function useEventLinks(eventId: string, source: EventLinkSource, options: EventLinkOptions) {
  const staged = Boolean(options.staged)
  const { copyFromEventId, copyFromOccurrence, occurrence } = options
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [result, setResult] = useState<{ key: string; links: LinkedNote[]; canScope: boolean; error: boolean } | null>(null)
  const [draftEventKey, setDraftEventKey] = useState(eventId)
  const [draft, setDraft] = useState<LinkedNotesDraftState>(EMPTY_LINKED_NOTES_DRAFT)
  const resultKey = `${eventId}|${occurrence ?? ''}`

  if (draftEventKey !== eventId) {
    setDraftEventKey(eventId)
    setDraft(EMPTY_LINKED_NOTES_DRAFT)
  }

  const load = useCallback(() => {
    if (!eventId) return () => undefined
    let active = true
    void source.list(eventId, occurrence)
      .then((loaded) => { if (active) setResult({ key: resultKey, ...loaded, error: false }) })
      .catch(() => { if (active) setResult({ key: resultKey, links: [], canScope: false, error: true }) })
    return () => { active = false }
  }, [eventId, occurrence, resultKey, source])

  useEffect(() => load(), [load])

  useEffect(() => {
    if (!staged || !copyFromEventId) return
    let active = true
    void source.list(copyFromEventId, copyFromOccurrence)
      .then(({ links }) => {
        if (active) setDraft((prev) => ({ ...prev, stagedAdds: links.filter(source.canCopy).map(withoutOccurrences) }))
      })
      .catch(() => {})
    return () => {
      active = false
      setDraft(EMPTY_LINKED_NOTES_DRAFT)
    }
  }, [copyFromEventId, copyFromOccurrence, source, staged])

  const isLoaded = result?.key === resultKey
  const saved = useMemo(() => (eventId && isLoaded ? result.links : []), [eventId, isLoaded, result])
  const rows = useMemo(() => buildDisplayLinkedNotes(saved, draft), [draft, saved])
  const canScope = Boolean(eventId && occurrence && isLoaded && result.canScope)
  const takenIds = useMemo(
    () => new Set(rows
      .filter((row) => row.isPendingAdd || (!row.isPendingRemoval && !(canScope && row.occurrences?.length)))
      .map((row) => row.id)),
    [canScope, rows],
  )
  const hasPendingChanges = hasPendingLinkedNoteDraftChanges(draft)

  const stageAdds = (links: readonly LinkedNote[], permission: NoteEventSharePermission) =>
    setDraft((prev) => stageAddCandidatesToDraft(prev, saved, links, permission))

  const stageRemove = (id: string) => setDraft((prev) => stageRemoveFromDraft(prev, id))

  const undoRemove = (id: string) => setDraft((prev) => undoRemovalInDraft(prev, id))

  const changePermission = async (id: string, permission: NoteEventSharePermission) => {
    if (staged) {
      setDraft((prev) => stagePermissionInDraft(prev, saved, id, permission))
      return
    }
    if (!eventId) return
    try {
      await source.updatePermission(id, eventId, permission)
      load()
      showToast(t('notes.events.permissionUpdated'), 'success')
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.events.loadError'), 'error')
    }
  }

  const targetOf = (scope: NoteLinkScope | undefined): NoteLinkTarget | undefined =>
    canScope && scope && occurrence ? { scope, occurrence } : undefined

  const commitChanges = async (
    targetEventId: string,
    { scope, isBeforeSave = false }: CommitLinksOptions = {},
  ): Promise<boolean> => {
    if (!staged || !hasPendingChanges) return true
    const target = targetOf(scope)
    const failedRemovals: string[] = []
    for (const id of draft.stagedRemovalIds) {
      try {
        await source.unlink(id, targetEventId, target)
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) failedRemovals.push(id)
      }
    }

    const skippedIds = new Set([...draft.stagedRemovalIds, ...draft.stagedAdds.map((item) => item.id)])
    const failedPermissions: Record<string, NoteEventSharePermission> = {}
    for (const [id, permission] of Object.entries(draft.stagedPermissions)) {
      if (skippedIds.has(id)) continue
      try {
        await source.updatePermission(id, targetEventId, permission)
      } catch {
        failedPermissions[id] = permission
      }
    }

    const failedAdds: LinkedNote[] = []
    for (const link of draft.stagedAdds) {
      const permission = draft.stagedPermissions[link.id] ?? link.eventPermission ?? 'view'
      try {
        const applied = await source.link(link.id, targetEventId, permission, target)
        if (applied && applied !== permission && link.canManageEventPermission) {
          await source.updatePermission(link.id, targetEventId, permission)
        }
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 409)) failedAdds.push(link)
      }
    }

    setDraft({
      stagedRemovalIds: failedRemovals,
      stagedPermissions: failedPermissions,
      stagedAdds: failedAdds,
    })
    if (targetEventId === eventId) load()
    const isDone = failedRemovals.length + failedAdds.length + Object.keys(failedPermissions).length === 0
    if (!isDone) showToast(t(isBeforeSave ? 'notes.events.linkBeforeSaveError' : 'notes.events.partialLinkError'), 'error')
    return isDone
  }

  const removeNow = async (id: string, scope?: NoteLinkScope): Promise<void> => {
    await source.unlink(id, eventId, targetOf(scope))
    load()
  }

  return {
    rows,
    takenIds,
    staged,
    canScope,
    needsScope: canScope && draftNeedsScope(draft, saved),
    occurrence: canScope ? occurrence : undefined,
    isFirstOccurrence: Boolean(options.isFirstOccurrence),
    isLoading: Boolean(eventId) && !isLoaded,
    hasError: Boolean(eventId) && isLoaded && result.error,
    retry: load,
    hasPendingChanges,
    stageAdds,
    stageRemove,
    undoRemove,
    removeNow,
    changePermission,
    commitChanges,
    resetDraft: () => setDraft(EMPTY_LINKED_NOTES_DRAFT),
  }
}

const withoutOccurrences = (link: LinkedNote): LinkedNote => {
  const copy = { ...link }
  delete copy.occurrences
  return copy
}
