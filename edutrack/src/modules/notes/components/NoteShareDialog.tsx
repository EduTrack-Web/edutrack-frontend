import { useState } from 'react'

import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NoteConfirmDialog } from '@/modules/notes/components/NoteConfirmDialog'
import type { NoteAccessRole, NotePermission, NoteShareUser } from '@/modules/notes/models/notes.types'
import { useNoteShareViewModel } from '@/modules/notes/viewmodels/useNoteShareViewModel'
import { GlassSelect } from '@/shared/components/GlassSelect'

export type NoteShareViewModel = ReturnType<typeof useNoteShareViewModel>

const Avatar = ({ user }: { user: NoteShareUser }) => (
  user.avatarUrl
    ? <img alt="" className="size-10 shrink-0 rounded-full object-cover" src={user.avatarUrl} />
    : <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-palette-200 text-sm font-black text-palette-900 dark:bg-white/15 dark:text-white">{user.fullName.trim().charAt(0).toUpperCase()}</span>
)

export function NoteShareDialog({ vm }: { vm: NoteShareViewModel }) {
  const { language, t } = useTranslation()
  const [approvalPermissions, setApprovalPermissions] = useState<Record<string, NotePermission>>({})
  const locale = interfaceLocale(language)
  if (!vm.noteId) return null

  const permissionLabel: Record<NotePermission, string> = {
    view: t('notes.editor.roleView'),
    comment: t('notes.editor.roleComment'),
    edit: t('notes.editor.roleEdit'),
  }

  const roleLabel: Record<NoteAccessRole, string> = {
    owner: t('notes.editor.roleOwner'),
    view: t('notes.editor.roleView'),
    comment: t('notes.editor.roleComment'),
    edit: t('notes.editor.roleEdit'),
  }

  const permissionOptions = [
    { value: 'view', label: permissionLabel.view },
    { value: 'comment', label: permissionLabel.comment },
    { value: 'edit', label: permissionLabel.edit },
  ] as const

  const collaboratorIds = new Set(vm.collaborators.map((item) => item.id))
  const pendingDescription = vm.pendingAction?.type === 'remove'
    ? t('notes.share.revokeConfirmDesc', { name: vm.pendingAction.user.fullName })
    : vm.pendingAction
      ? t('notes.share.grantConfirmDesc', {
          permission: permissionLabel[vm.pendingAction.permission].toLocaleLowerCase(locale),
          name: vm.pendingAction.user.fullName,
        })
      : ''

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-palette-900/45 p-4" role="presentation" onMouseDown={vm.close}>
      <section aria-labelledby="note-share-title" aria-modal="true" className="content-card auto-hide-scrollbar max-h-[calc(100dvh-32px)] w-full max-w-xl overflow-y-auto p-5 sm:p-6" onMouseDown={(event) => event.stopPropagation()} role="dialog">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-palette-100 text-palette-900 dark:bg-white/10 dark:text-palette-100"><NoteActionIcon name="share" /></span>
            <div>
              <h2 className="text-lg font-bold text-palette-900 dark:text-white" id="note-share-title">{t('notes.editor.shareAria')}</h2>
            </div>
          </div>
          <button aria-label={t('notes.share.closeAria')} className="grid size-9 shrink-0 place-items-center rounded-xl text-palette-900 transition hover:bg-palette-100 dark:text-white dark:hover:bg-white/10" onClick={vm.close} type="button"><NoteActionIcon name="close" /></button>
        </div>

        <div className="mt-5 rounded-2xl border border-palette-200/80 bg-white/55 p-3 dark:border-white/10 dark:bg-white/5">
          <p className="text-xs font-extrabold text-palette-900 dark:text-white">{t('notes.editor.shareLinkTitle')}</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              aria-label={t('notes.editor.shareLinkTitle')}
              className="min-h-10 min-w-0 flex-1 rounded-xl border border-palette-200/80 bg-white/80 px-3 py-2 text-xs text-slate-700 outline-none dark:border-white/15 dark:bg-[#111d33] dark:text-slate-200"
              readOnly
              type="text"
              value={vm.shareUrl}
            />
            <button
              className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              onClick={() => void vm.copyLink()}
              type="button"
            >
              {t('notes.editor.copyLink')}
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-300">
            {t('notes.editor.shareLinkHint')}
          </p>
        </div>

        {vm.isLoading ? <div className="mt-5 h-40 animate-pulse rounded-2xl bg-palette-100/70 dark:bg-white/5" /> : (
          <>
            {vm.canManageAccess && (
              <div className="mt-5 rounded-2xl border border-palette-200/80 bg-white/55 p-3 dark:border-white/10 dark:bg-white/5">
                <label className="text-xs font-extrabold text-palette-900 dark:text-white" htmlFor="note-share-search">{t('notes.share.addLabel')}</label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <div className="relative min-w-0 flex-1">
                    <NoteActionIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" name="search" />
                    <input className="min-h-10 w-full rounded-xl border border-palette-200/80 bg-white/80 py-2 pl-9 pr-3.5 text-sm text-palette-900 outline-none focus:border-palette-700 dark:border-white/15 dark:bg-[#111d33] dark:text-white" id="note-share-search" onChange={(event) => vm.updateQuery(event.target.value)} placeholder={t('notes.share.addPlaceholder')} value={vm.query} />
                  </div>
                  <GlassSelect ariaLabel={t('notes.share.permissionAria')} className="sm:min-w-36" onChange={vm.updatePermission} options={permissionOptions} value={vm.permission} />
                </div>
                {vm.query.trim().length >= 2 && (
                  <div className="mt-2 space-y-1">
                    {vm.isSearching && <p className="p-3 text-sm text-slate-500">{t('notes.share.searching')}</p>}
                    {!vm.isSearching && vm.results.length === 0 && <p className="p-3 text-sm text-slate-500">{t('notes.share.noUsers')}</p>}
                    {!vm.isSearching && vm.results.map((user) => (
                      <div className="flex items-center gap-3 rounded-xl p-2 hover:bg-palette-100/70 dark:hover:bg-white/5" key={user.id}>
                        <Avatar user={user} />
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-palette-900 dark:text-white">{user.fullName}</p><p className="truncate text-xs text-slate-500 dark:text-slate-300">@{user.username}</p></div>
                        <button className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl border border-palette-200/80 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-palette-900 transition hover:bg-palette-50 disabled:opacity-50 dark:border-white/15 dark:bg-white/10 dark:text-palette-200 dark:hover:bg-white/20" disabled={collaboratorIds.has(user.id)} onClick={() => vm.requestShare(user)} type="button">{t(collaboratorIds.has(user.id) ? 'notes.share.added' : 'notes.share.addBtn')}</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {vm.canManageAccess && vm.accessRequests.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-black uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  {t('notes.access.pendingRequestsTitle')} ({vm.accessRequests.length})
                </h3>
                <div className="mt-2 space-y-2">
                  {vm.accessRequests.map((req) => (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-palette-200/80 bg-white/70 p-2.5 dark:border-white/10 dark:bg-white/5" key={req.id}>
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <Avatar user={req.requester} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-palette-900 dark:text-white">{req.requester.fullName}</p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-300">
                            @{req.requester.username} · {permissionLabel[req.requestedPermission]}
                          </p>
                          {req.message && <p className="mt-0.5 break-words text-xs text-slate-600 dark:text-slate-300">{req.message}</p>}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <GlassSelect
                          ariaLabel={t('notes.access.grantPermissionAria')}
                          className="min-w-28 text-xs"
                          disabled={vm.respondingRequestId === req.id}
                          onChange={(nextPerm) =>
                            setApprovalPermissions((current) => ({ ...current, [req.id]: nextPerm }))
                          }
                          options={permissionOptions}
                          value={approvalPermissions[req.id] ?? req.requestedPermission}
                        />
                        <button
                          className="inline-flex min-h-9 items-center justify-center rounded-xl bg-palette-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
                          disabled={vm.respondingRequestId === req.id}
                          onClick={() =>
                            void vm.respondAccessRequest(
                              req.id,
                              'approved',
                              approvalPermissions[req.id] ?? req.requestedPermission,
                            )
                          }
                          type="button"
                        >
                          {t('notes.access.approve')}
                        </button>
                        <button
                          className="inline-flex min-h-9 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
                          disabled={vm.respondingRequestId === req.id}
                          onClick={() => void vm.respondAccessRequest(req.id, 'rejected')}
                          type="button"
                        >
                          {t('notes.access.reject')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5">
              <h3 className="text-xs font-black uppercase tracking-wide text-slate-500 dark:text-slate-300">{t('notes.share.peopleWithAccess')}</h3>
              {vm.owner && (
                <div className="mt-2 flex items-center gap-3 rounded-xl p-2">
                  <Avatar user={vm.owner} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-palette-900 dark:text-white">{vm.owner.fullName}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-300">@{vm.owner.username}</p>
                  </div>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-300">{t('notes.editor.roleOwner')}</span>
                </div>
              )}
              {!vm.canManageAccess && (
                <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-palette-200/70 bg-white/50 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">{t('notes.editor.yourRole')}</span>
                  <span className="font-bold text-palette-900 dark:text-white">{roleLabel[vm.currentRole]}</span>
                </div>
              )}
              {vm.canManageAccess && (
                <div className="space-y-1">
                  {vm.collaborators.map((user) => (
                    <div className="flex flex-wrap items-center gap-3 rounded-xl p-2 hover:bg-palette-100/60 dark:hover:bg-white/5" key={user.id}>
                      <Avatar user={user} />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-palette-900 dark:text-white">{user.fullName}{user.isCurrentUser ? t('notes.share.youSuffix') : ''}</p><p className="truncate text-xs text-slate-500 dark:text-slate-300">@{user.username}</p></div>
                      <GlassSelect ariaLabel={t('notes.share.userPermissionAria', { name: user.fullName })} className="min-w-32 text-xs" disabled={user.isCurrentUser} onChange={(permission) => vm.requestPermissionChange(user, permission)} options={permissionOptions} value={user.permission} />
                      <button aria-label={t('notes.share.revokeUserAria', { name: user.fullName })} className="grid size-11 place-items-center rounded-full text-red-600 transition hover:bg-red-50 disabled:opacity-40 dark:text-red-300 dark:hover:bg-red-950/30" disabled={user.isCurrentUser} onClick={() => vm.requestRemove(user)} type="button"><NoteActionIcon name="trash" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      {vm.pendingAction && (
        <NoteConfirmDialog confirmLabel={t(vm.pendingAction.type === 'remove' ? 'notes.share.revokeBtn' : 'notes.share.grantBtn')} description={pendingDescription} icon={<NoteActionIcon name={vm.pendingAction.type === 'remove' ? 'trash' : 'share'} />} isBusy={vm.isSaving} onCancel={vm.cancelPendingAction} onConfirm={() => void vm.confirmAction()} title={t(vm.pendingAction.type === 'remove' ? 'notes.share.revokeTitle' : 'notes.share.grantTitle')} />
      )}
    </div>
  )
}
