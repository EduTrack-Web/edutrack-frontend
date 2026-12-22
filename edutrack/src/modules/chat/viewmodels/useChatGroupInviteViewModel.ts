import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import type { ChatGroupInvitePreview } from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'

export function useChatGroupInviteViewModel() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { t, tApi } = useTranslation()
  const [preview, setPreview] = useState<ChatGroupInvitePreview | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [answerError, setAnswerError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isJoining, setIsJoining] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token) return
    setIsLoading(true)
    setLoadError(null)
    try {
      const result = await chatApi.previewGroupInvite(token)
      setPreview(result.data.invite)
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : t('chat.vm.inviteLinkLoadError'))
    } finally {
      setIsLoading(false)
    }
  }, [t, token])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  const setAnswer = (question: string, value: string) => {
    setAnswers((current) => ({ ...current, [question]: value }))
    if (answerError) setAnswerError(null)
  }

  const join = async () => {
    if (!token || isJoining || !preview) return
    if (preview.alreadyMember) {
      navigate(`/chat/groups/${preview.group.id}`)
      return
    }
    if (preview.hasPendingJoinRequest) return

    const needsApproval = preview.requireJoinApproval && !preview.invitedDirectly
    const formattedAnswers = needsApproval
      ? preview.joinQuestions.map((question) => ({
        question,
        answer: (answers[question] ?? '').trim(),
      }))
      : []

    if (needsApproval && formattedAnswers.some((item) => !item.answer)) {
      setAnswerError(t('chat.vm.inviteAnswerRequired'))
      return
    }

    setIsJoining(true)
    try {
      const result = await chatApi.joinGroupByInvite(token, formattedAnswers)
      if (result.data.pendingApproval) {
        setPreview((current) => (current ? { ...current, hasPendingJoinRequest: true } : current))
        showToast(tApi(result.message, 'chat.vm.inviteRequestSent'), 'success')
        return
      }
      showToast(tApi(result.message, 'chat.vm.inviteJoinSuccess'), 'success')
      navigate(`/chat/groups/${result.data.group.id}`, { replace: true })
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('chat.vm.inviteJoinError'), 'error')
    } finally {
      setIsJoining(false)
    }
  }

  return {
    preview,
    answers,
    answerError,
    isLoading,
    isJoining,
    loadError,
    setAnswer,
    join,
    retry: load,
    goToChat: () => navigate('/chat'),
  }
}
