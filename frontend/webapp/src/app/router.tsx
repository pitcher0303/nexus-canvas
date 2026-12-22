// 경로 표 (docs/react-spec/03-app-shell.md). 각 화면은 이후 단계에서 채운다
import { createBrowserRouter, type RouteObject } from 'react-router'
import { AppShell } from './shell/AppShell'
import { Placeholder } from './Placeholder'

export const routes: RouteObject[] = [
  { path: '/login', element: <Placeholder title="로그인" /> },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Placeholder title="홈" /> },
      { path: 'chat/:roomId?', element: <Placeholder title="채팅" /> },
      { path: 'kanban', element: <Placeholder title="칸반" /> },
      { path: 'calendar', element: <Placeholder title="Todo · 캘린더" /> },
      { path: 'schedule', element: <Placeholder title="일정관리" /> },
      { path: 'nodes/:nodeId', element: <Placeholder title="노드" /> },
      { path: 'projects', element: <Placeholder title="프로젝트" /> },
      { path: 'notifications/:tab?', element: <Placeholder title="알림" /> },
      { path: '*', element: <Placeholder title="없는 페이지" /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
