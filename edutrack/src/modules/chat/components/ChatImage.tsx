import { useEffect, useRef, useState } from 'react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { renewSession } from '@/shared/api/httpClient'

const RETRY_DELAYS_MS = [0, 1_500, 4_000] as const

interface ChatImageProps {
  alt: string
  preview?: string
  url?: string
  frameClassName?: string
  imageClassName?: string
  skeletonClassName?: string
  onOpen?: () => void
}

// <img> skips the API client, so an expired session has to be renewed here before asking again.
export function ChatImage({
  alt,
  preview,
  url,
  frameClassName = 'relative block',
  imageClassName = 'block max-h-80 min-h-16 min-w-24 max-w-full object-contain',
  skeletonClassName = 'bg-slate-200 dark:bg-[#172642]',
  onOpen,
}: ChatImageProps) {
  const { t } = useTranslation()
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const timerRef = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  const reload = async (delay: number) => {
    await renewSession()
    timerRef.current = window.setTimeout(() => setAttempt((current) => current + 1), delay)
  }
  const handleError = () => {
    const delay = url ? RETRY_DELAYS_MS[attempt] : undefined
    setStatus(delay === undefined ? 'failed' : 'loading')
    if (delay !== undefined) void reload(delay)
  }
  const source = attempt === 0 ? preview ?? url : `${url}?retry=${attempt}`

  if (status === 'failed') {
    return (
      <button
        className="grid min-h-28 w-56 max-w-full place-items-center gap-1 p-3 text-center text-xs font-bold text-palette-900 dark:text-palette-200"
        onClick={() => {
          setStatus('loading')
          setAttempt((current) => current + 1)
        }}
        type="button"
      >
        <span className="text-slate-600 dark:text-slate-300">{t('chat.content.imageFailed')}</span>
        <span className="underline underline-offset-2">{t('chat.content.imageRetry')}</span>
      </button>
    )
  }

  const image = (
    <>
      {status === 'loading' && (
        <span aria-hidden="true" className={`absolute inset-0 animate-pulse ${skeletonClassName}`} />
      )}
      <img
        alt={alt}
        className={`${imageClassName} ${status === 'loading' ? 'opacity-0' : ''}`}
        draggable={false}
        key={source}
        loading="lazy"
        onError={handleError}
        onLoad={() => setStatus('ready')}
        src={source}
      />
    </>
  )

  return onOpen ? (
    <button
      aria-label={t('chat.viewer.openAria', { name: alt })}
      className={`${frameClassName} cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-palette-700`}
      onClick={onOpen}
      type="button"
    >
      {image}
    </button>
  ) : <span className={frameClassName}>{image}</span>
}
