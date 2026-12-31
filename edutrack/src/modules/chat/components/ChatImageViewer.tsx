import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from 'lucide-react'
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { ChatImage } from '@/modules/chat/components/ChatImage'
import type { ChatMessageAttachment, ChatUserSummary } from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { usePanZoomGestures } from '@/shared/viewmodels/usePanZoomGestures'
import { useTopLayer } from '@/shared/viewmodels/useTopLayer'

export interface ChatViewerImage {
  attachment: ChatMessageAttachment
  sender?: ChatUserSummary
  createdAt?: string
}

interface ChatImageViewerProps {
  images: ChatViewerImage[]
  currentId: string
  onSelect: (image: ChatViewerImage) => void
  onClose: () => void
}

const MAX_SCALE = 5
const INITIAL_VIEW = { scale: 1, x: 0, y: 0 }
const TOOL_CLASS = 'grid size-10 shrink-0 place-items-center rounded-full text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white disabled:opacity-35'

export function ChatImageViewer({ images, currentId, onSelect, onClose }: ChatImageViewerProps) {
  const { language, t } = useTranslation()
  const dialogRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const backdropPress = useRef<{ x: number; y: number } | null>(null)
  const [view, setView] = useState(INITIAL_VIEW)

  const index = images.findIndex((item) => item.attachment.id === currentId)
  const image = images[index]
  const previous = images[index - 1]
  const next = images[index + 1]

  const select = (target: ChatViewerImage | undefined) => {
    if (!target) return
    setView(INITIAL_VIEW)
    onSelect(target)
  }
  const zoomBy = (factor: number) => setView((current) => {
    const scale = Math.min(MAX_SCALE, Math.max(1, current.scale * factor))
    if (scale === 1) return INITIAL_VIEW
    const ratio = scale / current.scale
    return { scale, x: current.x * ratio, y: current.y * ratio }
  })

  usePanZoomGestures(stageRef, {
    onPan: (dx, dy) => setView((current) => {
      const stage = stageRef.current
      if (!stage || current.scale === 1) return current
      const limitX = (stage.clientWidth * (current.scale - 1)) / 2
      const limitY = (stage.clientHeight * (current.scale - 1)) / 2
      return {
        scale: current.scale,
        x: Math.min(limitX, Math.max(-limitX, current.x + dx)),
        y: Math.min(limitY, Math.max(-limitY, current.y + dy)),
      }
    }),
    onZoom: zoomBy,
  })
  useTopLayer(dialogRef, onClose, (event) => {
    if (event.key === 'ArrowLeft') select(previous)
    if (event.key === 'ArrowRight') select(next)
    if (event.key === '+' || event.key === '=') zoomBy(1.5)
    if (event.key === '-') zoomBy(1 / 1.5)
  })

  if (!image) return null
  const { attachment, createdAt, sender } = image
  const caption = [
    sender?.fullName,
    createdAt && new Date(createdAt).toLocaleString(interfaceLocale(language), { dateStyle: 'short', timeStyle: 'short' }),
  ].filter(Boolean).join(' · ')

  return createPortal(
    <div
      aria-label={t('chat.viewer.title')}
      aria-modal="true"
      className="fixed inset-0 z-[97] flex flex-col bg-black/60 text-white backdrop-blur-md outline-none"
      onMouseDown={(event) => event.stopPropagation()}
      ref={dialogRef}
      role="dialog"
      tabIndex={-1}
    >
      <header className="flex h-14 shrink-0 items-center gap-1 px-2 sm:px-4">
        <div className="min-w-0 flex-1 pl-1">
          <p className="truncate text-sm font-bold">{attachment.originalName}</p>
          <p className="truncate text-[11px] text-white/85">
            {images.length > 1 && `${index + 1}/${images.length}`}{images.length > 1 && caption ? ' · ' : ''}{caption}
          </p>
        </div>
        <button aria-label={t('chat.viewer.zoomOut')} className={TOOL_CLASS} disabled={view.scale <= 1} onClick={() => zoomBy(1 / 1.5)} type="button"><ZoomOut aria-hidden="true" className="size-5" /></button>
        <button aria-label={t('chat.viewer.zoomIn')} className={TOOL_CLASS} disabled={view.scale >= MAX_SCALE} onClick={() => zoomBy(1.5)} type="button"><ZoomIn aria-hidden="true" className="size-5" /></button>
        <a aria-label={t('chat.content.download')} className={TOOL_CLASS} download={attachment.originalName} href={chatApi.getAttachmentUrl(attachment.id, true)}><Download aria-hidden="true" className="size-5" /></a>
        <button aria-label={t('chat.viewer.close')} className={TOOL_CLASS} onClick={onClose} type="button"><X aria-hidden="true" className="size-5" /></button>
      </header>

      <div
        className={`relative min-h-0 flex-1 touch-none overflow-hidden select-none ${view.scale > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
        onClick={(event) => {
          const press = backdropPress.current
          if (press && view.scale === 1 && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 6) onClose()
        }}
        onDoubleClick={() => { if (view.scale > 1) setView(INITIAL_VIEW); else zoomBy(2.5) }}
        onPointerDown={(event) => {
          backdropPress.current = event.target === event.currentTarget ? { x: event.clientX, y: event.clientY } : null
        }}
        ref={stageRef}
      >
        <div
          className="pointer-events-none absolute inset-0 grid place-items-center p-2 sm:px-16 sm:pb-6 [&>button]:pointer-events-auto [&>button]:rounded-2xl [&>button]:bg-white dark:[&>button]:bg-[#111d33]"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
        >
          <ChatImage
            alt={attachment.originalName}
            frameClassName="pointer-events-auto relative grid max-h-full min-h-16 min-w-16 max-w-full place-items-center"
            imageClassName="block max-h-[calc(100dvh-5.5rem)] max-w-full rounded-lg object-contain"
            key={attachment.id}
            skeletonClassName="rounded-lg bg-white/10"
            url={chatApi.getAttachmentUrl(attachment.id)}
          />
        </div>
        {previous && <button aria-label={t('chat.viewer.previous')} className={`${TOOL_CLASS} absolute top-1/2 left-2 -translate-y-1/2 bg-black/45`} onClick={() => select(previous)} type="button"><ChevronLeft aria-hidden="true" className="size-6" /></button>}
        {next && <button aria-label={t('chat.viewer.next')} className={`${TOOL_CLASS} absolute top-1/2 right-2 -translate-y-1/2 bg-black/45`} onClick={() => select(next)} type="button"><ChevronRight aria-hidden="true" className="size-6" /></button>}
      </div>
    </div>,
    document.body,
  )
}
