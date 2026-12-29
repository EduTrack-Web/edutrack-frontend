import { useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'

import { calendarApi } from '@/modules/calendar/services/calendarApi'
import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import { LocalizedDateInput } from '@/shared/components/LocalizedDateInput'
import { TimeInput } from '@/shared/components/TimeInput'

interface ChatCreateFromMessageDialogProps {
  messageContent: string | null
  onClose: () => void
}

const pad2 = (value: number): string => String(value).padStart(2, '0')

const toLocalDatetimeInputValue = (date: Date): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`

const getDefaultTimes = () => {
  const start = new Date()
  start.setMinutes(0, 0, 0)
  start.setHours(start.getHours() + 1)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  return {
    startStr: toLocalDatetimeInputValue(start),
    endStr: toLocalDatetimeInputValue(end),
  }
}

function ChatDateTimeField({ describedBy, id, label, onChange, value }: {
  describedBy?: string
  id: string
  label: string
  onChange: (value: string) => void
  value: string
}) {
  const { t } = useTranslation()
  const [date = '', time = ''] = value.split('T')
  const boxClass = `rounded-xl border bg-slate-50 py-2 pl-2.5 pr-1 text-xs font-semibold text-slate-900 dark:bg-[#111d33] dark:text-white ${
    describedBy ? 'border-red-500' : 'border-slate-200 focus-within:border-palette-900 dark:border-[#213352] dark:focus-within:border-palette-500'
  }`
  return (
    <div className="flex gap-1.5">
      <LocalizedDateInput
        aria-describedby={describedBy}
        aria-invalid={Boolean(describedBy)}
        className={`min-w-0 flex-1 ${boxClass}`}
        id={id}
        onChange={(next) => onChange(`${next}T${time}`)}
        value={date}
      />
      <TimeInput
        aria-describedby={describedBy}
        aria-invalid={Boolean(describedBy)}
        aria-label={`${label} · ${t('common.picker.hour')}`}
        className={`w-[78px] shrink-0 ${boxClass}`}
        onChange={(next) => onChange(`${date}T${next}`)}
        value={time}
      />
    </div>
  )
}

export function ChatCreateFromMessageDialog({
  messageContent,
  onClose,
}: ChatCreateFromMessageDialogProps) {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const defaults = getDefaultTimes()
  const [entryType, setEntryType] = useState<'event' | 'task'>('event')
  const [title, setTitle] = useState(() => (messageContent ?? '').trim().slice(0, 120))
  const [startDate, setStartDate] = useState(defaults.startStr)
  const [endDate, setEndDate] = useState(defaults.endStr)
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; startDate?: string; endDate?: string }>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (messageContent === null) return null

  const validateAll = () => {
    const errors: { title?: string; startDate?: string; endDate?: string } = {}
    const cleanTitle = title.trim()
    if (!cleanTitle) {
      errors.title = t('chat.fromMessage.titleRequired')
    } else if (cleanTitle.length > 150) {
      errors.title = t('chat.fromMessage.titleMax')
    }

    const parsedStart = startDate ? new Date(startDate) : null
    if (!parsedStart || Number.isNaN(parsedStart.getTime())) {
      errors.startDate = t('chat.fromMessage.startInvalid')
    }

    const parsedEnd = endDate ? new Date(endDate) : null
    if (!parsedEnd || Number.isNaN(parsedEnd.getTime())) {
      errors.endDate = t('chat.fromMessage.endInvalid')
    } else if (parsedStart && !Number.isNaN(parsedStart.getTime()) && parsedEnd < parsedStart) {
      errors.endDate = t('chat.fromMessage.endBeforeStart')
    }
    return { cleanTitle, parsedStart, parsedEnd, errors }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const { cleanTitle, parsedStart, parsedEnd, errors } = validateAll()
    setFieldErrors(errors)
    if (errors.title || errors.startDate || errors.endDate || !parsedStart || !parsedEnd) return

    setIsSubmitting(true)
    try {
      await calendarApi.createEvent({
        entryType,
        title: cleanTitle,
        description: messageContent.trim(),
        startDate: parsedStart.toISOString(),
        endDate: parsedEnd.toISOString(),
        ...(entryType === 'task' ? { deadline: parsedEnd.toISOString() } : {}),
      })
      showToast(
        t(entryType === 'task' ? 'chat.fromMessage.createdTask' : 'chat.fromMessage.createdEvent'),
        'success',
      )
      onClose()
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.fromMessage.createError'), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        aria-labelledby="chat-calendar-dialog-title"
        aria-modal="true"
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#213352] dark:bg-[#0b1424]"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-palette-950 dark:text-white" id="chat-calendar-dialog-title">
            {t('chat.integrations.calendarDialogTitle')}
          </h2>
          <button
            aria-label={t('chat.common.close')}
            className="grid size-9 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-white/65 dark:hover:bg-white/10"
            onClick={onClose}
            type="button"
          >
            <ChatActionIcon className="size-4" name="close" />
          </button>
        </div>

        <form className="mt-4 space-y-3" noValidate onSubmit={(event) => void handleSubmit(event)}>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-[#070d18]">
            {(['event', 'task'] as const).map((type) => (
              <button
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                  entryType === type
                    ? 'bg-palette-900 text-white shadow-xs dark:bg-palette-200 dark:text-palette-950'
                    : 'text-slate-600 dark:text-white/70'
                }`}
                key={type}
                onClick={() => setEntryType(type)}
                type="button"
              >
                {t(type === 'event' ? 'chat.fromMessage.typeEvent' : 'chat.fromMessage.typeTask')}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-extrabold text-[#052659] dark:text-white/90" htmlFor="chat-event-title">
              {t('chat.fromMessage.titleLabel')}
            </label>
            <input
              aria-describedby={fieldErrors.title ? 'chat-event-title-err' : undefined}
              aria-invalid={Boolean(fieldErrors.title)}
              className={`w-full rounded-xl border bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none dark:bg-[#111d33] dark:text-white ${
                fieldErrors.title ? 'border-red-500' : 'border-slate-200 focus:border-palette-900 dark:border-[#213352] dark:focus:border-palette-500'
              }`}
              id="chat-event-title"
              maxLength={150}
              onChange={(event) => setTitle(event.target.value)}
              type="text"
              value={title}
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400" id="chat-event-title-err">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#052659] dark:text-white/90" htmlFor="chat-event-start">
                {t('chat.fromMessage.startLabel')}
              </label>
              <ChatDateTimeField
                describedBy={fieldErrors.startDate ? 'chat-event-start-err' : undefined}
                id="chat-event-start"
                label={t('chat.fromMessage.startLabel')}
                onChange={setStartDate}
                value={startDate}
              />
              {fieldErrors.startDate && (
                <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400" id="chat-event-start-err">
                  {fieldErrors.startDate}
                </p>
              )}
            </div>
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[#052659] dark:text-white/90" htmlFor="chat-event-end">
                {t('chat.fromMessage.endLabel')}
              </label>
              <ChatDateTimeField
                describedBy={fieldErrors.endDate ? 'chat-event-end-err' : undefined}
                id="chat-event-end"
                label={t('chat.fromMessage.endLabel')}
                onChange={setEndDate}
                value={endDate}
              />
              {fieldErrors.endDate && (
                <p className="mt-1 text-xs font-semibold text-red-600 dark:text-red-400" id="chat-event-end-err">
                  {fieldErrors.endDate}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
              onClick={onClose}
              type="button"
            >
              {t('chat.message.cancelEdit')}
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100"
              disabled={isSubmitting}
              type="submit"
            >
              {t('chat.fromMessage.createNow')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
