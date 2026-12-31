import { Fragment, Slice, type Node as ProseMirrorNode, type ResolvedPos } from '@tiptap/pm/model'

import { NOTE_FORMULA_MAX_LENGTH, NOTE_TABLE_MAX_COLUMNS, NOTE_TABLE_MAX_ROWS } from '@/modules/notes/models/noteContentFormat'
import { splitLatex, unwrapLatex } from '@/modules/notes/models/noteLatex'

const HEX_COLOR = /^#[0-9a-f]{6}$/i
const DEFAULT_COLORS = new Set(['', 'windowtext', 'currentcolor', 'inherit', 'initial', 'unset', 'canvastext'])

let colorContext: CanvasRenderingContext2D | null = null

export const toHexColor = (value: string): string | null => {
  const color = value.trim().toLowerCase()
  if (DEFAULT_COLORS.has(color) || color.includes('var(')) return null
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

const channelsOf = (hex: string): number[] => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16))

// Đen/trắng của trang nguồn chỉ là màu mặc định, bỏ đi để chữ theo nền ghi chú
const isPageDefaultColor = (hex: string): boolean => {
  const channels = channelsOf(hex)
  const [low, high] = [Math.min(...channels), Math.max(...channels)]
  return high - low <= 24 && (high <= 51 || low >= 224)
}

const dropDefaultTextColors = (parsed: Document) => {
  parsed.querySelectorAll<HTMLElement>('[style*="color" i]').forEach((element) => {
    const color = toHexColor(element.style.color)
    if (color && isPageDefaultColor(color)) element.style.removeProperty('color')
  })
}

// Excel để màu ô trong thẻ <style> thay vì ngay trên ô
const inlineTableStyles = (parsed: Document) => {
  const css = Array.from(parsed.querySelectorAll('style')).map((style) => style.textContent).join('\n')
  if (!/background/i.test(css)) return
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  for (const rule of sheet.cssRules) {
    if (!(rule instanceof CSSStyleRule) || !rule.style.backgroundColor) continue
    parsed.querySelectorAll<HTMLElement>(rule.selectorText).forEach((element) => {
      if (element.matches('td, th, tr') && !element.style.backgroundColor) element.style.backgroundColor = rule.style.backgroundColor
    })
  }
}

const keepCellBackgrounds = (table: HTMLTableElement) => {
  for (const row of table.rows) {
    for (const cell of row.cells) {
      const sources = [cell, row, row.parentElement].filter((element) => element !== null)
      const background = sources
        .map((element) => toHexColor(element.style.backgroundColor || (element.getAttribute('bgcolor') ?? '')))
        .find((color) => color !== null)
      cell.style.backgroundColor = background && Math.min(...channelsOf(background)) < 250 ? background : ''
    }
  }
}

const formulaElement = (parsed: Document, latex: string, isBlock: boolean): HTMLElement => {
  const element = parsed.createElement(isBlock ? 'div' : 'span')
  element.dataset.noteFormula = isBlock ? 'mathBlock' : 'mathInline'
  element.dataset.latex = latex
  element.textContent = latex
  return element
}

const INLINE_ONLY = 'li, blockquote'
const LEAF_BLOCKS = 'p, div'
const NESTED_BLOCKS = 'p, div, ul, ol, table, pre, blockquote'

const convertRenderedFormulas = (parsed: Document, allowBlock: boolean) => {
  parsed.querySelectorAll('annotation[encoding="application/x-tex"]').forEach((annotation) => {
    const latex = annotation.textContent?.trim() ?? ''
    const rendered = ['.katex-display', '.katex', 'mjx-container', '.mwe-math-element', 'math']
      .map((selector) => annotation.closest(selector)).find((element) => element !== null)
    if (!rendered || !latex || latex.length > NOTE_FORMULA_MAX_LENGTH) return
    const isBlock = rendered.matches('.katex-display, [display="true"], [display="block"]') && allowBlock && !rendered.closest(INLINE_ONLY)
    const parent = rendered.parentElement
    const isAlone = parent?.tagName === 'P' && parent.textContent === rendered.textContent
    const target = isBlock && isAlone ? parent : rendered
    target.replaceWith(formulaElement(parsed, latex, isBlock))
  })
}

const linesOf = (element: HTMLElement): string => {
  const copy = element.cloneNode(true) as HTMLElement
  copy.querySelectorAll('br').forEach((node) => node.replaceWith('\n'))
  return (copy.textContent ?? '').replace(/\u00a0/g, ' ')
}

