import { useCallback, useEffect, useRef, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteFormula } from '@/modules/notes/components/NoteFormula'
import { NOTE_FORMULA_MAX_LENGTH } from '@/modules/notes/models/noteContentFormat'

export interface NoteFormulaDraft {
  latex: string
  isBlock: boolean
  position?: number
}

const TEMPLATES = [
  { label: 'a⁄b', before: '\\frac{', after: '}{}' },
  { label: '√x', before: '\\sqrt{', after: '}' },
  { label: 'xⁿ', before: '^{', after: '}' },
  { label: 'xₙ', before: '_{', after: '}' },
  { label: 'Σ', before: '\\sum_{i=1}^{n} ', after: '' },
  { label: '∫', before: '\\int_{a}^{b} ', after: '\\,dx' },
  { label: 'lim', before: '\\lim_{x \\to 0} ', after: '' },
  { label: '[ ]', before: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', after: '' },
] as const

const secondaryButton = 'inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'

interface NoteFormulaDialogProps {
  draft: NoteFormulaDraft
  onCancel: () => void
  onSave: (latex: string, isBlock: boolean) => void
}

export function NoteFormulaDialog({ draft, onCancel, onSave }: NoteFormulaDialogProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const [latex, setLatex] = useState(draft.latex)
  const [isBlock, setIsBlock] = useState(draft.isBlock)
  const [hasError, setHasError] = useState(false)
  const isEditing = draft.position !== undefined
  const formula = latex.trim()
  const reportError = useCallback((failed: boolean) => setHasError(failed), [])

  useEffect(() => {
    inputRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  const insertTemplate = (before: string, after: string) => {
    const input = inputRef.current
    if (!input) return
    const { selectionStart, selectionEnd } = input
    const next = latex.slice(0, selectionStart) + before + latex.slice(selectionStart, selectionEnd) + after + latex.slice(selectionEnd)
    if (next.length > NOTE_FORMULA_MAX_LENGTH) return
    setLatex(next)
    const caret = selectionEnd + before.length
    window.requestAnimationFrame(() => {
      input.focus()
      input.setSelectionRange(caret, caret)
    })
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-palette-900/50 p-4 backdrop-blur-sm" onMouseDown={onCancel} role="presentation">
      <form
        aria-labelledby="note-formula-title"
        aria-modal="true"
        className="content-card w-full max-w-lg p-5 sm:p-6"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault()
          if (formula && !hasError) onSave(formula, isBlock)
        }}
        role="dialog"
      >
        <h2 className="text-lg font-bold text-palette-900 dark:text-white" id="note-formula-title">
          {t(isEditing ? 'notes.formula.editTitle' : 'notes.formula.insertTitle')}
        </h2>
        <div aria-label={t('notes.formula.templatesAria')} className="mt-3 flex flex-wrap gap-1.5" role="group">
          {TEMPLATES.map(({ label, before, after }) => (
            <button
              className="min-h-10 min-w-10 rounded-xl border border-slate-300 bg-white/80 px-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              key={label}
              onClick={() => insertTemplate(before, after)}
              title={before.trim() + after}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <label className="mt-3 block text-xs font-bold text-slate-700 dark:text-slate-200">
          {t('notes.formula.inputLabel')}
          <textarea
            className="mt-1 min-h-24 w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-normal text-slate-800 outline-none focus:border-palette-700 dark:border-white/15 dark:bg-slate-900 dark:text-white dark:focus:border-palette-200"
            maxLength={NOTE_FORMULA_MAX_LENGTH}
            onChange={(event) => setLatex(event.target.value)}
            placeholder="\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}"
            ref={inputRef}
            spellCheck={false}
            value={latex}
          />
        </label>
        <div aria-label={t('notes.formula.previewAria')} className="auto-hide-scrollbar mt-3 min-h-16 overflow-x-auto rounded-xl border border-dashed border-slate-300 p-3 text-center text-palette-900 dark:border-white/20 dark:text-white" role="group">
          {formula && <NoteFormula isBlock={isBlock} latex={formula} onError={reportError} />}
        </div>
        {formula && hasError && <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-300" role="alert">{t('notes.formula.invalid')}</p>}
        {!isEditing && (
          <label className="mt-3 flex min-h-10 items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input checked={isBlock} className="size-4 accent-palette-900 dark:accent-palette-200" onChange={(event) => setIsBlock(event.target.checked)} type="checkbox" />
            {t('notes.formula.ownLine')}
          </label>
        )}
        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          {isEditing && (
            <button className="inline-flex min-h-10 items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 sm:mr-auto dark:text-rose-300 dark:hover:bg-rose-950/40" onClick={() => onSave('', isBlock)} type="button">
              {t('notes.formula.remove')}
            </button>
          )}
          <button className={secondaryButton} onClick={onCancel} type="button">{t('notes.confirm.cancel')}</button>
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
            disabled={!formula || hasError}
            type="submit"
          >
            {t(isEditing ? 'notes.formula.update' : 'notes.formula.insert')}
          </button>
        </div>
      </form>
    </div>
  )
}
