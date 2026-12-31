import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

const useKeyboardInset = (): number => {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return undefined
    const measure = () => setInset(viewport.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop)))
    viewport.addEventListener('resize', measure)
    viewport.addEventListener('scroll', measure)
    return () => {
      viewport.removeEventListener('resize', measure)
      viewport.removeEventListener('scroll', measure)
    }
  }, [])
  return inset
}

const buttonClass = 'grid size-10 shrink-0 place-items-center rounded-xl text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-palette-700 dark:text-palette-100 dark:hover:bg-white/10'

interface NoteCommentSheetProps {
  children: ReactNode
  index: number
  total: number
  onClose: () => void
  onStep: (offset: 1 | -1) => void
}

export function NoteCommentSheet({ children, index, total, onClose, onStep }: NoteCommentSheetProps) {
  const { t } = useTranslation()
  const keyboardInset = useKeyboardInset()

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div
      aria-label={t('notes.comments.title')}
      className="fixed inset-x-0 z-40 mx-auto flex max-h-[55dvh] w-full max-w-2xl flex-col rounded-t-3xl border border-b-0 border-palette-200/90 bg-white shadow-[0_-12px_40px_rgb(2_16_36/0.22)] dark:border-white/15 dark:bg-[#0d182b]"
      role="dialog"
      style={{ bottom: keyboardInset }}
    >
      <div className="flex items-center gap-1 border-b border-palette-200/70 px-3 py-1.5 dark:border-white/10">
        <p className="min-w-0 flex-1 truncate text-sm font-bold text-palette-900 dark:text-white">
          {t('notes.comments.title')}{total > 1 && index >= 0 ? ` ${index + 1}/${total}` : ''}
        </p>
        {total > 1 && index >= 0 && (
          <>
            <button aria-label={t('notes.comments.previous')} className={buttonClass} onClick={() => onStep(-1)} type="button"><ChevronLeft aria-hidden="true" className="size-5" /></button>
            <button aria-label={t('notes.comments.next')} className={buttonClass} onClick={() => onStep(1)} type="button"><ChevronRight aria-hidden="true" className="size-5" /></button>
          </>
        )}
        <button aria-label={t('notes.comments.close')} className={buttonClass} onClick={onClose} type="button"><X aria-hidden="true" className="size-5" /></button>
      </div>
      <div className="auto-hide-scrollbar min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3 text-xs pb-[max(0.75rem,env(safe-area-inset-bottom))]">{children}</div>
    </div>
  )
}
