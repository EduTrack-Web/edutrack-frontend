import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { useChatGroupInviteViewModel } from '@/modules/chat/viewmodels/useChatGroupInviteViewModel'
import { formatAvatarUrl } from '@/shared/api/httpClient'

export function ChatGroupInvitePage() {
  const vm = useChatGroupInviteViewModel()
  if (vm.isLoading) return <div className="content-card mx-auto h-72 max-w-xl animate-pulse" aria-label="Đang kiểm tra liên kết" />
  if (vm.loadError || !vm.preview) return (
    <section className="content-card mx-auto max-w-xl p-6 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-300">!</span>
      <h1 className="mt-4 text-xl font-black text-[#052659] dark:text-white">Không thể sử dụng liên kết</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{vm.loadError}</p>
      <div className="mt-5 flex justify-center gap-3"><button className="secondary-button" onClick={vm.goToChat} type="button">Về trang nhóm</button><button className="primary-button" onClick={() => void vm.retry()} type="button">Thử lại</button></div>
    </section>
  )

  const { group, alreadyMember, invitedDirectly, requireJoinApproval, joinQuestions, hasPendingJoinRequest } = vm.preview
  const avatarUrl = formatAvatarUrl(group.avatarUrl)
  const needsApproval = requireJoinApproval && !alreadyMember && !invitedDirectly

  return (
    <section className="content-card mx-auto max-w-xl p-5 text-center sm:p-8">
      {avatarUrl
        ? <img alt={group.name} className="mx-auto size-16 rounded-full object-cover" src={avatarUrl} />
        : <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-100 text-[#052659] dark:bg-[#263244] dark:text-[#93C5FD]"><ChatActionIcon className="size-7" name="group" /></span>}
      <p className="mt-4 text-xs font-bold text-blue-600 dark:text-[#60A5FA]">Lời mời tham gia nhóm</p>
      <h1 className="mt-1 break-words text-2xl font-black text-[#052659] dark:text-white">{group.name}</h1>
      {group.description && <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-white/70">{group.description}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 text-left">
        <div className="rounded-xl bg-blue-50/70 p-3 dark:bg-[#27292E]">
          <p className="text-xs text-slate-500 dark:text-white/60">Thành viên</p>
          <p className="mt-1 font-extrabold text-[#052659] dark:text-white">{group.memberCount}</p>
        </div>
        <div className="rounded-xl bg-blue-50/70 p-3 dark:bg-[#27292E]">
          <p className="text-xs text-slate-500 dark:text-white/60">Lịch sử</p>
          <p className="mt-1 font-extrabold text-[#052659] dark:text-white">{group.historyVisibility === 'all' ? 'Toàn bộ' : 'Từ lúc tham gia'}</p>
        </div>
      </div>

      {invitedDirectly && !alreadyMember && (
        <p className="mt-4 text-sm font-semibold text-blue-600 dark:text-[#60A5FA]">
          Bạn đã được mời trực tiếp vào nhóm này.
        </p>
      )}

      {needsApproval && hasPendingJoinRequest ? (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
          Bạn đã gửi yêu cầu tham gia nhóm và đang chờ Trưởng nhóm / Phó nhóm phê duyệt.
        </div>
      ) : needsApproval ? (
        <div className="mt-5 space-y-3 text-left">
          <p className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 dark:bg-[#27292E] dark:text-white/80">
            Nhóm này yêu cầu Trưởng nhóm hoặc Phó nhóm duyệt thành viên mới.
          </p>
          {joinQuestions.map((question, index) => (
            <div key={question}>
              <label className="block text-xs font-bold text-[#052659] dark:text-white" htmlFor={`join-q-${index}`}>
                {index + 1}. {question}
              </label>
              <textarea
                className="mt-1 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-[#343740] dark:bg-[#27292E] dark:text-white dark:focus:border-[#3382f4]"
                id={`join-q-${index}`}
                maxLength={500}
                onChange={(event) => vm.setAnswer(question, event.target.value)}
                placeholder="Nhập câu trả lời của bạn..."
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
        <button className="primary-button mt-6 w-full" disabled={vm.isJoining} onClick={() => void vm.join()} type="button">
          {vm.isJoining
            ? 'Đang gửi…'
            : alreadyMember
              ? 'Mở nhóm'
              : needsApproval
                ? 'Gửi yêu cầu tham gia'
                : 'Tham gia nhóm'}
        </button>
      )}
    </section>
  )
}
