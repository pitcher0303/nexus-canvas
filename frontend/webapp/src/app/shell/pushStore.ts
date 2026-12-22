// PushNotice 저장소: 채팅·스레드 알림. 화면 오른쪽 위 카드 + (탭이 숨겨져 있고 허락했으면) 브라우저 Notification
import { create } from 'zustand'
import { openRoom } from '@/shared/openRoom'
import { openThread } from '@/shared/openThread'
import { useUiStore } from '@/stores/ui'

export interface PushTarget { kind: 'room' | 'thread' | 'node'; id: string }
export interface PushItem { id: number; title: string; body: string; target: PushTarget }

/** 알림 대상 열기: 대화·스레드는 작은 창(채팅 화면이면 그 대화), 노드는 미리보기 */
export function openPushTarget(t: PushTarget) {
  if (t.kind === 'room') openRoom(t.id, { mini: true })
  else if (t.kind === 'thread') openThread(t.id)
  else useUiStore.getState().openPeek({ kind: 'node', id: t.id })
}

interface PushState { items: PushItem[]; dismiss: (id: number) => void }
export const usePushStore = create<PushState>()((set) => ({
  items: [],
  dismiss: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}))

let seq = 0
export function pushNotice(title: string, body: string, target: PushTarget) {
  const id = ++seq
  usePushStore.setState((s) => ({ items: [...s.items.slice(-2), { id, title, body, target }] }))
  setTimeout(() => usePushStore.getState().dismiss(id), 6000)
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
    new Notification(title, { body, tag: `${target.kind}:${target.id}` })
  }
  return id
}
