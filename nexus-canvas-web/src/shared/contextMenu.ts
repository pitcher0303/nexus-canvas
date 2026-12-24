// 우클릭·⋯ 메뉴 공용 저장소 (목업 js/ctxmenu.js). 화면은 ContextMenuHost 하나만 그린다
import type { LucideIcon } from 'lucide-react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import { create } from 'zustand'

export type MenuItem =
  | { icon: LucideIcon; label: string; kbd?: string; danger?: boolean; disabled?: boolean; run: () => void }
  | 'separator'

export interface MenuState { x: number; y: number; items: MenuItem[]; title?: string }

interface ContextMenuStore {
  menu: MenuState | null
  show: (menu: MenuState) => void
  close: () => void
}

export const useContextMenuStore = create<ContextMenuStore>()((set) => ({
  menu: null,
  show: (menu) => set({ menu }),
  close: () => set({ menu: null }),
}))

type AnyMouseEvent = MouseEvent | ReactMouseEvent

/**
 * 메뉴 열기. 우클릭이면 마우스 위치, ⋯ 버튼 클릭이면 버튼 아래에 연다.
 * 예: onContextMenu={(e) => openMenu(e, items, '노드')}
 */
export function openMenu(e: AnyMouseEvent, items: MenuItem[], title?: string) {
  e.preventDefault()
  e.stopPropagation()
  let { clientX: x, clientY: y } = e
  if (e.type === 'click' && e.currentTarget instanceof HTMLElement) {
    const r = e.currentTarget.getBoundingClientRect()
    x = r.left; y = r.bottom + 4
  }
  useContextMenuStore.getState().show({ x, y, items, title })
}

export const closeMenu = () => useContextMenuStore.getState().close()
export const useContextMenu = () => ({ open: openMenu, close: closeMenu })
