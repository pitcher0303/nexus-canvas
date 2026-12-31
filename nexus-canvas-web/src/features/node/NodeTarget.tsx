// NodeTarget: 노드를 보여 주는 모든 요소의 래퍼 (docs/nexus-canvas-web/old/react-spec/04-node.md)
// 클릭 = onPrimary(기본: 미리보기), 우클릭·Shift+F10 = 노드 메뉴, 호버 = context별 안내
import { createElement, useMemo, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { openMenu, useContextMenuStore } from '@/shared/contextMenu'
import { HINT_KEYS, useHintRef, type Hint } from '@/shared/hint'
import { useUiStore } from '@/stores/ui'
import { nodeMenuItems } from './nodeMenu'
import { useNodeActions } from './useNodeActions'
import { useNodeInfo } from './useNodeInfo'

export type NodeContext = 'card' | 'subRow' | 'ganttBar' | 'ganttRow' | 'calendarBar' | 'chip' | 'tree' | 'list'

const KEYS: Record<NodeContext, Hint['keys']> = {
  card: [HINT_KEYS.open, ['끌기', '다른 스테이지·스프린트로 이동'], HINT_KEYS.menu],
  subRow: [HINT_KEYS.open, ['끌기', '다른 스테이지·스프린트로 이동'], HINT_KEYS.menu],
  ganttBar: [HINT_KEYS.open, ['끌기', '일정 이동 (하위 함께)'], ['양 끝 끌기', '시작 · 마감 변경'], ['더블클릭', '기간 편집'], HINT_KEYS.menu],
  ganttRow: [['끌기', '행 사이에 넣기 (좌우로 레벨)'], ['Tab · Shift+Tab', '하위로 · 밖으로'], ['Alt+↑↓', '순서 바꾸기'], HINT_KEYS.menu],
  calendarBar: [HINT_KEYS.open, ['끌기', '날짜 이동'], HINT_KEYS.menu],
  chip: [HINT_KEYS.open, HINT_KEYS.menu],
  tree: [HINT_KEYS.open, HINT_KEYS.menu],
  list: [HINT_KEYS.open, HINT_KEYS.menu],
}

export interface NodeTargetProps {
  nodeId: string
  context: NodeContext
  as?: 'div' | 'button' | 'a' | 'span' | 'li'
  onPrimary?: () => void
  className?: string
  style?: CSSProperties
  /** 끌기 등 다른 기능이 쓰는 속성 (data-*, onPointerDown …) */
  extra?: Record<string, unknown>
  children: ReactNode
}

export function NodeTarget({ nodeId, context, as = 'div', onPrimary, className, style, extra, children }: NodeTargetProps) {
  const info = useNodeInfo(nodeId)
  const actions = useNodeActions()
  const familyFocus = useUiStore((s) => s.familyFocus)
  const title = info.node ? `${info.node.key} ${info.node.title}` : '노드'
  const hint = useMemo<Hint>(() => ({ title, keys: KEYS[context] }), [title, context])
  const ref = useHintRef(hint)

  const primary = () => (onPrimary ? onPrimary() : actions.open(nodeId))
  const menu = (e: MouseEvent) => {
    if (!info.node || !info.space) return
    openMenu(e, nodeMenuItems(actions, info.node, info.space, info.nodes, familyFocus), title)
  }
  // extra.onKeyDown(간트 행의 Tab 등)을 먼저 부르고, 그쪽이 처리(preventDefault)하지 않은 키만 여기서 다룬다
  const { onKeyDown: extraKeyDown, ...rest } = (extra ?? {}) as { onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void }
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    extraKeyDown?.(e)
    if (e.defaultPrevented || e.target !== e.currentTarget) return
    if (e.key === 'Enter' || (e.key === ' ' && as !== 'button')) { e.preventDefault(); primary() }
    if ((e.key === 'F10' && e.shiftKey) || e.key === 'ContextMenu') {
      if (!info.node || !info.space) return
      e.preventDefault()
      const r = e.currentTarget.getBoundingClientRect()
      useContextMenuStore.getState().show({ x: r.left, y: r.bottom + 4, items: nodeMenuItems(actions, info.node, info.space, info.nodes, familyFocus), title })
    }
  }
  return createElement(as, {
    ref, className, style, 'data-node': nodeId, role: as === 'div' || as === 'span' || as === 'li' ? 'button' : undefined,
    tabIndex: as === 'button' || as === 'a' ? undefined : 0,
    onClick: (e: MouseEvent) => { if (!e.defaultPrevented) primary() },
    onContextMenu: menu, onKeyDown, ...rest,
  }, children)
}
