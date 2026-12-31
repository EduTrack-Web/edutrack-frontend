import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { NoteFormula } from '@/modules/notes/components/NoteFormula'
import type { NoteFormulaOptions } from '@/modules/notes/components/noteRichExtensions'

export function NoteFormulaView({ node, editor, extension, getPos, selected }: NodeViewProps) {
  const { t } = useTranslation()
  const latex = String(node.attrs.latex)
  const isBlock = node.type.name === 'mathBlock'
  const edit = () => {
    const position = getPos()
    if (editor.isEditable && position !== undefined) (extension.options as NoteFormulaOptions).onEdit(editor, position)
  }
  return (
    <NodeViewWrapper
      as={isBlock ? 'div' : 'span'}
      className={`note-formula${isBlock ? ' note-formula-block auto-hide-scrollbar' : ''}${selected ? ' is-selected' : ''}`}
    >
      <span
        aria-label={t(editor.isEditable ? 'notes.formula.editAria' : 'notes.formula.aria', { latex })}
        className="note-formula-content"
        onClick={edit}
        role={editor.isEditable ? 'button' : 'math'}
      >
        <NoteFormula isBlock={isBlock} latex={latex} />
      </span>
    </NodeViewWrapper>
  )
}
