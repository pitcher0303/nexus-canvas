// 모든 경로의 바깥 틀: 화면 + 전역 표시 영역(토스트, 컨텍스트 메뉴, 호버 안내)
import { Outlet } from 'react-router'
import { ToastHost } from '@/design/ToastHost'
import { HintHost } from '@/shared/ActionHint'
import { ContextMenuHost } from '@/shared/ContextMenuHost'

export function RootLayout() {
  return (
    <>
      <Outlet />
      <ToastHost />
      <ContextMenuHost />
      <HintHost />
    </>
  )
}
