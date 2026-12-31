/** Mẫu có dạng [phần chèn vào, phần hiển thị] khi hai phần khác nhau */
export type FormulaTemplate = string | readonly [insert: string, show: string]
export type FormulaGroup = 'basic' | 'algebra' | 'calculus' | 'geometry' | 'matrix' | 'statistics' | 'science' | 'symbols'

// "@" là chỗ đặt con trỏ, phần đang chọn được đưa vào đó
const SLOT = '@'

export const FORMULA_GROUPS: ReadonlyArray<{ key: FormulaGroup; templates: readonly FormulaTemplate[] }> = [
  {
    key: 'basic',
    templates: [
      [String.raw`\frac{@}{}`, String.raw`\frac{a}{b}`], ['^{@}', 'x^n'], ['_{@}', 'x_n'], ['_{@}^{}', 'x_i^n'], String.raw`\sqrt{@}`, String.raw`\sqrt[n]{@}`,
      String.raw`\left( @ \right)`, String.raw`\left[ @ \right]`, String.raw`\left\{ @ \right\}`, String.raw`\left| @ \right|`,
      String.raw`\underbrace{@}_{n}`, String.raw`\overline{@}`, String.raw`\boxed{@}`, [String.raw`\text{@}`, String.raw`\text{abc}`],
    ],
  },
  {
    key: 'algebra',
    templates: [
      String.raw`(a + b)^2 = a^2 + 2ab + b^2`, String.raw`a^2 - b^2 = (a - b)(a + b)`, String.raw`ax^2 + bx + c = 0`,
      String.raw`\Delta = b^2 - 4ac`, String.raw`x_{1,2} = \frac{-b \pm \sqrt{\Delta}}{2a}`, String.raw`x_1 + x_2 = -\frac{b}{a}`,
      String.raw`a^m \cdot a^n = a^{m+n}`, String.raw`a^{\frac{m}{n}} = \sqrt[n]{a^m}`, String.raw`\log_a b = \frac{\ln b}{\ln a}`,
      String.raw`\log_a (xy) = \log_a x + \log_a y`, String.raw`\frac{a + b}{2} \ge \sqrt{ab}`,
      String.raw`(a + b)^n = \sum_{k=0}^{n} C_n^k a^{n-k} b^k`, String.raw`S_n = \frac{n(u_1 + u_n)}{2}`, String.raw`S_n = u_1 \frac{1 - q^n}{1 - q}`,
    ],
  },
  {
    key: 'calculus',
    templates: [
      String.raw`\lim_{x \to 0} @`, String.raw`\lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^n = e`, String.raw`f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}`,
      String.raw`\frac{dy}{dx}`, String.raw`\frac{\partial f}{\partial x}`, String.raw`(uv)' = u'v + uv'`, String.raw`\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^2}`,
      String.raw`\int @ \,dx`, String.raw`\int_{a}^{b} @ \,dx`, String.raw`\int_a^b f(x)\,dx = F(b) - F(a)`, String.raw`\int u\,dv = uv - \int v\,du`,
      String.raw`\iint_D f(x, y)\,dx\,dy`, String.raw`\sum_{i=1}^{n} @`, String.raw`\prod_{i=1}^{n} @`, String.raw`f(x) = \sum_{n=0}^{\infty} \frac{f^{(n)}(a)}{n!}(x - a)^n`,
    ],
  },
  {
    key: 'geometry',
    templates: [
      String.raw`\widehat{@}`, String.raw`\triangle ABC`, String.raw`AB \parallel CD`, String.raw`AB \perp CD`, String.raw`a^2 + b^2 = c^2`,
      String.raw`\sin^2 x + \cos^2 x = 1`, String.raw`\tan x = \frac{\sin x}{\cos x}`, String.raw`\sin 2x = 2\sin x \cos x`, String.raw`\cos 2x = 2\cos^2 x - 1`,
      String.raw`\frac{a}{\sin A} = \frac{b}{\sin B} = \frac{c}{\sin C} = 2R`, String.raw`a^2 = b^2 + c^2 - 2bc\cos A`, String.raw`S = \frac{1}{2}ab\sin C`,
      String.raw`S = \pi r^2`, String.raw`V = \frac{4}{3}\pi r^3`, String.raw`\overrightarrow{@}`, String.raw`\vec{a} \cdot \vec{b} = |\vec{a}||\vec{b}|\cos\theta`,
    ],
  },
  {
    key: 'matrix',
    templates: [
      String.raw`\begin{pmatrix} a & b \\ c & d \end{pmatrix}`, String.raw`\begin{bmatrix} a & b & c \\ d & e & f \\ g & h & i \end{bmatrix}`,
      String.raw`\begin{vmatrix} a & b \\ c & d \end{vmatrix} = ad - bc`, String.raw`\begin{pmatrix} x \\ y \\ z \end{pmatrix}`,
      String.raw`\begin{cases} x + y = 1 \\ x - y = 3 \end{cases}`, String.raw`f(x) = \begin{cases} x & x \ge 0 \\ -x & x < 0 \end{cases}`,
      String.raw`\begin{aligned} a &= b + c \\ &= d \end{aligned}`, String.raw`A^{-1} = \frac{1}{\det A} A^{*}`, String.raw`A^{T}`,
    ],
  },
  {
    key: 'statistics',
    templates: [
      String.raw`n!`, String.raw`A_n^k = \frac{n!}{(n-k)!}`, String.raw`C_n^k = \frac{n!}{k!(n-k)!}`, String.raw`P(A) = \frac{n(A)}{n(\Omega)}`,
      String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)}`, String.raw`P(A \cup B) = P(A) + P(B) - P(A \cap B)`, String.raw`P(A \mid B) = \frac{P(B \mid A)P(A)}{P(B)}`,
      String.raw`\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i`, String.raw`s^2 = \frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar{x})^2`, String.raw`\sigma = \sqrt{D(X)}`,
      String.raw`E(X) = \sum x_i p_i`, String.raw`z = \frac{x - \mu}{\sigma}`,
    ],
  },
  {
    key: 'science',
    templates: [
      String.raw`v = v_0 + at`, String.raw`s = v_0 t + \frac{1}{2}at^2`, String.raw`\vec{F} = m\vec{a}`, String.raw`W = \frac{1}{2}mv^2`, String.raw`F = G\frac{m_1 m_2}{r^2}`,
      String.raw`I = \frac{U}{R}`, String.raw`P = UI`, String.raw`E = mc^2`, String.raw`pV = nRT`, String.raw`\lambda = \frac{v}{f}`,
      String.raw`\ce{H2SO4}`, String.raw`\ce{2H2 + O2 -> 2H2O}`, String.raw`\ce{N2 + 3H2 <=> 2NH3}`, String.raw`\ce{CO3^2-}`, String.raw`n = \frac{m}{M}`, String.raw`C_M = \frac{n}{V}`,
    ],
  },
  {
    key: 'symbols',
    templates: [
      ...String.raw`\pm \times \div \cdot \neq \approx \equiv \le \ge \ll \gg \infty \in \notin \subset \subseteq \cup \cap \emptyset \forall \exists \neg \land \lor \Rightarrow \Leftrightarrow \to \mapsto \degree \angle \mathbb{N} \mathbb{Z} \mathbb{Q} \mathbb{R} \mathbb{C} \alpha \beta \gamma \delta \epsilon \theta \lambda \mu \pi \rho \sigma \varphi \omega \Delta \Sigma \Omega`.split(' '),
    ],
  },
]

export const showFormulaTemplate = (template: FormulaTemplate): string =>
  typeof template === 'string' ? template.replace(SLOT, 'a') : template[1]

export const splitFormulaTemplate = (template: FormulaTemplate): { before: string; after: string } => {
  const latex = typeof template === 'string' ? template : template[0]
  const slot = latex.indexOf(SLOT)
  return slot < 0 ? { before: `${latex} `, after: '' } : { before: latex.slice(0, slot), after: latex.slice(slot + 1) }
}
