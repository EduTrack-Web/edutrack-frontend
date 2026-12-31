import { useEffect, useState } from 'react'

type RenderFormula = (latex: string, isBlock: boolean) => string

let loadedRenderer: RenderFormula | null = null
const loadRenderer = async (): Promise<RenderFormula> => {
  loadedRenderer ??= (await import('@/modules/notes/components/formulaRenderer')).renderFormula
  return loadedRenderer
}

const tryRender = (renderer: RenderFormula | null, latex: string, isBlock: boolean): string | null => {
  try {
    return renderer?.(latex, isBlock) ?? null
  } catch {
    return null
  }
}

export function NoteFormula({ latex, isBlock, onError }: { latex: string; isBlock: boolean; onError?: (failed: boolean) => void }) {
  const [renderer, setRenderer] = useState<RenderFormula | null>(() => loadedRenderer)
  const html = tryRender(renderer, latex, isBlock)
  const hasFailed = renderer !== null && html === null

  useEffect(() => {
    if (renderer) return undefined
    let active = true
    void loadRenderer().then((loaded) => { if (active) setRenderer(() => loaded) }).catch(() => undefined)
    return () => { active = false }
  }, [renderer])

  useEffect(() => { onError?.(hasFailed) }, [hasFailed, onError])

  return html === null
    ? <code className="note-formula-source">{latex}</code>
    : <span dangerouslySetInnerHTML={{ __html: html }} />
}
