import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import type { NoteTagGroup } from '@/modules/notes/models/noteOrganizer'
import type { NoteListItem } from '@/modules/notes/models/notes.types'
import { getTagTextColor } from '@/modules/notes/models/tagColor'

interface NoteTagGroupsProps {
  groups: NoteTagGroup[]
  renderCard: (note: NoteListItem) => ReactNode
}

const arrowButton = 'grid size-9 place-items-center rounded-xl border border-slate-300/80 bg-white/80 text-palette-900 transition enabled:hover:bg-slate-100 disabled:opacity-35 dark:border-white/15 dark:bg-white/5 dark:text-palette-200 dark:enabled:hover:bg-white/10'

function NoteTagRow({ group, renderCard }: { group: NoteTagGroup; renderCard: NoteTagGroupsProps['renderCard'] }) {
  const { t } = useTranslation()
  const rowRef = useRef<HTMLDivElement>(null)
  const [scroll, setScroll] = useState({ canGoLeft: false, canGoRight: false })
  const name = group.tags.map((tag) => tag.name).join(' + ') || t('notes.tagView.untagged')

  const updateScroll = useCallback(() => {
    const row = rowRef.current
    if (!row) return
    const canGoLeft = row.scrollLeft > 4
    const canGoRight = row.scrollLeft + row.clientWidth < row.scrollWidth - 4
    setScroll((current) => (
      current.canGoLeft === canGoLeft && current.canGoRight === canGoRight ? current : { canGoLeft, canGoRight }
    ))
  }, [])

  useEffect(() => {
    const row = rowRef.current
    if (!row) return undefined
    const frame = window.requestAnimationFrame(updateScroll)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateScroll)
    observer?.observe(row)
    return () => { window.cancelAnimationFrame(frame); observer?.disconnect() }
  }, [group.notes.length, updateScroll])

  const move = (direction: 1 | -1) => {
    const row = rowRef.current
    row?.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <section aria-label={t('notes.tagView.groupAria', { name, count: group.notes.length })} className="min-w-0">
      <div className="flex min-h-9 items-center justify-between gap-2">
        <h2 className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-extrabold text-palette-900 dark:text-white">
          {group.tags.length === 0 ? <span>{name}</span> : group.tags.map((tag, index) => (
            <span className="inline-flex max-w-full min-w-0 items-center gap-1.5" key={tag.id}>
              {index > 0 && <span aria-hidden="true">+</span>}
              <span className="max-w-48 truncate rounded-full px-2.5 py-1 text-xs" style={{ backgroundColor: tag.color, color: getTagTextColor(tag.color) }} title={tag.name}>{tag.name}</span>
            </span>
          ))}
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">({group.notes.length})</span>
        </h2>
        {(scroll.canGoLeft || scroll.canGoRight) && (
          <div className="hidden shrink-0 gap-1.5 sm:flex">
            <button aria-label={t('notes.tagView.scrollLeft', { name })} className={arrowButton} disabled={!scroll.canGoLeft} onClick={() => move(-1)} type="button"><NoteActionIcon name="chevronLeft" /></button>
            <button aria-label={t('notes.tagView.scrollRight', { name })} className={arrowButton} disabled={!scroll.canGoRight} onClick={() => move(1)} type="button"><NoteActionIcon name="chevronRight" /></button>
          </div>
        )}
      </div>
      <div className="auto-hide-scrollbar -mx-1 mt-1.5 flex gap-2.5 overflow-x-auto overscroll-x-contain px-1 pt-1 pb-3" data-testid="note-tag-row" onScroll={updateScroll} ref={rowRef}>
        {group.notes.map((note) => (
          <div className="flex w-[min(15rem,72vw)] shrink-0" key={note.id}>{renderCard(note)}</div>
        ))}
      </div>
    </section>
  )
}

export function NoteTagGroups({ groups, renderCard }: NoteTagGroupsProps) {
  return (
    <div className="mt-3.5 space-y-3">
      {groups.map((group) => <NoteTagRow group={group} key={group.key || 'untagged'} renderCard={renderCard} />)}
    </div>
  )
}
