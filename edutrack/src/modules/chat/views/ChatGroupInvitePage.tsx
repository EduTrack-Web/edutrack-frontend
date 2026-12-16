import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { useChatGroupInviteViewModel } from '@/modules/chat/viewmodels/useChatGroupInviteViewModel'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { formatAvatarUrl } from '@/shared/api/httpClient'

export function ChatGroupInvitePage() {
  const { t } = useTranslation()
  const vm = useChatGroupInviteViewModel()
  if (vm.isLoading) return <div className="content-card mx-auto h-72 max-w-xl animate-pulse" aria-label={t('chat.invitePage.checkingAria')} />
  if (vm.loadError || !vm.preview) return (
    <section className="content-card mx-auto max-w-xl p-6 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-300">!</span>
      <h1 className="mt-4 text-xl font-black text-[#052659] dark:text-white">{t('chat.invitePage.invalidTitle')}</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{vm.loadError}</p>
      <div className="mt-5 flex justify-center gap-2.5"><button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10" onClick={vm.goToChat} type="button">{t('chat.invitePage.goToChat')}</button><button className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100" onClick={() => void vm.retry()} type="button">{t('chat.common.retry')}</button></div>
    </section>
  )

  const { group, alreadyMember, invitedDirectly, requireJoinApproval, joinQuestions, hasPendingJoinRequest } = vm.preview
  const avatarUrl = formatAvatarUrl(group.avatarUrl)
  const needsApproval = requireJoinApproval && !alreadyMember && !invitedDirectly

  return (
    <section className="content-card mx-auto max-w-xl p-5 text-center sm:p-8">
      {avatarUrl
        ? <img alt={group.name} className="mx-auto size-16 rounded-full object-cover" src={avatarUrl} />
        : <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-palette-100 text-palette-900 dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon className="size-7" name="group" /></span>}
      <p className="mt-4 text-xs font-bold text-palette-900 dark:text-palette-200">{t('chat.invitePage.badge')}</p>
      <h1 className="mt-1 break-words text-2xl font-black text-[#052659] dark:text-white">{group.name}</h1>
      {group.description && <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-white/70">{group.description}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 text-left">
        <div className="rounded-xl bg-palette-50/80 p-3 dark:bg-[#111d33]">
          <p className="text-xs text-slate-500 dark:text-white/60">{t('chat.invitePage.membersLabel')}</p>
          <p className="mt-1 font-extrabold text-[#052659] dark:text-white">{group.memberCount}</p>
        </div>
        <div className="rounded-xl bg-palette-50/80 p-3 dark:bg-[#111d33]">
          <p className="text-xs text-slate-500 dark:text-white/60">{t('chat.invitePage.historyLabel')}</p>
          <p className="mt-1 font-extrabold text-[#052659] dark:text-white">{group.historyVisibility === 'all' ? t('chat.groupPanel.historyAll') : t('chat.groupPanel.historyFromJoin')}</p>
        </div>
      </div>

      {invitedDirectly && !alreadyMember && (
        <p className="mt-4 text-sm font-semibold text-palette-900 dark:text-palette-200">
          {t('chat.invitePage.directInviteNotice')}
        </p>
      )}

      {needsApproval && hasPendingJoinRequest ? (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
          {t('chat.invitePage.pendingApprovalNotice')}
        </div>
      ) : needsApproval ? (
        <div className="mt-5 space-y-3 text-left">
          <p className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 dark:bg-[#111d33] dark:text-white/80">
            {t('chat.invitePage.approvalNotice')}
          </p>
          {joinQuestions.map((question, index) => (
            <div key={question}>
              <label className="block text-xs font-bold text-[#052659] dark:text-white" htmlFor={`join-q-${index}`}>
                {index + 1}. {question}
              </label>
              <textarea
                className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-palette-900 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:focus:border-palette-500"
                id={`join-q-${index}`}
                maxLength={500}
                onChange={(event) => vm.setAnswer(question, event.target.value)}
                placeholder={t('chat.invitePage.answerPlaceholder')}
                rows={2}
                value={vm.answers[question] ?? ''}
              />
            </div>
          ))}
          {vm.answerError && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-300">{vm.answerError}</p>
          )}
        </div>
      ) : null}

      {!hasPendingJoinRequest && (
        <button className="mt-6 inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100" disabled={vm.isJoining} onClick={() => void vm.join()} type="button">
          {vm.isJoining
            ? t('chat.common.sending')
            : alreadyMember
              ? t('chat.invitePage.openGroup')
              : needsApproval
                ? t('chat.invitePage.sendJoinRequest')
                : t('chat.invitePage.joinGroup')}
        </button>
      )}
    </section>
  )
}
