// CardBoard: 칸반(상태 컬럼)과 스프린트 보드(스프린트 컬럼)가 같이 쓰는 보드. 컬럼·(선택)행·카드 끌기·가족 강조·연결선
import { ChevronRight, ChevronsLeftRight, ChevronsRightLeft } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useViewState } from '@/stores/viewState'
import { useScrollMemory } from '@/hooks/useScrollMemory'
import { cx } from '@/design/cx'
import { isDone, rootOf } from '@/domain/nodeRules'
import type { Node, Space } from '@/domain/types'
import { elementAt, usePointerDrag } from '@/hooks/usePointerDrag'
import { presenceDragEnd, presenceDragStart } from '@/shared/presenceSignal'
import { useUiStore } from '@/stores/ui'
import { FamilyLines, type FamilyLink } from './FamilyLines'
import { scrollToCard } from './kanbanFilter'
import { NodeCard, type Highlight } from './NodeCard'
import s from './kanban.module.css'

export interface BoardColumn { key: string; title: ReactNode; color?: string; count?: number; head?: ReactNode; done?: boolean; nodes: Node[] }
export interface BoardLane { key: string; title: ReactNode; columns: BoardColumn[] }

interface Props {
  space: Space
  nodes: Node[]          // 프로젝트 전체 노드 (가족·하위 계산용)
  roots: Node[]
  mode: 'root' | 'all'
  lanes: BoardLane[]     // 행 없이 보면 lanes 하나 (title 비움)
  lines: boolean
  onDrop: (nodeId: string, colKey: string, laneKey: string) => void
  /** 스크롤 위치를 기억할 이름 (칸반 / 스프린트 보드) */
  scrollKey: string
}

export function CardBoard({ space, nodes, roots, mode, lanes, lines, onDrop, scrollKey }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  useScrollMemory(scrollKey, scroller)
  const familyFocus = useUiStore((st) => st.familyFocus)
  const [hoverRoot, setHoverRoot] = useState<string | null>(null)
  const [folded, setFolded] = useState<Record<string, boolean>>({})
  // 접은 컬럼(스테이지·스프린트): 좁은 띠로 남아 이름·개수가 보이고 카드를 끌어 놓을 수 있다. 스페이스마다 기억한다
  const [foldedCols, setFoldedCols] = useViewState<Record<string, boolean>>(`${scrollKey}:foldedCols:${space.id}`, {})
  const toggleCol = (key: string) => setFoldedCols({ ...foldedCols, [key]: !foldedCols[key] })
  const active = hoverRoot ?? familyFocus
  const highlightOf = (n: Node): Highlight => {
    if (!active) return 'none'
    const r = rootOf(nodes, n.id)?.id
    if (r === active) return 'family'
    return familyFocus && r === familyFocus ? 'focusDim' : 'dim'
  }
  const drag = usePointerDrag<string, { col: string; lane: string }>({
    scroller: () => scroller.current,
    findTarget: (x, y) => {
      const el = elementAt(x, y, '[data-col]')
      return el ? { el, data: { col: el.dataset.col!, lane: el.dataset.lane ?? '' } } : null
    },
    onDrop: (id, target) => {
      if (!target) return
      onDrop(id, target.data.col, target.data.lane)
      requestAnimationFrame(() => scrollToCard(id, false))
    },
    // 끄는 동안 다른 사람 화면에 "이동 중"
    onStart: (id) => presenceDragStart(space.id, id),
    onEnd: (id) => presenceDragEnd(id),
  })
  const shown = new Set(lanes.flatMap((l) => l.columns.flatMap((c) => c.nodes.map((n) => n.id))))
  const links: FamilyLink[] = !lines || mode !== 'all' ? [] : nodes
    .filter((n) => n.parentId && shown.has(n.id) && shown.has(n.parentId))
    .map((n) => ({ from: n.parentId!, to: n.id, done: isDone(space, n), rootId: rootOf(nodes, n.id)?.id ?? n.id }))

  return (
    <div ref={scroller} className={cx(s.scroller, lines && mode === 'all' && s.withLines)}>
      {links.length > 0 && <FamilyLines scroller={scroller} links={links} activeRoot={active} />}
      {lanes.map((lane) => (
        <div key={lane.key} className={s.lane}>
          {lanes.length > 1 && (
            <button type="button" className={s.laneHead} aria-expanded={!folded[lane.key]} onClick={() => setFolded({ ...folded, [lane.key]: !folded[lane.key] })}>
              <ChevronRight size={14} />{lane.title}<small>{lane.columns.reduce((n, c) => n + c.nodes.length, 0)}</small>
            </button>
          )}
          {!folded[lane.key] && (
            <div className={s.board}>
              {lane.columns.map((col) => foldedCols[col.key] ? (
                <section key={col.key} className={cx(s.col, s.colFolded, col.done && s.colDone)} data-col={col.key} data-lane={lane.key}
                  aria-label={`${typeof col.title === 'string' ? col.title : col.key} (접힘)`}>
                  <button type="button" className={s.colUnfold} aria-label="스테이지 펼치기" data-hint="스테이지 펼치기|접은 동안에도 카드를 여기로 끌어 놓을 수 있어요" onClick={() => toggleCol(col.key)}>
                    <ChevronsLeftRight size={14} />
                    <span className={s.dot} style={{ background: col.color ?? 'var(--muted)' }} />
                    <span className={s.colCount}>{col.count ?? col.nodes.length}</span>
                    <b className={s.colVertical}>{col.title}</b>
                  </button>
                </section>
              ) : (
                <section key={col.key} className={cx(s.col, col.done && s.colDone)} data-col={col.key} data-lane={lane.key} aria-label={typeof col.title === 'string' ? col.title : col.key}>
                  <header className={s.colHead}>
                    <span className={s.dot} style={{ background: col.color ?? 'var(--muted)' }} />
                    <b title={typeof col.title === 'string' ? col.title : undefined}>{col.title}</b><span className={s.colCount}>{col.count ?? col.nodes.length}</span>
                    {col.head}
                    <button type="button" className={s.colFold} aria-label="스테이지 접기" data-hint="스테이지 접기" onClick={() => toggleCol(col.key)}><ChevronsRightLeft size={13} /></button>
                  </header>
                  <div className={s.cards}>
                    {col.nodes.map((n) => (
                      <NodeCard key={n.id} node={n} space={space} nodes={nodes} roots={roots} mode={mode} highlight={highlightOf(n)}
                        onDragStart={(e, id) => drag(e, id)} onHoverRoot={setHoverRoot} />
                    ))}
                    {!col.nodes.length && <div className={s.dropHint}>여기로 끌어 놓기</div>}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
