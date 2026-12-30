import { useCallback, useEffect, useRef, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteFormula } from '@/modules/notes/components/NoteFormula'
import { FORMULA_GROUPS, showFormulaTemplate, splitFormulaTemplate } from '@/modules/notes/models/formulaTemplates'
import { NOTE_FORMULA_MAX_LENGTH } from '@/modules/notes/models/noteContentFormat'
import { unwrapLatex } from '@/modules/notes/models/noteLatex'
import { DialogCloseButton } from '@/shared/components/DialogCloseButton'
import { InfoTooltip } from '@/shared/components/InfoTooltip'

export interface NoteFormulaDraft {
  latex: string
  isBlock: boolean
  position?: number
}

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
  const formula = unwrapLatex(latex).latex
  const reportError = useCallback((failed: boolean) => setHasError(failed), [])

  useEffect(() => {
    inputRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onCancel() }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  const insert = (before: string, after = '') => {
    const input = inputRef.current
    if (!input) return
    const { selectionStart, selectionEnd } = input
    const selected = after ? latex.slice(selectionStart, selectionEnd) : ''
    const next = latex.slice(0, selectionStart) + before + selected + after + latex.slice(selectionEnd)
    if (next.length > NOTE_FORMULA_MAX_LENGTH) return
    setLatex(next)
    const caret = selectionStart + before.length + selected.length
    window.requestAnimationFrame(() => {
      input.focus()
      input.setSelectionRange(caret, caret)
    })
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm" onMouseDown={onCancel} role="presentation">
      <form
        aria-labelledby="note-formula-title"
        aria-modal="true"
        className="dialog-panel relative w-full max-w-5xl p-4 sm:p-6"
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault()
          if (formula && !hasError) onSave(formula, isBlock)
        }}
        role="dialog"
      >
        <h2 className="pr-9 text-lg font-bold text-palette-900 dark:text-white" id="note-formula-title">
          {t(isEditing ? 'notes.formula.editTitle' : 'notes.formula.insertTitle')}
        </h2>
        <DialogCloseButton onClick={onCancel} />
        <div className="mt-3 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div aria-label={t('notes.formula.templatesAria')} className="auto-hide-scrollbar max-h-[38vh] min-w-0 overflow-y-auto pr-1 lg:max-h-[62vh]" role="group">
            {FORMULA_GROUPS.map(({ key, templates }) => (
              <section aria-label={t(`notes.formula.group.${key}`)} className="mb-3" key={key}>
                <h3 className="mb-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">{t(`notes.formula.group.${key}`)}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {templates.map((template) => {
                    const { before, after } = splitFormulaTemplate(template)
                    const show = showFormulaTemplate(template)
                    return (
                      <button
                        aria-label={show}
                        className="auto-hide-scrollbar inline-flex min-h-10 min-w-10 max-w-full items-center justify-center overflow-x-auto rounded-xl border border-slate-300 bg-white/80 px-2.5 py-1 text-sm text-slate-800 transition hover:border-palette-500 hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-palette-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
                        key={show}
                        onClick={() => insert(before, after)}
                        title={show}
                        type="button"
                      >
                        <NoteFormula isBlock={false} latex={show} />
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200" htmlFor="note-formula-input">
                {t('notes.formula.inputLabel')}
              </label>
              <InfoTooltip centerBelowLg text={t('notes.formula.pasteHint')} />
            </div>
            <textarea
              className="mt-1 min-h-24 w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-normal text-slate-800 outline-none focus:border-palette-700 lg:min-h-36 dark:border-white/15 dark:bg-slate-900 dark:text-white dark:focus:border-palette-200"
              id="note-formula-input"
              maxLength={NOTE_FORMULA_MAX_LENGTH}
              onChange={(event) => setLatex(event.target.value)}
              onPaste={(event) => {
                const pasted = unwrapLatex(event.clipboardData.getData('text/plain'))
                if (pasted.isBlock === undefined) return
                event.preventDefault()
                if (!isEditing) setIsBlock(pasted.isBlock)
                insert(pasted.latex)
              }}
              placeholder="\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}"
              ref={inputRef}
              spellCheck={false}
              value={latex}
            />
            {formula && <div aria-label={t('notes.formula.previewAria')} className="auto-hide-scrollbar mt-3 min-h-20 overflow-x-auto rounded-xl border border-dashed border-slate-300 p-3 text-center text-palette-900 dark:border-white/20 dark:text-white" role="group">
              <NoteFormula isBlock={isBlock} latex={formula} onError={reportError} />
            </div>}
            {formula && hasError && <p className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-300" role="alert">{t('notes.formula.invalid')}</p>}
            {!isEditing && (
              <label className="mt-3 flex min-h-10 items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input checked={isBlock} className="size-4 accent-palette-900 dark:accent-palette-200" onChange={(event) => setIsBlock(event.target.checked)} type="checkbox" />
                {t('notes.formula.ownLine')}
              </label>
            )}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          {isEditing && (
            <button className="inline-flex min-h-10 items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 mr-auto dark:text-rose-300 dark:hover:bg-rose-950/40" onClick={() => onSave('', isBlock)} type="button">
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
