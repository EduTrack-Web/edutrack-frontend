import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { getCollaboratorColor } from '@/modules/notes/models/collaboratorColor'
import type { NoteAccessRole, NotePresenceViewer } from '@/modules/notes/models/notes.types'
import { formatAvatarUrl } from '@/shared/api/httpClient'

interface NotePresenceAvatarsProps {
  viewers: NotePresenceViewer[]
}

const MAX_VISIBLE_AVATARS = 4

export function NotePresenceAvatars({ viewers }: NotePresenceAvatarsProps) {
  const { t } = useTranslation()
  if (viewers.length === 0) return null

  const roleLabels: Record<NoteAccessRole, string> = {
    owner: t('notes.editor.roleOwner'),
    edit: t('notes.editor.roleEdit'),
    comment: t('notes.editor.roleComment'),
    view: t('notes.editor.roleView'),
  }

  const visibleViewers = viewers.slice(0, MAX_VISIBLE_AVATARS)
  const overflowCount = viewers.length - visibleViewers.length

  return (
    <div
      aria-label={t('notes.editor.presenceLabel')}
      className="flex items-center -space-x-2"
      role="group"
    >
      {visibleViewers.map((viewer) => {
        const avatarSrc = formatAvatarUrl(viewer.avatarUrl)
        const tooltip = `${viewer.fullName} (${roleLabels[viewer.role]})`
        const ringColor = getCollaboratorColor(viewer.id)
        return (
          <span
            className="relative inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-palette-200 text-xs font-extrabold text-palette-900 shadow-xs dark:bg-palette-700 dark:text-white"
            key={viewer.id}
            style={{ borderColor: ringColor }}
            title={tooltip}
          >
            {avatarSrc ? (
              <img alt={viewer.fullName} className="size-full rounded-full object-cover" src={avatarSrc} />
            ) : (
              <span aria-hidden="true">{viewer.fullName.trim().charAt(0).toUpperCase() || '?'}</span>
            )}
          </span>
        )
      })}
      {overflowCount > 0 && (
        <span
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-white bg-palette-900 text-[11px] font-bold text-white dark:border-palette-950 dark:bg-palette-200 dark:text-palette-950"
          title={t('notes.editor.presenceMore', { count: overflowCount })}
        >
          {t('notes.editor.presenceMore', { count: overflowCount })}
        </span>
      )}
    </div>
  )
}
