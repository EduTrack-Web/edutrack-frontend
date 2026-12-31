import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NoteEventSharePermission } from '@/modules/notes/models/notes.types'

const PERMISSION_KEYS = {
  none: 'notes.events.permNone',
  view: 'notes.events.permView',
  comment: 'notes.events.permComment',
  edit: 'notes.events.permEdit',
} as const

export function usePermissionOptions() {
  const { t } = useTranslation()
  return (Object.keys(PERMISSION_KEYS) as NoteEventSharePermission[]).map((value) => ({ value, label: t(PERMISSION_KEYS[value]) }))
}
