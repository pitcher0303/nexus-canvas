// Markdown 본문. plain이면 노드 참조를 칩 대신 글자로. onNodeClick은 #노드 칩을 눌렀을 때 (노드 ID로 부른다)
import { useQueryClient } from '@tanstack/react-query'
import type { MouseEvent } from 'react'
import { cx } from '@/design/cx'
import { nodeIdByKey } from '@/domain/api'
import { renderMarkdown, type MarkdownOptions } from './renderMarkdown'
import s from './Markdown.module.css'

export interface MarkdownProps extends MarkdownOptions {
  source: string
  className?: string
  onNodeClick?: (nodeId: string, e: MouseEvent<HTMLElement>) => void
}

export function Markdown({ source, plain, meName, meId, className, onNodeClick }: MarkdownProps) {
  const qc = useQueryClient()
  const html = renderMarkdown(source, { plain, meName, meId })
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-node]')
    if (!el?.dataset.node || !onNodeClick) return
    // 손으로 친 #NX-104는 번호뿐이라 받아 둔 노드에서 ID를 찾는다. #[NX-104](ID)는 ID가 들어 있다
    const key = el.dataset.nodeKey
    onNodeClick((key && nodeIdByKey(qc, key)) || el.dataset.node, e)
  }
  return <div className={cx(s.md, className)} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />
}
