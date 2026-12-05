import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useToast } from '@/shared/viewmodels/useToast'
import type { SharedEventPreview } from '../models/calendar.types'
import { calendarApi } from '../services/calendarApi'

export function useSharedEventViewModel() {
  const { shareToken = '' } = useParams<{ shareToken: string }>()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [event, setEvent] = useState<SharedEventPreview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [joinMessage, setJoinMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fetchSharedEvent = useCallback(async () => {
    try {
      setIsLoading(true)
      setErrorMessage(null)
      const res = await calendarApi.getSharedEvent(shareToken)
      setEvent(res.data?.event ?? null)
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      setErrorMessage(
        maybeErr.message || 'Sự kiện không còn tồn tại hoặc liên kết đã hết hiệu lực.',
      )
      setEvent(null)
    } finally {
      setIsLoading(false)
    }
  }, [shareToken])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (active) void fetchSharedEvent()
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [fetchSharedEvent])

  const handleRequestJoin = async () => {
    try {
      setIsSubmitting(true)
      await calendarApi.requestJoinSharedEvent(shareToken, joinMessage)
      showToast('Đã gửi yêu cầu xin tham gia tới người tạo sự kiện.', 'success')
      setJoinMessage('')
      await fetchSharedEvent()
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      showToast(maybeErr.message || 'Không thể gửi yêu cầu tham gia lúc này.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancelRequest = async () => {
    try {
      setIsSubmitting(true)
      await calendarApi.cancelJoinRequest(shareToken)
      showToast('Đã hủy yêu cầu xin tham gia.', 'info')
      await fetchSharedEvent()
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      showToast(maybeErr.message || 'Không thể hủy yêu cầu lúc này.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAcceptInvite = async () => {
    if (!event) return
    try {
      setIsSubmitting(true)
      await calendarApi.respondInvite(event.id, 'accepted')
      showToast('Đã chấp nhận lời mời tham gia sự kiện.', 'success')
      await fetchSharedEvent()
    } catch (err: unknown) {
      const maybeErr = err as { message?: string }
      showToast(maybeErr.message || 'Không thể phản hồi lời mời.', 'error')
    } finally {
      setIsSubmitting(false)
    }
  }

  const navigateToCalendar = () => navigate('/calendar')

  return {
    event,
    isLoading,
    errorMessage,
    joinMessage,
    setJoinMessage,
    isSubmitting,
    handleRequestJoin,
    handleCancelRequest,
    handleAcceptInvite,
    navigateToCalendar,
  }
}
