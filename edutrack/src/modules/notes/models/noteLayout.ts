import type { InterfaceLanguage } from '@/modules/i18n/models/i18n.types'
import { interfaceLocale, translate } from '@/modules/i18n/services/translator'
import type { NoteContentNode, NoteSummary } from '@/modules/notes/models/notes.types'

export interface NoteCardTimestamp {
  compact: string
  full: string
  tooltip: string
}

const CARD_GAP_PX = 10
const CARD_BASE_HEIGHT_PX = 78
const CARD_SECOND_TITLE_LINE_PX = 20
const CARD_PREVIEW_MAX_HEIGHT_PX = 108
const CARD_PREVIEW_LINE_HEIGHT_PX = 22
const CARD_PREVIEW_IMAGE_HEIGHT_PX = 86
const CARD_PREVIEW_CHARS_PER_LINE = 28
const CARD_TAG_ROW_HEIGHT_PX = 32
const CARD_EXTRA_TAG_ROW_PX = 24

const pad2 = (value: number): string => String(value).padStart(2, '0')

const extractInlineMetrics = (nodes: readonly NoteContentNode[] = []): { chars: number; breaks: number } => {
  let chars = 0
  let breaks = 0
  for (const node of nodes) {
    if (node.type === 'text') {
      chars += (node.text ?? '').length
    } else if (node.type === 'hardBreak') {
      breaks += 1
    } else if (node.content) {
      const nested = extractInlineMetrics(node.content)
      chars += nested.chars
      breaks += nested.breaks
    }
  }
  return { chars, breaks }
}

const estimatePreviewNodesHeight = (nodes: readonly NoteContentNode[] = []): number => {
  let height = 0
  for (const node of nodes) {
    if (height >= CARD_PREVIEW_MAX_HEIGHT_PX) return CARD_PREVIEW_MAX_HEIGHT_PX
    if (node.type === 'image') {
      height += CARD_PREVIEW_IMAGE_HEIGHT_PX
      continue
    }
    if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
      height += estimatePreviewNodesHeight(node.content)
      continue
    }
    if (node.type === 'listItem' || node.type === 'taskItem') {
      height += estimatePreviewNodesHeight(node.content) || CARD_PREVIEW_LINE_HEIGHT_PX
      continue
    }
    if (node.type === 'paragraph' || node.type === 'heading') {
      const { chars, breaks } = extractInlineMetrics(node.content)
      const wrappedLines = Math.max(1, Math.ceil(chars / CARD_PREVIEW_CHARS_PER_LINE) + breaks)
      height += wrappedLines * CARD_PREVIEW_LINE_HEIGHT_PX
      continue
    }
    if (node.content) {
      height += estimatePreviewNodesHeight(node.content)
    }
  }
  return Math.min(CARD_PREVIEW_MAX_HEIGHT_PX, height)
}

export const estimateNoteCardHeight = (note: NoteSummary & { tags?: readonly unknown[] }): number => {
  let height = CARD_BASE_HEIGHT_PX
  if (note.title.trim().length > 26) {
    height += CARD_SECOND_TITLE_LINE_PX
  }
  const previewHeight = note.preview
    ? estimatePreviewNodesHeight(note.contentPreview.content) || CARD_PREVIEW_LINE_HEIGHT_PX
    : CARD_PREVIEW_LINE_HEIGHT_PX
  height += previewHeight
  const tagCount = Array.isArray(note.tags) ? note.tags.length : 0
  if (tagCount > 0) {
    height += CARD_TAG_ROW_HEIGHT_PX
    if (tagCount > 3) height += CARD_EXTRA_TAG_ROW_PX
  }
  return height
}

export const sortNotesNewestFirst = <T extends NoteSummary>(notes: T[]): T[] =>
  [...notes].sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt))

export const getNotesColumnCountForWidth = (containerWidth: number): number => {
  if (containerWidth >= 880) return 4
  if (containerWidth >= 620) return 3
  return 2
}

export const distributeNotesIntoColumns = <T extends NoteSummary>(
  notes: T[],
  columnCount: number,
  measuredHeights?: Readonly<Record<string, number>>,
): T[][] => {
  const safeColumnCount = Math.max(1, Math.floor(columnCount))
  const columns = Array.from({ length: safeColumnCount }, () => [] as T[])
  const columnHeights = Array.from({ length: safeColumnCount }, () => 0)

  notes.forEach((note) => {
    let shortestColumnIndex = 0
    for (let index = 1; index < safeColumnCount; index += 1) {
      if ((columnHeights[index] ?? 0) < (columnHeights[shortestColumnIndex] ?? 0)) {
        shortestColumnIndex = index
      }
    }
    columns[shortestColumnIndex]?.push(note)
    const measured = measuredHeights?.[note.id]
    const cardHeight = typeof measured === 'number' && Number.isFinite(measured) && measured > 0
      ? measured
      : estimateNoteCardHeight(note as NoteSummary & { tags?: readonly unknown[] })
    columnHeights[shortestColumnIndex] = (columnHeights[shortestColumnIndex] ?? 0) + cardHeight + CARD_GAP_PX
  })

  return columns
}

export const formatNoteCardTimestamp = (
  value: string,
  now: Date = new Date(),
  language: InterfaceLanguage = 'VI',
): NoteCardTimestamp => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return { compact: '', full: '', tooltip: '' }
  }
  const time = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  const dayMonth = `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`
  const isSameYear = date.getFullYear() === now.getFullYear()
  const isSameDay = isSameYear && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
  const formatted = new Intl.DateTimeFormat(interfaceLocale(language), {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
  const tooltip = translate(language, 'notes.layout.updatedAt', { time: formatted })

  if (isSameDay) {
    return { compact: time, full: translate(language, 'notes.layout.todayAt', { time }), tooltip }
  }
  if (isSameYear) {
    return { compact: dayMonth, full: `${dayMonth} · ${time}`, tooltip }
  }
  const fullDate = `${dayMonth}/${date.getFullYear()}`
  return { compact: fullDate, full: fullDate, tooltip }
}
