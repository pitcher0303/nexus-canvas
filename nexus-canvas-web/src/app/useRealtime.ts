// 실시간 연결 (STOMP). 로그인한 화면(AppShell)이 켠다. 서버는 알려 주기만 하고 쓰기는 REST다.
// 연결 ws://호스트/ws/nexus, 구독은 /user/queue/events 하나 (세션 쿠키로 사용자가 정해진다)
import { Client } from '@stomp/stompjs'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { applyEvent, type RealtimeEvent } from '@/domain/realtime'
import type { NotificationType } from '@/domain/types'
import { usePresenceStore } from '@/stores/presence'
import { pushNotice } from './shell/pushStore'

const NOTICE_TITLE: Record<NotificationType, string> = { mention: '멘션', thread: '스레드', node: '노드', assign: '담당 지정', due: '마감 임박' }

/** 테스트(jsdom)와 가짜 API로 개발할 때(pnpm dev)는 연결하지 않는다. 서버에 붙여 개발할 때는 pnpm dev:server */
const enabled = import.meta.env.MODE !== 'test' && !(import.meta.env.DEV && import.meta.env.VITE_MOCK !== 'off')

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
            applyEvent(qc, event, { onPresence: presence.apply, onNotice: (n, signal) => { if (signal) pushNotice(NOTICE_TITLE[n.type], n.text, n.target) } })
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
