export function NoteAccessRequestBadge({ count }: { count: number | undefined }) {
  if (!count) return null
  return (
    <span aria-hidden="true" className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] leading-4 font-extrabold text-white shadow-xs">
      {count > 99 ? '99+' : count}
    </span>
  )
}
