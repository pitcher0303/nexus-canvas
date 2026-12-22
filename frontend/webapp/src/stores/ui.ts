// 화면 상태 중 여러 화면이 함께 쓰는 것 (docs/react-spec/10-hooks-stores.md). 서버 데이터는 여기 두지 않는다
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UiState {
  currentProjectId: string
  navCollapsed: boolean
  setProject: (id: string) => void
  toggleNav: () => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      currentProjectId: 'p1',
      navCollapsed: false,
      setProject: (id) => set({ currentProjectId: id }),
      toggleNav: () => set((s) => ({ navCollapsed: !s.navCollapsed })),
    }),
    // 브라우저에 기억할 값만 저장 (사이드바 접힘, 마지막 프로젝트)
    { name: 'nexus-ui', partialize: (s) => ({ navCollapsed: s.navCollapsed, currentProjectId: s.currentProjectId }) },
  ),
)
