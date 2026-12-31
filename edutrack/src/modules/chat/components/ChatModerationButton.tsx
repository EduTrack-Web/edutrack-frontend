import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'

export function ChatModerationButton({ icon, label, onClick }: {
  icon: 'flag' | 'block' | 'logOut' | 'trash'
  label: string
  onClick: () => void
}) {
  return (
    <button
      className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-1.5 py-2 text-left text-xs font-bold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
      onClick={onClick}
      type="button"
    >
      <ChatActionIcon className="size-4 shrink-0" name={icon} />
      <span>{label}</span>
    </button>
  )
}
