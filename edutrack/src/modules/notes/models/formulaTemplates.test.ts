import { describe, expect, it } from 'vitest'

import { renderFormula } from '@/modules/notes/components/formulaRenderer'
import { FORMULA_GROUPS, showFormulaTemplate, splitFormulaTemplate } from './formulaTemplates'

const templates = FORMULA_GROUPS.flatMap((group) => group.templates).map((template) => ({ template, show: showFormulaTemplate(template) }))

describe('formula templates', () => {
  it.each(templates)('renders $show before and after inserting', ({ template, show }) => {
    expect(renderFormula(show, false)).toContain('katex')
    const { before, after } = splitFormulaTemplate(template)
    expect(renderFormula(before + after, true)).toContain('katex')
  })

  it('has no duplicates and puts the caret in the slot', () => {
    expect(new Set(templates.map(({ show }) => show)).size).toBe(templates.length)
    expect(splitFormulaTemplate(String.raw`\sqrt{@}`)).toEqual({ before: String.raw`\sqrt{`, after: '}' })
  })
})
