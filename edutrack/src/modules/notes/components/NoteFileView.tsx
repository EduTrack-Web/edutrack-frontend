import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { Download, FileText, LoaderCircle, Play } from 'lucide-react'
import { useEffect, useState } from 'react'

import { interfaceLocale } from '@/modules/i18n/services/translator'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NoteFileOptions } from '@/modules/notes/components/noteRichExtensions'
import { formatFileSize } from '@/modules/notes/models/noteContentFormat'
import { notesApi } from '@/modules/notes/services/notesApi'
import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'

const buttonClass = 'inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-palette-200/80 bg-white/90 px-3 text-xs font-semibold text-palette-900 transition hover:bg-palette-50 focus-visible:outline-2 focus-visible:outline-palette-700 disabled:opacity-60 dark:border-white/15 dark:bg-white/10 dark:text-palette-100 dark:hover:bg-white/20'

export function NoteFileView({ node, extension, selected }: NodeViewProps) {
  const { language, t } = useTranslation()
  const { showToast } = useToast()
  const { noteId } = extension.options as NoteFileOptions
  const { fileId, name, size, mimeType } = node.attrs as { fileId: string; name: string; size: number; mimeType: string }
  const isVideo = mimeType.startsWith('video/')
  const [busyAction, setBusyAction] = useState<'play' | 'download' | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)

  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl) }, [videoUrl])

  const load = async (action: 'play' | 'download') => {
    if (busyAction) return
    setBusyAction(action)
    try {
      const url = URL.createObjectURL(await notesApi.getFile(noteId, fileId))
      if (action === 'play') {
        setVideoUrl(url)
        return
      }
      const link = document.createElement('a')
      link.href = url
      link.download = name
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : t('notes.files.openError'), 'error')
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <NodeViewWrapper className={`note-file${selected ? ' is-selected' : ''}`} contentEditable={false}>
      {videoUrl && <video autoPlay className="note-file-video" controls playsInline src={videoUrl} title={name} />}
      <div className="flex min-w-0 flex-wrap items-center gap-2.5 p-2.5" data-drag-handle="">
        <FileText aria-hidden="true" className="size-6 shrink-0" />
        <div className="min-w-0 flex-1 basis-32">
          <p className="note-file-name">{name}</p>
          <p className="note-file-size">{formatFileSize(size, interfaceLocale(language))}</p>
        </div>
        <div className="flex gap-2">
          {isVideo && !videoUrl && (
            <button aria-label={t('notes.files.playAria', { name })} className={buttonClass} disabled={busyAction !== null} onClick={() => void load('play')} type="button">
              {busyAction === 'play' ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Play aria-hidden="true" className="size-4" />}
              {t('notes.files.play')}
            </button>
          )}
          <button aria-label={t('notes.files.downloadAria', { name })} className={buttonClass} disabled={busyAction !== null} onClick={() => void load('download')} type="button">
            {busyAction === 'download' ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Download aria-hidden="true" className="size-4" />}
            <span className="hidden sm:inline">{t('notes.files.download')}</span>
          </button>
        </div>
      </div>
    </NodeViewWrapper>
  )
}
