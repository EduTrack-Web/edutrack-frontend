import type { NoteContentNode } from '@/modules/notes/models/notes.types'

export const NOTE_CONTENT_FORMAT = 2
export const NOTE_INDENT_MAX = 6
export const NOTE_FORMULA_MAX_LENGTH = 2_000
export const NOTE_TABLE_MAX_ROWS = 100
export const NOTE_TABLE_MAX_COLUMNS = 20

const LINK_MAX_LENGTH = 2_048
const LINK_PROTOCOLS = ['http:', 'https:', 'mailto:']
const EXTENDED_TYPES = new Set(['blockquote', 'codeBlock', 'horizontalRule', 'table', 'noteFile', 'mathInline', 'mathBlock'])
const EXTENDED_MARKS = new Set(['strike', 'highlight', 'link'])
const EXTENDED_ATTRS = ['textAlign', 'indent', 'align', 'background']

export const usesExtendedContent = (node: NoteContentNode): boolean =>
  EXTENDED_TYPES.has(node.type)
  || Boolean(node.marks?.some((mark) => EXTENDED_MARKS.has(mark.type)))
  || EXTENDED_ATTRS.some((key) => Boolean(node.attrs?.[key]))
  || Boolean(node.content?.some(usesExtendedContent))

export const compactNoteContent = (node: NoteContentNode): NoteContentNode => {
  const { attrs, content, ...rest } = node
  const kept = Object.entries(attrs ?? {}).filter(([key, value]) => !EXTENDED_ATTRS.includes(key) || Boolean(value))
  return {
    ...rest,
    ...(kept.length > 0 ? { attrs: Object.fromEntries(kept) } : {}),
    ...(content ? { content: content.map(compactNoteContent) } : {}),
  }
}

export const isSafeLink = (value: string | undefined): boolean => {
  if (!value || value.length > LINK_MAX_LENGTH) return false
  try {
    return LINK_PROTOCOLS.includes(new URL(value).protocol)
  } catch {
    return false
  }
}

export const toLinkAddress = (value: string): string | null => {
  const input = value.trim()
  if (!input || /\s/.test(input)) return null
  const hasScheme = /^[a-z][a-z\d+.-]*:(?!\d)/i.test(input)
  const address = hasScheme ? input : /^[^/@]+@[^/@]+\.[^/@]+$/.test(input) ? `mailto:${input}` : `https://${input}`
  if (!isSafeLink(address)) return null
  const url = new URL(address)
  if (url.protocol !== 'mailto:' && !url.hostname.includes('.') && url.hostname !== 'localhost') return null
  return url.href.length <= LINK_MAX_LENGTH ? url.href : null
}

export const formatFileSize = (bytes: number, locale: string): string => {
  const [value, unit] = bytes >= 1024 * 1024 ? [bytes / (1024 * 1024), 'MB'] : [Math.max(1, bytes / 1024), 'KB']
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: unit === 'MB' ? 1 : 0 }).format(value)} ${unit}`
}
