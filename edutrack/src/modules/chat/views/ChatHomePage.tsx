import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'

export function ChatHomePage() {
  return (
    <section className="hidden h-full place-items-center bg-slate-50/70 p-6 text-center lg:grid dark:bg-[#141416]">
      <div className="max-w-sm">
        <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-palette-100 text-palette-900 shadow-sm dark:bg-palette-900/70 dark:text-palette-200"><ChatActionIcon className="size-7" name="message" /></span>
        <h1 className="mt-4 text-xl font-black text-[#052659] dark:text-white">Chọn một khung trò chuyện</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-white/60">Chọn bạn bè hoặc nhóm ở danh sách bên trái để bắt đầu nhắn tin.</p>
      </div>
    </section>
  )
}
