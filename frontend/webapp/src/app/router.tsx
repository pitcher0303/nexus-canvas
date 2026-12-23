// 경로 표 (docs/react-spec/03-app-shell.md)
import { createBrowserRouter, type RouteObject } from 'react-router'
import { LoginPage } from '@/features/auth/LoginPage'
import { CalendarPage } from '@/features/calendar/CalendarPage'
import { ChatPage } from '@/features/chat/ChatPage'
import { HomePage } from '@/features/home/HomePage'
import { KanbanPage } from '@/features/kanban/KanbanPage'
import { NodePage } from '@/features/node/NodePage'
import { NotificationsPage } from '@/features/notifications/NotificationsPage'
import { ProjectsPage } from '@/features/projects/ProjectsPage'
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
      { path: '/login', element: <LoginPage /> },
      ...devRoutes,
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'chat/:roomId?', element: <ChatPage /> },
          { path: 'kanban', element: <KanbanPage /> },
          { path: 'calendar', element: <CalendarPage /> },
          { path: 'schedule', element: <SchedulePage /> },
          { path: 'nodes/:nodeId', element: <NodePage /> },
          { path: 'projects', element: <ProjectsPage /> },
          { path: 'notifications/:tab?', element: <NotificationsPage /> },
          { path: '*', element: <Placeholder title="없는 페이지" /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