const convertLatexText = (parsed: Document, allowBlock: boolean) => {
  if (!/\\[[(]|\$|\\begin\{/.test(parsed.body.textContent ?? '')) return
  const isLeaf = (element: Element | null): element is HTMLElement =>
    element !== null && element.matches(LEAF_BLOCKS) && !element.querySelector(NESTED_BLOCKS) && !element.closest('[data-note-formula], pre')

  parsed.querySelectorAll<HTMLElement>(LEAF_BLOCKS).forEach((block) => {
    if (!block.isConnected || !isLeaf(block)) return
    let text = linesOf(block)
    if (!/^\s*(\\\[|\$\$|\\begin\{)/.test(text)) return
    const rest: HTMLElement[] = []
    let next = block.nextElementSibling
    while (unwrapLatex(text).isBlock === undefined && rest.length < 60 && isLeaf(next)) {
      rest.push(next)
      text += `\n${linesOf(next)}`
      next = next.nextElementSibling
    }
    const { latex, isBlock } = unwrapLatex(text)
    if (isBlock === undefined) return
    rest.forEach((element) => element.remove())
    const canBlock = allowBlock && !block.closest(INLINE_ONLY)
    block.replaceWith(formulaElement(parsed, latex, canBlock))
  })

  const walker = parsed.createTreeWalker(parsed.body, NodeFilter.SHOW_TEXT)
  const texts: Text[] = []
  while (walker.nextNode()) texts.push(walker.currentNode as Text)
  for (const text of texts) {
    if (text.parentElement?.closest('pre, code, [data-note-formula]')) continue
    const parts = splitLatex(text.data)
    if (!parts.some((part) => 'latex' in part)) continue
    const canBlock = allowBlock && !text.parentElement?.closest(INLINE_ONLY)
    const paragraph = text.parentElement?.closest('p')
    text.replaceWith(...parts.map((part) => ('text' in part ? part.text : formulaElement(parsed, part.latex, part.isBlock && canBlock))))
    if (paragraph?.querySelector('div')) {
      const wrapper = parsed.createElement('div')
      wrapper.append(...paragraph.childNodes)
      paragraph.replaceWith(wrapper)
    }
  }
}

export const allowsFormulaBlock = ($position: ResolvedPos): boolean => {
  for (let depth = $position.depth; depth > 0; depth -= 1) {
    if (['listItem', 'taskItem', 'blockquote'].includes($position.node(depth).type.name)) return false
  }
  return true
}

export const latexTextToSlice = (value: string, $context: ResolvedPos): Slice | null => {
  const parts = splitLatex(value.replace(/\r\n?/g, '\n'))
  const { mathInline, mathBlock, paragraph } = $context.doc.type.schema.nodes
  if (!mathInline || !mathBlock || !paragraph || !parts.some((part) => 'latex' in part)) return null
  const marks = $context.marks()
  const canBlock = allowsFormulaBlock($context)
  const blocks: ProseMirrorNode[] = []
  let line: ProseMirrorNode[] = []
  const endLine = () => {
    if (line.length > 0) blocks.push(paragraph.create(null, line))
    line = []
  }
  for (const part of parts) {
    if ('text' in part) {
      part.text.split(/\n+/).forEach((text, index) => {
        if (index > 0) endLine()
        if (text && (line.length > 0 || text.trim())) line.push($context.doc.type.schema.text(text, marks))
      })
    } else if (part.isBlock && canBlock) {
      endLine()
      blocks.push(mathBlock.create({ latex: part.latex }))
    } else line.push(mathInline.create({ latex: part.latex }, null, marks))
  }
  endLine()
  return new Slice(Fragment.fromArray(blocks), blocks[0]?.isTextblock ? 1 : 0, blocks.at(-1)?.isTextblock ? 1 : 0)
}

export const normalizePastedHtml = (html: string, isRich = false, allowBlock = true): string => {
  const isOwnContent = /\bdata-pm-slice\b/.test(html)
  if (isOwnContent && !/<(table|pre)\b/i.test(html)) return html
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  if (!isOwnContent) {
    dropDefaultTextColors(parsed)
    if (isRich) {
      inlineTableStyles(parsed)
      convertRenderedFormulas(parsed, allowBlock)
      convertLatexText(parsed, allowBlock)
    }
  }
  if (!isRich) parsed.querySelectorAll('pre').forEach((pre) => pre.replaceWith(...preToParagraphs(pre)))
  Array.from(parsed.querySelectorAll('table')).reverse().forEach((table) => {
    if (isRich && fitsNoteTable(table)) {
      if (!isOwnContent) keepCellBackgrounds(table)
      return
    }
    table.replaceWith(...Array.from(table.rows).map(rowToParagraph))
  })
  return parsed.body.innerHTML
}
