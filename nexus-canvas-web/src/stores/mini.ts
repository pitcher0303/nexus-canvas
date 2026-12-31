// 작은 창 상태 (docs/nexus-canvas-web/old/react-spec/03-app-shell.md MiniWindowHost). 한 번에 하나만 펼치고 나머지는 독에 최소화
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type MiniKind = 'room' | 'thread'
export interface MiniWin { key: string; kind: MiniKind; id: string }
export interface MiniGeo { left: number; top: number; w: number; h: number }

const MAX = 5

interface MiniState {
  wins: MiniWin[]
  active: string | null
  /** 사용자가 옮긴 위치·크기 (모든 창 공유). null = 오른쪽 아래 기본 위치 */
  geo: MiniGeo | null
  open: (kind: MiniKind, id: string) => void
  minimize: () => void
  activate: (key: string) => void
  close: (key: string) => void
  /** 독에 최소화해 둔 창을 모두 닫는다 (펼쳐 둔 창은 그대로) */
  closeMinimized: () => void
  setGeo: (geo: MiniGeo | null) => void
}

export const useMiniStore = create<MiniState>()(
  persist(
    (set) => ({
      wins: [], active: null, geo: null,
      open: (kind, id) => set((s) => {
        const key = `${kind}:${id}`
        // 이미 있으면 펼치기만. 없으면 앞에 넣고, 5개가 넘으면 가장 오래된 것을 닫는다
        const wins = s.wins.some((w) => w.key === key) ? s.wins : [{ key, kind, id }, ...s.wins].slice(0, MAX)
        return { wins, active: key }
      }),
      minimize: () => set({ active: null }),
      activate: (key) => set((s) => ({ active: s.active === key ? null : key })),
      close: (key) => set((s) => ({ wins: s.wins.filter((w) => w.key !== key), active: s.active === key ? null : s.active })),
      closeMinimized: () => set((s) => ({ wins: s.wins.filter((w) => w.key === s.active) })),
      setGeo: (geo) => set({ geo }),
    }),
    { name: 'nexus-mini', partialize: (s) => ({ wins: s.wins, geo: s.geo }) },
  ),
)
