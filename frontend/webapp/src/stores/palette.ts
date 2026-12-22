// CommandPalette 열림 상태. openPalette('#') 처럼 범위 기호를 넣어 열 수 있다
import { create } from 'zustand'

interface PaletteState { open: boolean; query: string; show: (query?: string) => void; hide: () => void; setQuery: (q: string) => void }

export const usePaletteStore = create<PaletteState>()((set) => ({
  open: false, query: '',
  show: (query = '') => set({ open: true, query }),
  hide: () => set({ open: false, query: '' }),
  setQuery: (query) => set({ query }),
}))

export const openPalette = (query?: string) => usePaletteStore.getState().show(query)

export type PaletteScope = '#' | '@' | '$' | '!' | '>' | ''
export const SCOPES: { key: PaletteScope; label: string }[] = [
  { key: '', label: '전체' }, { key: '#', label: '# 노드' }, { key: '@', label: '@ 사람·대화방' },
  { key: '$', label: '$ 메시지' }, { key: '!', label: '! Todo' }, { key: '>', label: '> 명령' },
]

/** '#로그인' → ['#', '로그인'] */
export function parseQuery(q: string): [PaletteScope, string] {
  const c = q[0]
  return c && '#@$!>'.includes(c) ? [c as PaletteScope, q.slice(1).trim()] : ['', q.trim()]
}
