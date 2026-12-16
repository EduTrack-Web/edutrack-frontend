import { useEffect, useRef, useState } from 'react'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'

const COMPOSER_EMOJIS = [
  '😀', '😂', '🥹', '😍', '👍', '👏', '🙏', '🔥',
  '🎉', '❤️', '😮', '😢', '🤔', '✅', '📌', '📅',
  '📝', '💡', '📚', '⏰', '🚀', '💯', '👀', '😅',
] as const

interface ChatEmojiPickerButtonProps {
  label: string
  disabled?: boolean
  onSelectEmoji: (emoji: string) => void
}

export function ChatEmojiPickerButton({
  label,
  disabled = false,
  onSelectEmoji,
}: ChatEmojiPickerButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return undefined
    const closeOnOutside = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen])

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        aria-expanded={isOpen}
        aria-label={label}
        className="grid size-9 place-items-center rounded-full text-slate-500 transition hover:bg-palette-50 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:opacity-50 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
        disabled={disabled}
        onClick={() => setIsOpen((current) => !current)}
        title={label}
        type="button"
      >
        <ChatActionIcon className="size-4.5" name="smile" />
      </button>

      {isOpen && (
        <div
          aria-label={label}
          className="absolute right-0 bottom-[calc(100%+10px)] z-30 grid w-64 grid-cols-6 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-[#213352] dark:bg-[#111d33]"
          role="group"
        >
          {COMPOSER_EMOJIS.map((emoji) => (
            <button
              className="grid size-9 place-items-center rounded-xl text-lg transition hover:scale-110 hover:bg-palette-50 dark:hover:bg-white/10"
              key={emoji}
              onClick={() => {
                onSelectEmoji(emoji)
                setIsOpen(false)
              }}
              type="button"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
