import type { Editor } from '@tiptap/react'
import { useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteActionIcon } from '@/modules/notes/components/NoteActionIcon'
import { NOTE_AI_MIN_LENGTH, suggestionContent, type NoteSourceMessage, type NoteSuggestion } from '@/modules/notes/models/noteFromMessage'
import { notesApi } from '@/modules/notes/services/notesApi'
import { Icon } from '@/shared/components/Icon'

const smallButton = 'inline-flex min-h-8 shrink-0 items-center justify-center rounded-lg border border-blue-300 bg-white px-2.5 py-1 text-xs font-semibold text-blue-800 transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:opacity-60 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/15'

export function NoteMessageAssist({ source, title, editor, onUseTitle }: {
  source: NoteSourceMessage
  title: string
  editor: Editor | null
  onUseTitle: (title: string) => void
}) {
  const { t } = useTranslation()
  const [isDismissed, setIsDismissed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [hasFailed, setHasFailed] = useState(false)
  const [suggestion, setSuggestion] = useState<NoteSuggestion | null>(null)
  const [isInserted, setIsInserted] = useState(false)
  if (isDismissed) return null

  const suggest = async () => {
    setIsLoading(true)
    setHasFailed(false)
    try {
      setSuggestion((await notesApi.suggestFromMessage(source.text)).data.suggestion)
      setIsInserted(false)
    } catch {
      setHasFailed(true)
    } finally {
      setIsLoading(false)
    }
  }
  const insertPoints = () => {
    if (!editor || editor.isDestroyed || !editor.isEditable || !suggestion) return
    setIsInserted(editor.chain().insertContentAt(editor.state.doc.content.size, suggestionContent(t('notes.fromMessage.points'), suggestion.points)).run())
  }

  return (
    <section
      aria-label={t('notes.fromMessage.aria')}
      className="mt-2.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-slate-700 dark:border-blue-900/60 dark:bg-[#0b1a33] dark:text-slate-200"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-40 flex-1 leading-5">{t('notes.fromMessage.hint')}</p>
        {source.text.trim().length >= NOTE_AI_MIN_LENGTH && (
          <button
            className="inline-flex min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1 text-xs font-bold text-white transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 disabled:opacity-60"
            disabled={isLoading}
            onClick={() => void suggest()}
            type="button"
          >
            <Icon className="size-3.5" name="sparkles" />
            {t(isLoading ? 'notes.fromMessage.loading' : suggestion ? 'notes.fromMessage.again' : 'notes.fromMessage.suggest')}
          </button>
        )}
        <button
          aria-label={t('notes.fromMessage.close')}
          className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10"
          onClick={() => setIsDismissed(true)}
          type="button"
        >
          <NoteActionIcon className="size-4" name="close" />
        </button>
      </div>
      {hasFailed && <p className="mt-1 font-semibold text-rose-700 dark:text-rose-300" role="alert">{t('notes.fromMessage.failed')}</p>}
      {suggestion && (
        <div aria-live="polite" className="mt-2 space-y-2 border-t border-blue-200 pt-2 dark:border-white/15">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1 leading-5 break-words"><span className="font-bold">{t('notes.fromMessage.title')}</span> {suggestion.title}</p>
            <button className={smallButton} disabled={title === suggestion.title} onClick={() => onUseTitle(suggestion.title)} type="button">
              {t(title === suggestion.title ? 'notes.fromMessage.used' : 'notes.fromMessage.useTitle')}
            </button>
          </div>
          {suggestion.points.length > 0 && (
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1 leading-5">
                <p className="font-bold">{t('notes.fromMessage.points')}</p>
                <ul className="list-disc pl-4">
                  {suggestion.points.map((point) => <li className="break-words" key={point}>{point}</li>)}
                </ul>
              </div>
              <button className={smallButton} disabled={isInserted} onClick={insertPoints} type="button">
                {t(isInserted ? 'notes.fromMessage.used' : 'notes.fromMessage.insertPoints')}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
