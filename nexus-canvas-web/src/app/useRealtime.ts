// 실시간 연결 (STOMP). 로그인한 화면(AppShell)이 켠다. 서버는 알려 주기만 하고 쓰기는 REST다.
// 연결 ws://호스트/ws/nexus, 구독은 /user/queue/events 하나 (세션 쿠키로 사용자가 정해진다)
import { Client } from '@stomp/stompjs'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { applyEvent, type RealtimeEvent } from '@/domain/realtime'
import { usePresenceStore } from '@/stores/presence'

/** 테스트(jsdom)에서는 연결하지 않는다 */
const enabled = import.meta.env.MODE !== 'test'

export function useRealtime() {
  const qc = useQueryClient()
  useEffect(() => {
    if (!enabled) return
    let connectedBefore = false
    const client = new Client({
      brokerURL: `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/nexus`,
      reconnectDelay: 3000, heartbeatIncoming: 10_000, heartbeatOutgoing: 10_000,
      onConnect: () => {
        client.subscribe('/user/queue/events', (frame) => {
          try {
            const event = JSON.parse(frame.body) as RealtimeEvent, presence = usePresenceStore.getState()
            applyEvent(qc, event, presence.apply)
            if (event.type === 'node.changed') presence.clearNodes(event.payload.nodes.map((n) => n.id))   // 저장됐으니 "옮기는 중" 표시를 지운다
          } catch (e) { console.error('실시간 알림을 읽지 못했어요', e) }
        })
        // 끊겨 있는 동안의 알림은 오지 않는다. 다시 붙었을 때 대화·스페이스(노드)를 서버에서 다시 읽는다
        if (connectedBefore) { void qc.invalidateQueries({ queryKey: ['channels'] }); void qc.invalidateQueries({ queryKey: ['spaces'] }) }
        connectedBefore = true
      },
    })
    client.activate()
    return () => { void client.deactivate() }
  }, [qc])
}
