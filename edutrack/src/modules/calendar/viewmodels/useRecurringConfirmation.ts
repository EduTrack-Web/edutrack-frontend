import { useEffect, useRef, useState } from 'react'
import type { TranslationKey } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { EntryType } from '../models/calendar.types'

const actions: Record<
  'save' | 'stop' | 'complete' | 'reopen' | 'accepted' | 'declined',
  readonly [TranslationKey, TranslationKey]
> = {
  save: ['calendar.recurringConfirm.saveLabel', 'calendar.recurringConfirm.saveMsg'],
  stop: ['calendar.recurringConfirm.stopLabel', 'calendar.recurringConfirm.stopMsg'],
  complete: ['calendar.recurringConfirm.completeLabel', 'calendar.recurringConfirm.completeMsg'],
  reopen: ['calendar.recurringConfirm.reopenLabel', 'calendar.recurringConfirm.reopenMsg'],
  accepted: ['calendar.recurringConfirm.acceptedLabel', 'calendar.recurringConfirm.acceptedMsg'],
  declined: ['calendar.recurringConfirm.declinedLabel', 'calendar.recurringConfirm.declinedMsg'],
}

export interface RecurringConfirmation {
  title: string
  message: string
  label: string
  respond: (confirmed: boolean) => void
}

export function useRecurringConfirmation() {
  const { t } = useTranslation()
  const [confirmation, setConfirmation] = useState<RecurringConfirmation | null>(null)
  const pending = useRef<((confirmed: boolean) => void) | null>(null)

  useEffect(() => () => {
    pending.current?.(false)
    pending.current = null
  }, [])

  function confirmRecurring(action: keyof typeof actions, entryType: EntryType, title: string) {
    if (pending.current) return Promise.resolve(false)
    const [labelKey, msgKey] = actions[action]
    return new Promise<boolean>((resolve) => {
      pending.current = resolve
      setConfirmation({
        title: t(
          entryType === 'task'
            ? 'calendar.recurringConfirm.titleTask'
            : 'calendar.recurringConfirm.titleEvent',
          { title },
        ),
        label: t(labelKey),
        message: t(msgKey),
        respond: (confirmed) => {
          if (pending.current !== resolve) return
          pending.current = null
          setConfirmation(null)
          resolve(confirmed)
        },
      })
    })
  }

  return { confirmation, confirmRecurring }
}
