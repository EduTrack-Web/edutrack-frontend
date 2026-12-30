import { useEffect } from 'react'

import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import { NoteUserAvatar } from '@/modules/notes/components/NoteUserAvatar'
import type { LinkedCalendarEvent, NoteEventSharePermission, NotePermission, NoteShareUser } from '@/modules/notes/models/notes.types'
import type { NoteFolderShare } from '@/modules/notes/viewmodels/useNoteFolderShare'
import { ThemeSelect } from '@/shared/components/ThemeSelect'

const PANEL = 'rounded-2xl border border-palette-200/80 bg-white/55 p-3 dark:border-white/10 dark:bg-white/5'
const INPUT = 'min-h-10 w-full min-w-0 flex-1 rounded-xl border border-palette-200/80 bg-white/80 px-3.5 py-2 text-sm text-palette-900 outline-none focus:border-palette-700 dark:border-white/15 dark:bg-[#111d33] dark:text-white'
const SMALL_BUTTON = 'inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-palette-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-palette-900 transition enabled:hover:bg-palette-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-palette-200 dark:enabled:hover:bg-white/20'
const REMOVE_BUTTON = 'grid size-10 shrink-0 place-items-center rounded-full text-red-600 transition hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/30'

function PersonLine({ user }: { user: NoteShareUser }) {
  return (
    <>
      <NoteUserAvatar user={user} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-extrabold text-palette-900 dark:text-white">{user.fullName}</p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-300">@{user.username}</p>
      </div>
    </>
  )
}

