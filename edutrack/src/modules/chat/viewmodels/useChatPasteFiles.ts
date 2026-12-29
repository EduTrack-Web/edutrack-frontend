import { useEffect, type RefObject } from 'react'

import { filesFromClipboard } from '@/modules/chat/models/chatClipboard'

export function useChatPasteFiles(
  textareaRef: RefObject<HTMLTextAreaElement | null>,
  onFiles: (files: readonly File[]) => boolean,
) {
  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const composer = textareaRef.current
      if (!composer) return
      const target = event.target instanceof Element ? event.target : null
      const isElsewhere = target !== composer && Boolean(
        target?.closest('input, textarea, [contenteditable="true"]')
        || document.querySelector('[role="dialog"][aria-modal="true"]'),
      )
      if (isElsewhere) return
      const files = filesFromClipboard(event.clipboardData)
      if (files.length === 0) return
      event.preventDefault()
      onFiles(files)
      composer.focus()
    }
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [onFiles, textareaRef])
}
