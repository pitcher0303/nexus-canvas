// 앱 틀 (docs/nexus-canvas-web/old/react-spec/03-app-shell.md). PeekPanel·작은 창·검색 등은 이후 단계에서 여기에 붙는다
import { Outlet } from 'react-router'
import { useUiStore } from '@/stores/ui'
import { useRealtime } from '../useRealtime'
import { CommandPalette } from './palette/CommandPalette'
import { MiniWindowHost } from './MiniWindowHost'
import { PushNoticeHost } from './PushNotice'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import s from './AppShell.module.css'

export function AppShell() {
  const collapsed = useUiStore((st) => st.navCollapsed)
  useRealtime()
  return (
    <div className={s.shell} data-collapsed={collapsed || undefined}>
      <Sidebar collapsed={collapsed} />
      <div className={s.main}>
        <Topbar />
        <main className={s.content}>
          <Outlet />
        </main>
      </div>
      <MiniWindowHost />
      <CommandPalette />
      <PushNoticeHost />
    </div>
  )
}