export function NoteFolderShareDialog({ vm }: { vm: NoteFolderShare }) {
  const { language, t } = useTranslation()
  const { folder, sharing, confirm, close, cancelConfirm } = vm

  useEffect(() => {
    if (!folder) return undefined
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (confirm) cancelConfirm()
      else close()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [cancelConfirm, close, confirm, folder])

  if (!folder) return null

  const permissionOptions: { value: NotePermission; label: string }[] = [
    { value: 'view', label: t('notes.editor.roleView') },
    { value: 'comment', label: t('notes.editor.roleComment') },
    { value: 'edit', label: t('notes.editor.roleEdit') },
  ]
  const eventPermissionOptions: { value: NoteEventSharePermission; label: string }[] = [
    { value: 'none', label: t('notes.events.permNone') },
    ...permissionOptions,
  ]
  const formatDate = (event: LinkedCalendarEvent) => new Intl.DateTimeFormat(interfaceLocale(language), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(event.startDate))
  const sharedUserIds = new Set(sharing?.collaborators.map((user) => user.id))
  const linkedEventIds = new Set(sharing?.events.map((event) => event.id))
  const isSearching = vm.query.trim().length >= 2

  return (
    <div className="fixed inset-0 z-50 grid grid-cols-1 place-items-center bg-palette-900/45 p-4" onMouseDown={close} role="presentation">
      <section aria-labelledby="folder-share-title" aria-modal="true" className="content-card auto-hide-scrollbar max-h-[calc(100dvh-32px)] w-full max-w-xl space-y-4 overflow-y-auto p-5 sm:p-6" onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold break-words text-palette-900 dark:text-white" id="folder-share-title">{t('notes.folderShare.title', { name: folder.name })}</h2>
            <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{t('notes.folderShare.hint')}</p>
          </div>
          <button aria-label={t('notes.share.closeAria')} className="grid size-9 shrink-0 place-items-center rounded-xl text-palette-900 transition hover:bg-palette-100 dark:text-white dark:hover:bg-white/10" onClick={close} type="button"><NoteActionIcon name="close" /></button>
        </div>

        {!sharing ? <div className="h-40 animate-pulse rounded-2xl bg-palette-100/70 dark:bg-white/5" /> : (
          <>
            {sharing.inheritedFrom.length > 0 && (
              <p className="rounded-xl bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                {t('notes.folderShare.inherited', { names: sharing.inheritedFrom.map((parent) => `“${parent.name}”`).join(', ') })}
              </p>
            )}

            <div className={PANEL}>
              <h3 className="text-xs font-extrabold text-palette-900 dark:text-white">{t('notes.folderShare.people')}</h3>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input aria-label={t('notes.share.addLabel')} className={INPUT} maxLength={100} onChange={(event) => vm.updateQuery(event.target.value)} placeholder={t('notes.share.addLabel')} value={vm.query} />
                <ThemeSelect ariaLabel={t('notes.share.permissionAria')} className="min-h-10 !rounded-xl" onChange={vm.setPermission} options={permissionOptions} value={vm.permission} />
              </div>
              {isSearching && (
                <div aria-live="polite" className="mt-2 space-y-1">
                  {!vm.users && <p className="p-2 text-sm text-slate-500 dark:text-slate-300">{t('notes.share.searching')}</p>}
                  {vm.users?.length === 0 && <p className="p-2 text-sm text-slate-500 dark:text-slate-300">{t('notes.share.noUsers')}</p>}
                  {vm.users?.map((user) => (
                    <div className="flex items-center gap-3 rounded-xl p-2" key={user.id}>
                      <PersonLine user={user} />
                      <button className={SMALL_BUTTON} disabled={sharedUserIds.has(user.id)} onClick={() => vm.requestConfirm({ type: 'share', user, permission: vm.permission })} type="button">{t(sharedUserIds.has(user.id) ? 'notes.share.added' : 'notes.share.addBtn')}</button>
                    </div>
                  ))}
                </div>
              )}
              <ul aria-label={t('notes.share.peopleWithAccess')} className="mt-2 space-y-1">
                {sharing.collaborators.map((user) => (
                  <li className="flex flex-wrap items-center gap-2 rounded-xl p-2" key={user.id}>
                    <PersonLine user={user} />
                    <ThemeSelect ariaLabel={t('notes.share.userPermissionAria', { name: user.fullName })} className="min-h-9 !rounded-xl" onChange={(permission) => vm.requestConfirm({ type: 'share', user, permission })} options={permissionOptions} value={user.permission} />
                    <button aria-label={t('notes.share.revokeUserAria', { name: user.fullName })} className={REMOVE_BUTTON} onClick={() => vm.requestConfirm({ type: 'revoke', user })} type="button"><NoteActionIcon name="trash" /></button>
                  </li>
                ))}
              </ul>
              {sharing.collaborators.length === 0 && !isSearching && <p className="mt-2 text-xs text-slate-500 dark:text-slate-300">{t('notes.folderShare.noPeople')}</p>}
            </div>

            <div className={PANEL}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-palette-900 dark:text-white">{t('notes.folderShare.events')}</h3>
                <button aria-expanded={vm.isEventPickerOpen} className={SMALL_BUTTON} onClick={vm.toggleEventPicker} type="button">{t(vm.isEventPickerOpen ? 'notes.confirm.cancel' : 'notes.folderShare.linkEvent')}</button>
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">{t('notes.folderShare.eventsHint')}</p>
              {vm.isEventPickerOpen && (
                <div className="mt-2">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input aria-label={t('notes.folderShare.searchEvents')} autoFocus className={INPUT} maxLength={120} onChange={(event) => vm.updateEventQuery(event.target.value)} placeholder={t('notes.folderShare.searchEvents')} value={vm.eventQuery} />
                    <ThemeSelect ariaLabel={t('notes.folderShare.eventPermissionAria')} className="min-h-10 !rounded-xl" onChange={vm.setEventPermission} options={eventPermissionOptions} value={vm.eventPermission} />
                  </div>
                  <div aria-live="polite" className="mt-2 space-y-1">
                    {!vm.events && <p className="p-2 text-sm text-slate-500 dark:text-slate-300">{t('notes.share.searching')}</p>}
                    {vm.events?.length === 0 && <p className="p-2 text-sm text-slate-500 dark:text-slate-300">{t('notes.folderShare.noEvents')}</p>}
                    {vm.events?.map((event) => (
                      <div className="flex items-center gap-3 rounded-xl p-2" key={event.id}>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-palette-900 dark:text-white">{event.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-300">{formatDate(event)}</p>
                        </div>
                        <button className={SMALL_BUTTON} disabled={vm.isSaving || linkedEventIds.has(event.id)} onClick={() => void vm.linkEvent(event)} type="button">{t(linkedEventIds.has(event.id) ? 'notes.folderShare.linked' : 'notes.folderShare.link')}</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <ul aria-label={t('notes.folderShare.events')} className="mt-2 space-y-1">
                {sharing.events.map((event) => (
                  <li className="flex flex-wrap items-center gap-2 rounded-xl p-2" key={event.id}>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-palette-900 dark:text-white">{event.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-300">{formatDate(event)}</p>
                    </div>
                    <ThemeSelect ariaLabel={t('notes.folderShare.oneEventPermissionAria', { title: event.title })} className="min-h-9 !rounded-xl" onChange={(next) => void vm.changeEventPermission(event, next)} options={eventPermissionOptions} value={event.eventPermission} />
                    <button aria-label={t('notes.folderShare.unlinkAria', { title: event.title })} className={REMOVE_BUTTON} onClick={() => vm.requestConfirm({ type: 'unlink', event })} type="button"><NoteActionIcon name="trash" /></button>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </section>

      {confirm && (
        <NoteConfirmDialog
          confirmLabel={t(confirm.type === 'share' ? 'notes.share.grantBtn' : confirm.type === 'revoke' ? 'notes.share.revokeBtn' : 'notes.folderShare.unlink')}
          description={confirm.type === 'share'
            ? t(confirm.permission === 'edit' ? 'notes.folderShare.confirmEdit' : 'notes.folderShare.confirmShare', { name: confirm.user.fullName })
            : confirm.type === 'revoke'
              ? t('notes.folderShare.confirmRevoke', { name: confirm.user.fullName })
              : t('notes.folderShare.confirmUnlink', { title: confirm.event.title })}
          icon={<NoteActionIcon name={confirm.type === 'share' ? 'share' : 'trash'} />}
          isBusy={vm.isSaving}
          onCancel={cancelConfirm}
          onConfirm={() => void vm.confirmAction()}
          title={t(confirm.type === 'share' ? 'notes.share.grantTitle' : confirm.type === 'revoke' ? 'notes.share.revokeTitle' : 'notes.folderShare.unlinkTitle')}
        />
      )}
    </div>
  )
}
