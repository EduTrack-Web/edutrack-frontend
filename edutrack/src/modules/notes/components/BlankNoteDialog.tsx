import { useEffect } from 'react'
import { createPortal } from 'react-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { BlankNoteGuard } from '@/modules/notes/viewmodels/useBlankNoteGuard'
import { Icon } from '@/shared/components/Icon'

const secondaryButton = 'inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'

export function BlankNoteDialog({ guard }: { guard: BlankNoteGuard }) {
  const { t } = useTranslation()
  const { warning, isBusy, cancel } = guard
  const isOpen = Boolean(warning)

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      cancel()
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [cancel, isOpen])

  if (!warning) return null
  return createPortal(
    <div className="fixed inset-0 z-[80] grid grid-cols-1 place-items-center bg-palette-900/50 p-4 backdrop-blur-sm" onMouseDown={(event) => { event.stopPropagation(); cancel() }} role="presentation">
      <section aria-describedby="blank-note-description" aria-labelledby="blank-note-title" aria-modal="true" className="content-card w-full max-w-md p-5 sm:p-6" onMouseDown={(event) => event.stopPropagation()} role="alertdialog">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"><Icon className="size-6" name="notes" /></span>
        <h2 className="mt-4 text-center text-lg font-bold text-palette-900 dark:text-white" id="blank-note-title">{t('notes.blank.title', { count: warning.notes.length })}</h2>
        <p className="mt-2 text-center text-sm leading-6 text-slate-600 dark:text-slate-300" id="blank-note-description">{t('notes.blank.description')}</p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row-reverse sm:flex-wrap">
          <button autoFocus className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100" disabled={isBusy} onClick={() => void guard.reuse()} type="button">{t('notes.blank.reuse')}</button>
          <button className={secondaryButton} disabled={isBusy} onClick={() => void guard.createAnyway()} type="button">{t('notes.blank.create')}</button>
          <button className={secondaryButton} disabled={isBusy} onClick={cancel} type="button">{t('notes.confirm.cancel')}</button>
        </div>
      </section>
    </div>,
    document.body,
  )
}
