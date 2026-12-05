import { useCallback, useEffect, useRef, useState } from 'react'
import { validateChatAttachment } from '@/modules/chat/models/chatMessageValidation'

export function useChatAttachmentDraft() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [attachmentError, setAttachmentError] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)

  const revokePreviewUrl = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
  }, [])

  useEffect(() => () => revokePreviewUrl(), [revokePreviewUrl])

  const selectFile = useCallback(
    (file: File | null): boolean => {
      if (!file) {
        revokePreviewUrl()
        setSelectedFile(null)
        setPreviewUrl(null)
        setAttachmentError(null)
        return false
      }
      const error = validateChatAttachment(file)
      if (error) {
        setAttachmentError(error)
        return false
      }
      revokePreviewUrl()
      const nextUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null
      previewUrlRef.current = nextUrl
      setSelectedFile(file)
      setPreviewUrl(nextUrl)
      setAttachmentError(null)
      return true
    },
    [revokePreviewUrl],
  )

  const clearAttachment = useCallback(() => {
    revokePreviewUrl()
    setSelectedFile(null)
    setPreviewUrl(null)
    setAttachmentError(null)
  }, [revokePreviewUrl])

  return {
    selectedFile,
    previewUrl,
    attachmentError,
    setAttachmentError,
    selectFile,
    clearAttachment,
  }
}
