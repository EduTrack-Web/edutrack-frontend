import { Minus, Plus, RotateCcw, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import {
  cropRectangle,
  displaySize,
  INITIAL_CROP,
  MAX_ZOOM,
  MIN_ZOOM,
  moveCrop,
  zoomCrop,
  type CropState,
  type ImageSize,
} from '@/shared/utils/imageCrop'
import { usePanZoomGestures } from '@/shared/viewmodels/usePanZoomGestures'
import { useTopLayer } from '@/shared/viewmodels/useTopLayer'

const OUTPUT_SIZE = 512
const ZOOM_STEP = 0.25
const MOVE_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-0.03, 0],
  ArrowRight: [0.03, 0],
  ArrowUp: [0, -0.03],
  ArrowDown: [0, 0.03],
}
const ICON_BUTTON = 'grid size-9 shrink-0 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-palette-900 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:opacity-40 dark:text-white/80 dark:hover:bg-white/10 dark:hover:text-white'

interface ImageCropDialogProps {
  file: File
  imageUrl: string
  onClose: (croppedFile: File | null) => void
}

export function ImageCropDialog({ file, imageUrl, onClose }: ImageCropDialogProps) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const [imageSize, setImageSize] = useState<ImageSize | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const [isApplying, setIsApplying] = useState(false)
  const [crop, setCrop] = useState<CropState>(INITIAL_CROP)

  const move = (dx: number, dy: number) => {
    if (imageSize) setCrop((current) => moveCrop(imageSize, current, dx, dy))
  }
  const zoomTo = (nextZoom: (zoom: number) => number) => {
    if (imageSize) setCrop((current) => zoomCrop(imageSize, current, nextZoom(current.zoom)))
  }

  usePanZoomGestures(frameRef, {
    onPan: (dx, dy) => {
      const width = frameRef.current?.clientWidth
      if (width) move(dx / width, dy / width)
    },
    onZoom: (factor) => zoomTo((zoom) => zoom * factor),
  })
  useTopLayer(
    dialogRef,
    () => { if (!isApplying) onClose(null) },
    (event) => {
      const step = MOVE_KEYS[event.key]
      if (!step || event.target instanceof HTMLInputElement) return
      event.preventDefault()
      move(step[0], step[1])
    },
  )

  const apply = async () => {
    const image = imageRef.current
    if (!image || !imageSize || isApplying) return
    setIsApplying(true)
    const { left, top, side } = cropRectangle(imageSize, crop)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.max(1, Math.min(OUTPUT_SIZE, Math.round(side)))
    canvas.getContext('2d')?.drawImage(image, left, top, side, side, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.92))
    if (!blob) {
      setHasFailed(true)
      setIsApplying(false)
      return
    }
    const extension = blob.type === 'image/webp' ? 'webp' : 'png'
    onClose(new File([blob], `${file.name.replace(/\.[^.]+$/, '') || 'avatar'}.${extension}`, { type: blob.type }))
  }

  const shown = imageSize ? displaySize(imageSize, crop.zoom) : null
  const isReady = Boolean(imageSize) && !hasFailed

  return createPortal(
    <div
      className="fixed inset-0 z-[98] grid place-items-center overflow-y-auto bg-black/60 p-3 backdrop-blur-xs"
      onMouseDown={(event) => event.stopPropagation()}
      role="presentation"
    >
      <section
        aria-labelledby="image-crop-title"
        aria-modal="true"
        className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl outline-none dark:border-[#213352] dark:bg-[#0b1424]"
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        <header className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-palette-950 dark:text-white" id="image-crop-title">{t('common.crop.title')}</h2>
          <button aria-label={t('common.crop.close')} className={ICON_BUTTON} disabled={isApplying} onClick={() => onClose(null)} type="button">
            <X aria-hidden="true" className="size-4.5" />
          </button>
        </header>

        <div
          aria-label={t('common.crop.frameAria')}
          className="relative mx-auto mt-3 aspect-square w-full max-w-72 cursor-move touch-none overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 select-none dark:bg-black dark:ring-white/10"
          ref={frameRef}
          role="group"
        >
          {!hasFailed && (
            <img
              alt={t('common.crop.previewAlt')}
              className="pointer-events-none absolute max-w-none"
              draggable={false}
              onError={() => setHasFailed(true)}
              onLoad={(event) => setImageSize({
                width: event.currentTarget.naturalWidth || 1,
                height: event.currentTarget.naturalHeight || 1,
              })}
              ref={imageRef}
              src={imageUrl}
              style={shown ? {
                width: `${shown.width * 100}%`,
                height: `${shown.height * 100}%`,
                left: `${50 + crop.x * 100}%`,
                top: `${50 + crop.y * 100}%`,
                transform: 'translate(-50%, -50%)',
              } : { opacity: 0 }}
            />
          )}
          {isReady && <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgb(2_6_23/0.55)] ring-2 ring-white/85" />}
          {hasFailed && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm font-semibold text-slate-600 dark:text-slate-300" role="alert">{t('common.crop.loadError')}</p>}
        </div>

        <p className="mt-2 text-center text-xs text-slate-500 dark:text-white/60">{t('common.crop.hint')}</p>

        <div className="mt-2 flex items-center gap-1.5">
          <button aria-label={t('common.crop.zoomOut')} className={ICON_BUTTON} disabled={!isReady || crop.zoom <= MIN_ZOOM} onClick={() => zoomTo((zoom) => zoom - ZOOM_STEP)} type="button"><Minus aria-hidden="true" className="size-4" /></button>
          <input
            aria-label={t('common.crop.zoomAria')}
            className="min-w-0 flex-1 accent-palette-900 dark:accent-palette-200"
            disabled={!isReady}
            max={MAX_ZOOM}
            min={MIN_ZOOM}
            onChange={(event) => {
              const zoom = Number(event.target.value)
              zoomTo(() => zoom)
            }}
            step={0.01}
            type="range"
            value={crop.zoom}
          />
          <button aria-label={t('common.crop.zoomIn')} className={ICON_BUTTON} disabled={!isReady || crop.zoom >= MAX_ZOOM} onClick={() => zoomTo((zoom) => zoom + ZOOM_STEP)} type="button"><Plus aria-hidden="true" className="size-4" /></button>
          <button aria-label={t('common.crop.reset')} className={ICON_BUTTON} disabled={!isReady} onClick={() => setCrop(INITIAL_CROP)} title={t('common.crop.reset')} type="button"><RotateCcw aria-hidden="true" className="size-4" /></button>
        </div>

        <div className="mt-4 flex justify-end gap-2.5">
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#213352] dark:bg-[#111d33] dark:text-white dark:hover:bg-[#172642]" disabled={isApplying} onClick={() => onClose(null)} type="button">{t('common.crop.cancel')}</button>
          <button className="inline-flex min-h-10 items-center justify-center rounded-xl bg-palette-900 px-5 text-sm font-semibold text-white transition hover:bg-palette-950 disabled:opacity-50 dark:bg-palette-200 dark:text-palette-950 dark:hover:bg-palette-100" disabled={!isReady || isApplying} onClick={() => void apply()} type="button">{t('common.crop.apply')}</button>
        </div>
      </section>
    </div>,
    document.body,
  )
}
