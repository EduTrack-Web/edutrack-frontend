import { useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'

import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import {
  CHAT_POLL_MAX_OPTIONS,
  CHAT_POLL_MIN_OPTIONS,
  CHAT_POLL_OPTION_MAX_LENGTH,
  CHAT_POLL_QUESTION_MAX_LENGTH,
  validateChatPollDraft,
} from '@/modules/chat/models/chatGroupInteraction'
import type { CreateChatMessagePollInput } from '@/modules/chat/models/chat.types'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

interface ChatCreatePollDialogProps {
  isOpen: boolean
  isSubmitting?: boolean
  onClose: () => void
  onSubmit: (poll: CreateChatMessagePollInput) => Promise<void>
}

export function ChatCreatePollDialog({
  isOpen,
  isSubmitting = false,
  onClose,
  onSubmit,
}: ChatCreatePollDialogProps) {
  const { language, t } = useTranslation()
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState<string[]>(['', ''])
  const [allowsMultiple, setAllowsMultiple] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<{ question?: string; options?: string }>({})
  const [submittedOnce, setSubmittedOnce] = useState(false)

  if (!isOpen) return null

  const resetAndClose = () => {
    setQuestion('')
    setOptions(['', ''])
    setAllowsMultiple(false)
    setFieldErrors({})
    setSubmittedOnce(false)
    onClose()
  }

  const revalidateIfNeeded = (nextQuestion: string, nextOptions: string[]) => {
    if (!submittedOnce) return
    setFieldErrors(validateChatPollDraft(nextQuestion, nextOptions, language).fieldErrors)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmittedOnce(true)
    const validated = validateChatPollDraft(question, options, language)
    setFieldErrors(validated.fieldErrors)
    if (validated.fieldErrors.question || validated.fieldErrors.options) return

    await onSubmit({
      question: validated.question,
      allowsMultiple,
      options: validated.options,
    })
    resetAndClose()
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onMouseDown={resetAndClose}
      role="presentation"
    >
      <div
        aria-labelledby="create-poll-dialog-title"
        aria-modal="true"
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#213352] dark:bg-[#0b1424]"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-palette-950 dark:text-white" id="create-poll-dialog-title">
            {t('chat.poll.title')}
          </h2>
          <button
            aria-label={t('chat.common.close')}
            className="grid size-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-white/65 dark:hover:bg-white/10 dark:hover:text-white"
            onClick={resetAndClose}
            type="button"
          >
            <ChatActionIcon className="size-4" name="close" />
          </button>
        </div>

        <form className="mt-4 space-y-4" noValidate onSubmit={(event) => void handleSubmit(event)}>
          <div>
            <label className="mb-1 block text-xs font-extrabold text-[#052659] dark:text-white/90" htmlFor="poll-question-input">
              {t('chat.poll.questionLabel')}
            </label>
            <input
              aria-describedby={fieldErrors.question ? 'poll-question-error' : undefined}
              aria-invalid={Boolean(fieldErrors.question)}
              className={`w-full rounded-xl border bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition dark:bg-[#111d33] dark:text-white ${
                fieldErrors.question
                  ? 'border-red-500 focus:ring-2 focus:ring-red-200'
                  : 'border-slate-200 focus:border-palette-900 focus:ring-2 focus:ring-palette-200/70 dark:border-[#213352] dark:focus:border-palette-500'
              }`}
              id="poll-question-input"
              maxLength={CHAT_POLL_QUESTION_MAX_LENGTH}
              onChange={(event) => {
                const next = event.target.value
                setQuestion(next)
                revalidateIfNeeded(next, options)
              }}
              placeholder={t('chat.poll.questionPlaceholder')}
              type="text"
              value={question}
            />
            {fieldErrors.question && (
              <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400" id="poll-question-error">
                {fieldErrors.question}
              </p>
            )}
          </div>

          <div>
            <p className="mb-1.5 text-xs font-extrabold text-[#052659] dark:text-white/90">
              {t('chat.poll.optionsLabel')}
            </p>
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {options.map((opt, index) => (
                <div className="flex items-center gap-2" key={index}>
                  <input
                    aria-describedby={fieldErrors.options ? 'poll-options-error' : undefined}
                    aria-invalid={Boolean(fieldErrors.options)}
                    aria-label={t('chat.poll.optionPlaceholder', { index: index + 1 })}
                    className={`min-w-0 flex-1 rounded-xl border bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition dark:bg-[#111d33] dark:text-white ${
                      fieldErrors.options
                        ? 'border-red-500 focus:ring-2 focus:ring-red-200'
                        : 'border-slate-200 focus:border-palette-900 dark:border-[#213352] dark:focus:border-palette-500'
                    }`}
                    maxLength={CHAT_POLL_OPTION_MAX_LENGTH}
                    onChange={(event) => {
                      const next = options.map((current, idx) => (idx === index ? event.target.value : current))
                      setOptions(next)
                      revalidateIfNeeded(question, next)
                    }}
                    placeholder={t('chat.poll.optionPlaceholder', { index: index + 1 })}
                    type="text"
                    value={opt}
                  />
                  {options.length > CHAT_POLL_MIN_OPTIONS && (
                    <button
                      aria-label={t('chat.poll.removeOptionAria', { index: index + 1 })}
                      className="grid size-9 shrink-0 place-items-center rounded-full text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                      onClick={() => {
                        const next = options.filter((_, idx) => idx !== index)
                        setOptions(next)
                        revalidateIfNeeded(question, next)
                      }}
                      type="button"
                    >
                      <ChatActionIcon className="size-4" name="close" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {fieldErrors.options && (
              <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400" id="poll-options-error">
                {fieldErrors.options}
              </p>
            )}
            {options.length < CHAT_POLL_MAX_OPTIONS && (
              <button
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-palette-900 transition hover:bg-palette-50 dark:text-palette-200 dark:hover:bg-white/10"
                onClick={() => setOptions((current) => [...current, ''])}
                type="button"
              >
                <ChatActionIcon className="size-3.5" name="plus" />
                {t('chat.poll.addOption')}
              </button>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-white/80">
            <input
              checked={allowsMultiple}
              className="size-4 rounded border-slate-300 text-palette-900 dark:text-palette-200"
              onChange={(event) => setAllowsMultiple(event.target.checked)}
              type="checkbox"
            />
            {t('chat.poll.allowsMultiple')}
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              onClick={resetAndClose}
              type="button"
            >
              {t('chat.message.cancelEdit')}
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
              disabled={isSubmitting}
              type="submit"
            >
              {t('chat.poll.submit')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
