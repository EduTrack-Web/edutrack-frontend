import { type FormEvent, useState } from 'react'

import type {
  ChatReportReasonCategory,
  ChatReportTargetType,
} from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

export interface ReportMessageTarget {
  targetType: ChatReportTargetType
  messageId: string
  senderName: string
  contentPreview: string
}

export function useReportMessageViewModel(
  target: ReportMessageTarget | null,
  onClose: () => void,
) {
  const { showToast } = useToast()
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
      setDescriptionError('Mô tả chi tiết không được vượt quá 500 ký tự.')
      return
    }
    if (reasonCategory === 'other' && trimmed.length < 5) {
      setDescriptionError('Vui lòng nhập mô tả ngắn gọn (ít nhất 5 ký tự) cho lý do khác.')
      return
    }

    setIsSubmitting(true)
    try {
      const response = await chatApi.reportMessage({
        targetType: target.targetType,
        messageId: target.messageId,
        reasonCategory,
        ...(trimmed ? { description: trimmed } : {}),
      })
      showToast(response.message ?? 'Đã gửi báo cáo vi phạm tới quản trị viên.', 'success')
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
        showToast('Không thể gửi báo cáo lúc này.', 'error')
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
