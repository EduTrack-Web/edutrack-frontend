import { NOTE_TABLE_MAX_COLUMNS, NOTE_TABLE_MAX_ROWS } from '@/modules/notes/models/noteContentFormat'

const HEX_COLOR = /^#[0-9a-f]{6}$/i
const DEFAULT_COLORS = new Set(['', 'windowtext', 'currentcolor', 'inherit', 'initial', 'unset', 'canvastext'])

let colorContext: CanvasRenderingContext2D | null = null

export const toHexColor = (value: string): string | null => {
  const color = value.trim().toLowerCase()
  if (DEFAULT_COLORS.has(color)) return null
  if (HEX_COLOR.test(color)) return color
  colorContext ??= document.createElement('canvas').getContext('2d')
  if (!colorContext || !CSS.supports('color', color)) return null
  colorContext.fillStyle = color
  const resolved = String(colorContext.fillStyle)
  return HEX_COLOR.test(resolved) ? resolved : null
}

const BLOCKS = 'p, div, h1, h2, h3, h4, h5, h6, li'

const rowToParagraph = (row: HTMLTableRowElement): HTMLParagraphElement => {
  const paragraph = row.ownerDocument.createElement('p')
  Array.from(row.cells).forEach((cell, index) => {
    if (index > 0) paragraph.append(' | ')
    cell.querySelectorAll('br').forEach((node) => node.replaceWith(' '))
    cell.querySelectorAll(BLOCKS).forEach((node) => node.replaceWith(...node.childNodes, ' '))
    cell.querySelectorAll('ul, ol').forEach((node) => node.replaceWith(...node.childNodes))
    paragraph.append(...cell.childNodes)
  })
  return paragraph
}

const preToParagraphs = (pre: HTMLElement): HTMLParagraphElement[] =>
  (pre.textContent ?? '').replace(/\r?\n$/, '').split(/\r?\n/).map((line) => {
    const paragraph = pre.ownerDocument.createElement('p')
    paragraph.textContent = line.replace(/\t/g, '    ').replace(/^ +/, (spaces) => '\u00a0'.repeat(spaces.length))
    return paragraph
  })

const fitsNoteTable = (table: HTMLTableElement): boolean => {
  const rows = Array.from(table.rows)
  return !table.parentElement?.closest('table')
    && rows.length > 0
    && rows.length <= NOTE_TABLE_MAX_ROWS
    && rows.every((row) => Array.from(row.cells).reduce((total, cell) => total + cell.colSpan, 0) <= NOTE_TABLE_MAX_COLUMNS)
}

export const normalizePastedHtml = (html: string, isRich = false): string => {
  if (!/<(table|pre)\b/i.test(html)) return html
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  if (!isRich) parsed.querySelectorAll('pre').forEach((pre) => pre.replaceWith(...preToParagraphs(pre)))
  Array.from(parsed.querySelectorAll('table')).reverse().forEach((table) => {
    if (isRich && fitsNoteTable(table)) return
    table.replaceWith(...Array.from(table.rows).map(rowToParagraph))
  })
  return parsed.body.innerHTML
}
