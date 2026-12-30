// TodoTarget: Todo를 보여 주는 모든 요소의 래퍼. 클릭 = TodoPeek, 우클릭 = TodoContextMenu, 호버 = 안내
import { createElement, useMemo, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { useFocuses } from '@/domain/api'
import { openMenu } from '@/shared/contextMenu'
import { HINT_KEYS, useHintRef, type Hint } from '@/shared/hint'
import { todoMenuItems } from './todoMenu'
import { useTodoActions } from './useTodoActions'

const HINT: Hint = { title: 'Todo', keys: [HINT_KEYS.open, ['체크', '완료'], ['끌기', '날짜 이동'], ['우클릭', '오늘로 옮기기 · 연결 노드 · 삭제']] }

export interface TodoTargetProps {
  todoId: string
  context: 'row' | 'calendarCell' | 'calendarBar' | 'palette'
  as?: 'div' | 'li' | 'span'
  className?: string
  style?: CSSProperties
  extra?: Record<string, unknown>
  children: ReactNode
}

export function TodoTarget({ todoId, as = 'div', className, style, extra, children }: TodoTargetProps) {
  const todo = (useFocuses().data ?? []).find((t) => t.id === todoId)
  const actions = useTodoActions()
  const hint = useMemo(() => ({ ...HINT, title: todo?.title ?? 'Todo' }), [todo?.title])
  const ref = useHintRef(hint)
  return createElement(as, {
    ref, className, style, 'data-todo': todoId, role: 'button', tabIndex: 0,
    onClick: (e: MouseEvent) => { if (!e.defaultPrevented) actions.open(todoId) },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => { if (e.key === 'Enter' && e.target === e.currentTarget) actions.open(todoId) },
    onContextMenu: (e: MouseEvent) => { if (todo) openMenu(e, todoMenuItems(actions, todo), todo.title) },
    ...extra,
  }, children)
}
