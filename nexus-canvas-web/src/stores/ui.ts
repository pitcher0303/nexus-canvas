// 화면 상태 중 여러 화면이 함께 쓰는 것 (docs/nexus-canvas-web/old/react-spec/10-hooks-stores.md). 서버 데이터는 여기 두지 않는다
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PeekTarget = { kind: 'node' | 'todo'; id: string }

interface UiState {
  currentProjectId: string
  navCollapsed: boolean
  /** Splitter 너비 (키별, px). 없으면 기본값. 미리보기 패널은 'peek' */
  splits: Record<string, number>
  /** 오른쪽 미리보기 패널 */
  peek: PeekTarget | null
  /** 칸반·스프린트 가족 강조 (루트 노드 ID) */
  familyFocus: string | null
  /** 칸반 카드 펼침 · 간트 트리 (공유) */
  expanded: Record<string, boolean>
  setProject: (id: string) => void
  toggleNav: () => void
  setSplit: (key: string, width: number | null) => void
  openPeek: (target: PeekTarget) => void
  closePeek: () => void
  toggleFamilyFocus: (rootId: string) => void
  setExpanded: (id: string, open: boolean) => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      currentProjectId: 'p1',
      navCollapsed: false,
      splits: {},
      peek: null,
      familyFocus: null,
      expanded: {},
      setProject: (id) => set({ currentProjectId: id, familyFocus: null }),
      toggleNav: () => set((s) => ({ navCollapsed: !s.navCollapsed })),
      setSplit: (key, width) => set((s) => {
        const splits = { ...s.splits }
        if (width === null) delete splits[key]
        else splits[key] = width
        return { splits }
      }),
      openPeek: (peek) => set({ peek }),
      closePeek: () => set({ peek: null }),
      toggleFamilyFocus: (rootId) => set((s) => ({ familyFocus: s.familyFocus === rootId ? null : rootId })),
      setExpanded: (id, open) => set((s) => ({ expanded: { ...s.expanded, [id]: open } })),
    }),
    // 브라우저에 기억할 값만 저장 (사이드바 접힘, 마지막 프로젝트, 분할 너비, 펼침)
    { name: 'nexus-ui', partialize: (s) => ({ navCollapsed: s.navCollapsed, currentProjectId: s.currentProjectId, splits: s.splits, expanded: s.expanded }) },
  ),
)
