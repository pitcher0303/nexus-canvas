// 모든 경로의 바깥 틀: 화면 + 전역 표시 영역(미리보기, 공용 창, 토스트, 컨텍스트 메뉴, 호버 안내)
import { Outlet } from 'react-router'
import { ToastHost } from '@/design/ToastHost'
import { HintHost } from '@/shared/ActionHint'
import { ContextMenuHost } from '@/shared/ContextMenuHost'
import { DialogHost } from './DialogHost'
import { PeekPanel } from './shell/PeekPanel'

export function RootLayout() {
  return (
    <>
      <Outlet />
      <PeekPanel />
      <DialogHost />
      <ToastHost />
      <ContextMenuHost />
      <HintHost />
    </>
  )
}
