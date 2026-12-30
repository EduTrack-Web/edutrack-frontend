import { NOTE_FORMULA_MAX_LENGTH } from '@/modules/notes/models/noteContentFormat'

export type LatexPart = { text: string } | { latex: string; isBlock: boolean }

const ENVIRONMENTS = 'aligned|align|gathered|gather|equation|alignat|cases|array|[pbvBV]?matrix|split'
const FORMULA = new RegExp([
  String.raw`\\\[([\s\S]+?)\\\]`,
  String.raw`\$\$([\s\S]+?)\$\$`,
  String.raw`\\\(([\s\S]+?)\\\)`,
  String.raw`(?<![\\$\w])\$(?![\s$])([^$\n]+?)(?<![\s\\])\$(?![\w$])`,
  String.raw`(\\begin\{(${ENVIRONMENTS})(\*?)\}[\s\S]+?\\end\{\6\7\})`,
].join('|'), 'g')
const MATH_HINT = /[\\^_=]|^[a-zA-Z]$/

export const splitLatex = (value: string): LatexPart[] => {
  const parts: LatexPart[] = []
  let end = 0
  for (const match of value.matchAll(FORMULA)) {
    const [whole, bracket, dollars, inline, dollar, environment] = match
    const latex = (bracket ?? dollars ?? inline ?? dollar ?? environment ?? '').trim()
    if (!latex || latex.length > NOTE_FORMULA_MAX_LENGTH || (dollar !== undefined && !MATH_HINT.test(latex))) continue
    if (match.index > end) parts.push({ text: value.slice(end, match.index) })
    parts.push({ latex, isBlock: inline === undefined && dollar === undefined })
    end = match.index + whole.length
  }
  if (end < value.length) parts.push({ text: value.slice(end) })
  return parts
}

export const hasLatex = (value: string): boolean => splitLatex(value).some((part) => 'latex' in part)

export const unwrapLatex = (value: string): { latex: string; isBlock?: boolean } => {
  const parts = splitLatex(value).filter((part) => 'latex' in part || part.text.trim())
  const [first] = parts
  return parts.length === 1 && first && 'latex' in first ? first : { latex: value.trim() }
}
