import { useEffect, useState } from 'react'

import { useChatPrivacyState } from '@/modules/chat/viewmodels/useChatPresence'

export const useChatComposerGuide = () => {
  const { composerGuideSeen, markComposerGuideSeen } = useChatPrivacyState()
  const [isVisible, setIsVisible] = useState(false)
  if (!composerGuideSeen && !isVisible) setIsVisible(true)

  useEffect(() => {
    if (!composerGuideSeen) markComposerGuideSeen()
  }, [composerGuideSeen, markComposerGuideSeen])

  return { isVisible, dismiss: () => setIsVisible(false) }
}
