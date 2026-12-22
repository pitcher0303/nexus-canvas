// 화면 상태 중 여러 화면이 함께 쓰는 것 (docs/react-spec/10-hooks-stores.md). 서버 데이터는 여기 두지 않는다
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UiState {
  currentProjectId: string
  navCollapsed: boolean
  /** Splitter 너비 (키별, px). 없으면 기본값 */
  splits: Record<string, number>
  setProject: (id: string) => void
  toggleNav: () => void
  setSplit: (key: string, width: number | null) => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      currentProjectId: 'p1',
      navCollapsed: false,
      splits: {},
      setProject: (id) => set({ currentProjectId: id }),
      toggleNav: () => set((s) => ({ navCollapsed: !s.navCollapsed })),
      setSplit: (key, width) => set((s) => {
        const splits = { ...s.splits }
        if (width === null) delete splits[key]
        else splits[key] = width
        return { splits }
      }),
    }),
    // 브라우저에 기억할 값만 저장 (사이드바 접힘, 마지막 프로젝트, 분할 너비)
    { name: 'nexus-ui', partialize: (s) => ({ navCollapsed: s.navCollapsed, currentProjectId: s.currentProjectId, splits: s.splits }) },
  ),
)
