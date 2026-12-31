import { useId, type ReactNode } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteMasonry } from '@/modules/notes/components/NoteMasonry'
import type { LimitedNoteTagGroup } from '@/modules/notes/models/noteOrganizer'
import type { NoteListItem } from '@/modules/notes/models/notes.types'
import { getTagTextColor } from '@/modules/notes/models/tagColor'
import type { NoteTagGroupsState } from '@/modules/notes/viewmodels/useNoteTagGroups'

interface NoteTagGroupsProps {
  state: NoteTagGroupsState
  columnCount: number
  cardHeights: Readonly<Record<string, number>>
  renderCard: (note: NoteListItem) => ReactNode
}

const textButton = 'min-h-9 rounded-xl px-2.5 text-sm font-semibold text-palette-700 transition hover:bg-palette-100/70 dark:text-palette-200 dark:hover:bg-white/10'

function NoteTagSection({ group, state, columnCount, cardHeights, renderCard }: NoteTagGroupsProps & { group: LimitedNoteTagGroup }) {
  const { t } = useTranslation()
  const bodyId = useId()
  const name = group.tags.map((tag) => tag.name).join(' + ') || t('notes.tagView.untagged')
  const heading = (
    <span className="flex min-w-0 flex-wrap items-center gap-1.5">
      {group.tags.length === 0 ? <span>{name}</span> : group.tags.map((tag, index) => (
        <span className="inline-flex max-w-full min-w-0 items-center gap-1.5" key={tag.id}>
          {index > 0 && <span aria-hidden="true">+</span>}
          <span className="max-w-48 truncate rounded-full px-2.5 py-1 text-xs" style={{ backgroundColor: tag.color, color: getTagTextColor(tag.color) }} title={tag.name}>{tag.name}</span>
        </span>
      ))}
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-300">({group.notes.length})</span>
    </span>
  )
  return (
    <section aria-label={t('notes.tagView.groupAria', { name, count: group.notes.length })} className="min-w-0">
      <h2 className="text-sm font-extrabold text-palette-900 dark:text-white">
        {state.canCollapse ? (
          <button
            aria-controls={bodyId}
            aria-expanded={!group.isCollapsed}
            className="flex min-h-10 w-full items-center gap-1.5 rounded-xl text-left transition hover:bg-palette-100/60 dark:hover:bg-white/5"
            onClick={() => state.toggleGroup(group.key)}
            type="button"
          >
            <NoteActionIcon className={`size-4.5 shrink-0 text-slate-500 transition-transform dark:text-slate-300 ${group.isCollapsed ? '' : 'rotate-90'}`} name="chevronRight" />
            {heading}
          </button>
        ) : <span className="flex min-h-10 items-center">{heading}</span>}
      </h2>
      <div className="pt-1" hidden={group.isCollapsed} id={bodyId}>
        {!group.isCollapsed && (
          <>
            <NoteMasonry cardHeights={cardHeights} columnCount={columnCount} notes={group.shownNotes} renderCard={renderCard} />
            {(group.hiddenCount > 0 || group.isFullyShown) && (
              <div className="mt-1.5 flex justify-center">
                <button className={textButton} onClick={() => state.toggleShowAll(group.key)} type="button">
                  {group.hiddenCount > 0 ? t('notes.tagView.showMore', { count: group.hiddenCount }) : t('notes.tagView.showLess')}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}

export function NoteTagGroups(props: NoteTagGroupsProps) {
  const { t } = useTranslation()
  const { state } = props
  return (
    <div className="mt-2 space-y-2">
      {state.canCollapse && state.items.length > 1 && (
        <div className="flex justify-end">
          <button className={textButton} onClick={state.toggleAllGroups} type="button">
            {t(state.isAllCollapsed ? 'notes.tagView.expandAll' : 'notes.tagView.collapseAll')}
          </button>
        </div>
      )}
      {state.items.map((group) => <NoteTagSection {...props} group={group} key={group.key || 'untagged'} />)}
    </div>
  )
}
