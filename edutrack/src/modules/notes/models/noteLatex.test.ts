import { describe, expect, it } from 'vitest'

import { hasLatex, splitLatex, unwrapLatex } from './noteLatex'

const CHAT_GPT = String.raw`\[
\begin{aligned}
\sin\widehat{MAN}&=\frac{MN}{AN}\\[5pt]
\Rightarrow AN&=\frac{MN}{\sin\widehat{MAN}}
\end{aligned}
\]`

describe('splitLatex', () => {
  it('reads a multi-line formula copied from ChatGPT', () => {
    const [formula, ...rest] = splitLatex(CHAT_GPT)
    expect(rest).toEqual([])
    expect(formula).toMatchObject({ isBlock: true, latex: expect.stringMatching(/^\\begin\{aligned\}[\s\S]+\\\\\[5pt\][\s\S]+\\end\{aligned\}$/) })
  })

  it('keeps the text around inline and block formulas', () => {
    expect(splitLatex(String.raw`Ta có \(a^2\) và $b_1$ nên $$c=1$$ xong`)).toEqual([
      { text: 'Ta có ' }, { latex: 'a^2', isBlock: false }, { text: ' và ' }, { latex: 'b_1', isBlock: false },
      { text: ' nên ' }, { latex: 'c=1', isBlock: true }, { text: ' xong' },
    ])
    expect(splitLatex(String.raw`\begin{pmatrix}1&2\end{pmatrix}`)).toEqual([{ latex: String.raw`\begin{pmatrix}1&2\end{pmatrix}`, isBlock: true }])
  })

  it.each([
    'Giá $5 và $10', '$5-$10', '$HOME/$PATH', 'echo $a $b', 'mảng [1, 2]', 'f(x) (y)', '$$', String.raw`\[ \]`, 'US$20 = 500k, US$30',
  ])('leaves ordinary text alone: %s', (value) => expect(hasLatex(value)).toBe(false))
})

describe('unwrapLatex', () => {
  it('removes the delimiters around a single formula only', () => {
    expect(unwrapLatex(String.raw` \[x^2\] `)).toEqual({ latex: 'x^2', isBlock: true })
    expect(unwrapLatex(String.raw`\frac{1}{2}`)).toEqual({ latex: String.raw`\frac{1}{2}` })
    expect(unwrapLatex(String.raw`\(a\) và \(b\)`)).toEqual({ latex: String.raw`\(a\) và \(b\)` })
  })
})
