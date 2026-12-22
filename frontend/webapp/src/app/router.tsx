// 경로 표 (docs/react-spec/03-app-shell.md). 각 화면은 이후 단계에서 채운다
import { createBrowserRouter, type RouteObject } from 'react-router'
import { KanbanPage } from '@/features/kanban/KanbanPage'
import { SchedulePage } from '@/features/schedule/SchedulePage'
import { Placeholder } from './Placeholder'
import { RootLayout } from './RootLayout'
import { AppShell } from './shell/AppShell'

// 컴포넌트 미리보기는 개발 모드에서만. 배포 빌드에서는 이 분기와 import가 빠진다
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [{ path: '/dev/preview', lazy: async () => ({ Component: (await import('./dev/Preview')).Preview }) }]
  : []

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { path: '/login', element: <Placeholder title="로그인" /> },
      ...devRoutes,
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <Placeholder title="홈" /> },
          { path: 'chat/:roomId?', element: <Placeholder title="채팅" /> },
          { path: 'kanban', element: <KanbanPage /> },
          { path: 'calendar', element: <Placeholder title="Todo · 캘린더" /> },
          { path: 'schedule', element: <SchedulePage /> },
          { path: 'nodes/:nodeId', element: <Placeholder title="노드" /> },
          { path: 'projects', element: <Placeholder title="프로젝트" /> },
          { path: 'notifications/:tab?', element: <Placeholder title="알림" /> },
          { path: '*', element: <Placeholder title="없는 페이지" /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
