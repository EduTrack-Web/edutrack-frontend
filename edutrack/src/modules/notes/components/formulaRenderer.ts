import katex from 'katex'
import 'katex/contrib/mhchem'
import 'katex/dist/katex.min.css'

export const renderFormula = (latex: string, isBlock: boolean): string =>
  katex.renderToString(latex, { displayMode: isBlock, throwOnError: true, trust: false, strict: false, maxSize: 20, maxExpand: 500 })
