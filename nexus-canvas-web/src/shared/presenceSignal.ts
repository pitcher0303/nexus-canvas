// 내가 노드를 옮기거나 편집하는 중임을 서버에 알린다 (STOMP SEND /app/spaces/{id}/presence). 표시만 하고 막지 않는다.
// 시작하면 10초마다 같은 신호를 다시 보낸다 (서버는 30초 동안 신호가 없으면 끝난 것으로 본다). 연결은 app/useRealtime.ts가 한다
import type { Client } from '@stomp/stompjs'
import { useEffect } from 'react'

export type PresenceMode = 'MOVE' | 'EDIT'
const HEARTBEAT = 10_000

let client: Client | null = null
/** 실시간 연결이 생기거나 끊길 때 app이 부른다 */
export const setRealtimeClient = (c: Client | null) => { client = c }

function send(spaceId: string, nodeId: string, mode: PresenceMode, action: 'START' | 'STOP') {
  if (!client?.connected) return   // 가짜 API·테스트·연결 끊김: 보내지 않는다
  client.publish({ destination: `/app/spaces/${spaceId}/presence`, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nodeId, mode, action }) })
}

/** 시작 신호를 보내고 하트비트를 돈다. 돌려준 함수를 부르면 멈추고 끝 신호를 보낸다 */
export function startPresence(spaceId: string, nodeId: string, mode: PresenceMode): () => void {
  send(spaceId, nodeId, mode, 'START')
  const timer = setInterval(() => send(spaceId, nodeId, mode, 'START'), HEARTBEAT)
  return () => { clearInterval(timer); send(spaceId, nodeId, mode, 'STOP') }
}

/** active인 동안 신호를 보낸다 (편집창이 열려 있는 동안 등) */
export function usePresenceSignal(spaceId: string | undefined, nodeId: string | undefined, mode: PresenceMode, active: boolean) {
  useEffect(() => {
    if (!active || !spaceId || !nodeId) return
    return startPresence(spaceId, nodeId, mode)
  }, [active, spaceId, nodeId, mode])
}

/** 끌기용: 시작할 때 부르고 끝날 때 stop을 부른다 (노드 ID → 멈추는 함수) */
const dragging = new Map<string, () => void>()
export const presenceDragStart = (spaceId: string, nodeId: string) => { dragging.get(nodeId)?.(); dragging.set(nodeId, startPresence(spaceId, nodeId, 'MOVE')) }
export const presenceDragEnd = (nodeId: string) => { dragging.get(nodeId)?.(); dragging.delete(nodeId) }
