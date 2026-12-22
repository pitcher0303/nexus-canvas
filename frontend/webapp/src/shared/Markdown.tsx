// Markdown 본문. plain이면 노드 참조를 칩 대신 글자로. onNodeClick은 #노드 칩을 눌렀을 때
import type { MouseEvent } from 'react'
import { cx } from '@/design/cx'
import { renderMarkdown, type MarkdownOptions } from './renderMarkdown'
import s from './Markdown.module.css'

export interface MarkdownProps extends MarkdownOptions {
  source: string
  className?: string
  onNodeClick?: (nodeId: string, e: MouseEvent<HTMLElement>) => void
}

export function Markdown({ source, plain, meName, className, onNodeClick }: MarkdownProps) {
  const html = renderMarkdown(source, { plain, meName })
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-node]')
    if (el?.dataset.node && onNodeClick) onNodeClick(el.dataset.node, e)
  }
  return <div className={cx(s.md, className)} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
}
