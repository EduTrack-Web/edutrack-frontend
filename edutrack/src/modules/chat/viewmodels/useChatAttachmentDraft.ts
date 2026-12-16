import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { validateChatAttachmentsBatch } from '@/modules/chat/models/chatMessageValidation'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'

export interface ChatAttachmentDraftItem {
  key: string
  file: File
  previewUrl: string | null
}

export interface ChatAttachmentDraftState {
  selectedFiles: File[]
  previews: ChatAttachmentDraftItem[]
  totalBytes: number
  attachmentError: string | null
  setAttachmentError: (error: string | null) => void
  selectFiles: (files: FileList | readonly File[] | null) => boolean
  removeAttachment: (index: number) => void
  removeSentAttachments: (count: number) => void
  clearAttachments: () => void
}

const getFileIdentity = (file: File): string =>
  `${file.name}::${file.size}::${file.lastModified}`

export function useChatAttachmentDraft(): ChatAttachmentDraftState {
  const { language } = useTranslation()
  const [items, setItems] = useState<ChatAttachmentDraftItem[]>([])
  const [attachmentError, setAttachmentError] = useState<string | null>(null)
  const itemsRef = useRef<ChatAttachmentDraftItem[]>([])

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  useEffect(() => () => {
    for (const item of itemsRef.current) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
    }
  }, [])

  const selectFiles = useCallback(
    (incoming: FileList | readonly File[] | null): boolean => {
      if (!incoming || incoming.length === 0) return false
      const pickedFiles = Array.from(incoming)
      const currentItems = itemsRef.current
      const existingIdentities = new Set(currentItems.map((item) => getFileIdentity(item.file)))
      const newFiles = pickedFiles.filter((file) => !existingIdentities.has(getFileIdentity(file)))
      if (newFiles.length === 0) {
        setAttachmentError(null)
        return true
      }

      const candidateFiles = [...currentItems.map((item) => item.file), ...newFiles]
      const error = validateChatAttachmentsBatch(candidateFiles, language)
      if (error) {
        setAttachmentError(error)
        return false
      }

      const nextItems: ChatAttachmentDraftItem[] = [
        ...currentItems,
        ...newFiles.map((file, idx) => ({
          key: `${getFileIdentity(file)}::${Date.now()}_${idx}`,
          file,
          previewUrl: file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
        })),
      ]
      setItems(nextItems)
      setAttachmentError(null)
      return true
    },
    [language],
  )

  const removeAttachment = useCallback((index: number) => {
    setItems((current) => {
      const target = current[index]
      if (!target) return current
      if (target.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return current.filter((_, idx) => idx !== index)
    })
    setAttachmentError(null)
  }, [])

  const removeSentAttachments = useCallback((count: number) => {
    if (count <= 0) return
    setItems((current) => {
      const sent = current.slice(0, count)
      for (const item of sent) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      }
      return current.slice(count)
    })
  }, [])

  const clearAttachments = useCallback(() => {
    setItems((current) => {
      for (const item of current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      }
      return []
    })
    setAttachmentError(null)
  }, [])

  const selectedFiles = useMemo(() => items.map((item) => item.file), [items])
  const totalBytes = useMemo(
    () => items.reduce((sum, item) => sum + item.file.size, 0),
    [items],
  )

  return {
    selectedFiles,
    previews: items,
    totalBytes,
    attachmentError,
    setAttachmentError,
    selectFiles,
    removeAttachment,
    removeSentAttachments,
    clearAttachments,
  }
}
