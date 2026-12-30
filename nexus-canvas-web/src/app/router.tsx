// 경로 표 (docs/nexus-canvas-web/old/react-spec/03-app-shell.md)
import { createBrowserRouter, type RouteObject } from 'react-router'
import { LoginPage } from '@/features/auth/LoginPage'
import { SelectAccountPage } from '@/features/auth/SelectAccountPage'
import { SetupPage } from '@/features/auth/SetupPage'
import { SignupPage } from '@/features/auth/SignupPage'
import { CalendarPage } from '@/features/calendar/CalendarPage'
import { ChatPage } from '@/features/chat/ChatPage'
import { HomePage } from '@/features/home/HomePage'
import { KanbanPage } from '@/features/kanban/KanbanPage'
import { NodePage } from '@/features/node/NodePage'
import { NotificationsPage } from '@/features/notifications/NotificationsPage'
import { SpacesPage } from '@/features/spaces/SpacesPage'
import { SchedulePage } from '@/features/schedule/SchedulePage'
import { MovedTo } from './MovedTo'
import { Placeholder } from './Placeholder'
import { RootLayout } from './RootLayout'
import { AppShell } from './shell/AppShell'

/** 메뉴 이름을 바꾸기 전 주소 → 새 주소 */
export const OLD_PATHS: Record<string, string> = { '/kanban': '/canvas', '/board': '/canvas', '/calendar': '/focus', '/schedule': '/timeline', '/projects': '/spaces' }

// 컴포넌트 미리보기는 개발 모드에서만. 배포 빌드에서는 이 분기와 import가 빠진다
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [{ path: '/dev/preview', lazy: async () => ({ Component: (await import('./dev/Preview')).Preview }) }]
  : []

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      // 로그인 전 화면: 가입 · 처음 실행(관리자 계정) · 외부 계정 연결 선택
      { path: '/signup', element: <SignupPage /> },
      { path: '/setup', element: <SetupPage /> },
      { path: '/login/select', element: <SelectAccountPage /> },
      ...devRoutes,
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'chat/:roomId?', element: <ChatPage /> },
          // 주소는 메뉴 이름을 따른다: 캔버스 /canvas · 포커스 /focus · 타임라인 /timeline · 스페이스 /spaces (허브는 /)
          { path: 'canvas', element: <KanbanPage /> },
          { path: 'focus', element: <CalendarPage /> },
          { path: 'timeline', element: <SchedulePage /> },
          { path: 'nodes/:nodeId', element: <NodePage /> },
          { path: 'spaces', element: <SpacesPage /> },
          // 예전 주소(즐겨찾기·저장된 마지막 주소)는 새 주소로 넘긴다. 뒤의 ?tab= 같은 값은 그대로
          ...Object.entries(OLD_PATHS).map(([from, to]) => ({ path: from.slice(1), element: <MovedTo to={to} /> })),
          { path: 'notifications/:tab?', element: <NotificationsPage /> },
          { path: '*', element: <Placeholder title="없는 페이지" /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
