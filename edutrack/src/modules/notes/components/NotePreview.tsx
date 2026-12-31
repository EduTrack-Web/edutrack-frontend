import { Paperclip } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

import { NoteFormula } from '@/modules/notes/components/NoteFormula'
import type { NoteContentMark, NoteContentNode } from '@/modules/notes/models/notes.types'
import { needsLightText } from '@/modules/notes/models/tagColor'

const renderMarks = (text: string, marks: NoteContentMark[] = []): ReactNode =>
  marks.reduce<ReactNode>((content, mark, index) => {
    if (mark.type === 'bold') return <strong key={index}>{content}</strong>
    if (mark.type === 'italic') return <em key={index}>{content}</em>
    if (mark.type === 'underline') return <u key={index}>{content}</u>
    if (mark.type === 'strike') return <s key={index}>{content}</s>
    if (mark.type === 'link') return <span className="note-preview-link" key={index}>{content}</span>
    if (mark.type === 'highlight' && typeof mark.attrs?.color === 'string') {
      return <mark key={index} style={{ backgroundColor: mark.attrs.color }}>{content}</mark>
    }
    if (mark.type === 'textStyle' && typeof mark.attrs?.color === 'string') {
      return <span key={index} style={{ color: mark.attrs.color, '--note-color': mark.attrs.color } as CSSProperties}>{content}</span>
    }
    return content
  }, text)

const blockStyle = (node: NoteContentNode): CSSProperties | undefined => {
  const { textAlign, indent } = node.attrs ?? {}
  if (!textAlign && !indent) return undefined
  return {
    ...(textAlign ? { textAlign: textAlign as CSSProperties['textAlign'] } : {}),
    ...(indent ? { paddingInlineStart: `${Number(indent)}rem` } : {}),
  }
}

const cellProps = (node: NoteContentNode) => {
  const { colspan, rowspan, background } = node.attrs ?? {}
  return {
    colSpan: Number(colspan) || 1,
    rowSpan: Number(rowspan) || 1,
    ...(typeof background === 'string' ? { style: { backgroundColor: background }, 'data-cell-tone': needsLightText(background) ? 'dark' : 'light' } : {}),
  }
}

const renderNodes = (nodes: NoteContentNode[] = []): ReactNode[] =>
  nodes.map((node, index) => {
    const children = renderNodes(node.content)
    switch (node.type) {
      case 'text':
        return <span key={index}>{renderMarks(node.text ?? '', node.marks)}</span>
      case 'hardBreak':
        return <br key={index} />
      case 'paragraph':
        return <p key={index} style={blockStyle(node)}>{children.length ? children : <br />}</p>
      case 'heading': {
        const level = Number(node.attrs?.level)
        if (level === 1) return <h1 key={index} style={blockStyle(node)}>{children}</h1>
        if (level === 2) return <h2 key={index} style={blockStyle(node)}>{children}</h2>
        return <h3 key={index} style={blockStyle(node)}>{children}</h3>
      }
      case 'bulletList':
        return <ul className="note-preview-bullet" key={index}>{children}</ul>
      case 'orderedList':
        return <ol key={index} start={typeof node.attrs?.start === 'number' ? node.attrs.start : 1}>{children}</ol>
      case 'listItem':
        return <li key={index}>{children}</li>
      case 'taskList':
        return <ul className="note-preview-tasks" key={index}>{children}</ul>
      case 'taskItem':
        return <li key={index}><span aria-hidden="true" className="note-preview-checkbox">{node.attrs?.checked === true ? '✓' : ''}</span><div>{children}</div></li>
      case 'image':
        return typeof node.attrs?.src === 'string' ? <img alt={typeof node.attrs.alt === 'string' ? node.attrs.alt : ''} key={index} src={node.attrs.src} /> : null
      case 'blockquote':
        return <blockquote key={index}>{children}</blockquote>
      case 'codeBlock':
        return <pre key={index}>{children}</pre>
      case 'horizontalRule':
        return <hr key={index} />
      case 'table':
        return <table key={index}><tbody>{children}</tbody></table>
      case 'tableRow':
        return <tr key={index}>{children}</tr>
      case 'tableHeader':
        return <th key={index} {...cellProps(node)}>{children}</th>
      case 'tableCell':
        return <td key={index} {...cellProps(node)}>{children}</td>
      case 'mathInline':
      case 'mathBlock':
        return <NoteFormula isBlock={node.type === 'mathBlock'} key={index} latex={String(node.attrs?.latex ?? '')} />
      case 'noteFile':
        return <p className="note-preview-file" key={index}><Paperclip aria-hidden="true" className="size-3.5 shrink-0" /><span className="truncate">{String(node.attrs?.name ?? '')}</span></p>
      default:
        return null
    }
  })

export function NotePreview({ content }: { content: NoteContentNode }) {
  return <div className="note-preview">{renderNodes(content.content)}</div>
}
