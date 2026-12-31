import type { NoteShareUser } from '@/modules/notes/models/notes.types'

export function NoteUserAvatar({ user }: { user: NoteShareUser }) {
  return user.avatarUrl
    ? <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={user.avatarUrl} />
    : <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-palette-200 text-sm font-black text-palette-900 dark:bg-white/15 dark:text-white">{user.fullName.trim().charAt(0).toUpperCase()}</span>
}
