import { type FormEvent, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type {
  ChatReportReasonCategory,
  ChatReportSubjectType,
  ChatReportTargetType,
} from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

export type ReportMessageTarget =
  | {
    targetType: ChatReportTargetType
    messageId: string
    senderName: string
    contentPreview: string
  }
  | {
    targetType: ChatReportSubjectType
    targetId: string
    name: string
  }

export function useReportMessageViewModel(
  target: ReportMessageTarget | null,
  onClose: () => void,
) {
  const { showToast } = useToast()
  const { t, tApi } = useTranslation()
  const [reasonCategory, setReasonCategory] = useState<ChatReportReasonCategory>('spam')
  const [description, setDescription] = useState('')
  const [descriptionError, setDescriptionError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const resetForm = () => {
    setDescription('')
    setDescriptionError(null)
    setReasonCategory('spam')
  }

  const handleClose = () => {
    if (isSubmitting) return
    resetForm()
    onClose()
  }

  const handleReasonChange = (value: ChatReportReasonCategory) => {
    setReasonCategory(value)
    setDescriptionError(null)
  }

  const handleDescriptionChange = (value: string) => {
    setDescription(value)
    if (descriptionError) {
      setDescriptionError(null)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!target || isSubmitting) return

    const trimmed = description.trim()
    if (trimmed.length > 500) {
      setDescriptionError(t('chat.vm.reportMaxLength'))
      return
    }
    if (reasonCategory === 'other' && trimmed.length < 5) {
      setDescriptionError(t('chat.vm.reportMinLength'))
      return
    }

    setIsSubmitting(true)
    try {
      const reason = { reasonCategory, ...(trimmed ? { description: trimmed } : {}) }
      const response = 'messageId' in target
        ? await chatApi.reportMessage({ targetType: target.targetType, messageId: target.messageId, ...reason })
        : await chatApi.reportSubject({ targetType: target.targetType, targetId: target.targetId, ...reason })
      showToast(tApi(response.message, 'chat.vm.reportSuccess'), 'success')
      resetForm()
      onClose()
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.fieldErrors?.description) {
          setDescriptionError(error.fieldErrors.description)
          return
        }
        showToast(error.message, 'error')
      } else {
        showToast(t('chat.vm.reportError'), 'error')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    reasonCategory,
    description,
    descriptionError,
    isSubmitting,
    handleClose,
    handleReasonChange,
    handleDescriptionChange,
    handleSubmit,
  }
}
