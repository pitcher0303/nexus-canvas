// 작은 창 + 최소화 독. 대화방·노드 스레드를 어느 화면에서든 그 자리에서 띄운다. 채팅 화면에서는 숨긴다
import { MessagesSquare, X } from 'lucide-react'
import { useEffect, type PointerEvent as ReactPointerEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { CountBadge } from '@/design/display'
import { useChannels, useMe, useUsers } from '@/domain/api'
import { MiniRoom } from '@/features/chat/MiniRoom'
import { roomIcon, roomName } from '@/features/chat/room'
import { ThreadPanel } from '@/features/chat/ThreadPanel'
import { useSplitWidth } from '@/hooks/useSplitter'
import { setThreadOpener } from '@/shared/openThread'
import { setRoomOpener } from '@/shared/openRoom'
import { useMiniStore, type MiniGeo } from '@/stores/mini'
import { useUiStore } from '@/stores/ui'
import s from './MiniWindow.module.css'
import { useNodeKeyOf } from '@/features/node/useNodeKey'

const MIN_W = 320, MIN_H = 280, DEF_W = 380, DEF_H = 520

/** 채팅 옆 스레드 패널이 그려지면 data-flash로 잠깐 강조 (그려질 때까지 몇 번 찾아본다) */
function flashThreadPanel(nodeId: string, tries = 10) {
  const el = document.querySelector<HTMLElement>(`section[data-thread="${nodeId.replace(/"/g, '')}"]`)
  if (!el) { if (tries > 0) window.setTimeout(() => flashThreadPanel(nodeId, tries - 1), 60); return }
  el.removeAttribute('data-flash')
  void el.offsetWidth
  el.setAttribute('data-flash', '')
  window.setTimeout(() => el.removeAttribute('data-flash'), 1500)
}

function defaultGeo(peekWidth: number): MiniGeo {
  const right = 22 + peekWidth, bottom = 64
  return { w: DEF_W, h: DEF_H, left: Math.max(8, innerWidth - right - DEF_W), top: Math.max(8, innerHeight - bottom - DEF_H) }
}

export function MiniWindowHost() {
  const { wins, active, geo, open, minimize, close, closeMinimized, activate, setGeo } = useMiniStore()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const inChat = pathname.startsWith('/chat')
  const peekOpen = useUiStore((st) => !!st.peek)
  const peekWidth = useSplitWidth('peek', 460)
  const channels = useChannels().data ?? []
  const users = useUsers().data ?? []
  const me = useMe().data
  const keyOf = useNodeKeyOf()

  // 여는 함수 등록: 채팅 화면이면 채팅 안에서, 아니면 작은 창
  useEffect(() => {
    // 채팅 화면이면 지금 대화방 옆 패널로(?thread=), 아니면 작은 창 (주소는 라우터 기준)
    setThreadOpener((nodeId) => {
      if (!inChat) { open('thread', nodeId); return }
      // 채팅 화면: 오른쪽 스레드 패널에 연다. 노드 상세가 그 위를 덮고 있으면 닫고, 패널을 잠깐 강조해 어디에 열렸는지 보여 준다
      useUiStore.getState().closePeek()
      const p = new URLSearchParams(search); p.set('thread', nodeId)
      navigate(`${pathname}?${p}`)
      flashThreadPanel(nodeId)
    })
    setRoomOpener(navigate, (roomId) => open('room', roomId), () => inChat)
  }, [navigate, open, inChat, pathname, search])

  if (inChat) return null
  const win = wins.find((w) => w.key === active)
  const g = geo ?? defaultGeo(peekOpen ? peekWidth : 0)

  /** mode: 'move' = 머리 끌기, 'n' 's' 'e' 'w' 조합 = 변·모서리 크기 조절 */
  const startDrag = (mode: string) => (e: ReactPointerEvent) => {
    if (e.button !== 0 || (mode === 'move' && (e.target as Element).closest('button'))) return
    e.preventDefault()
    const sx = e.clientX, sy = e.clientY, start = { ...g }
    document.body.dataset.dragging = 'mini'
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy
      const n = { ...start }
      if (mode === 'move') { n.left += dx; n.top += dy } else {
        if (mode.includes('e')) n.w = Math.max(MIN_W, start.w + dx)
        if (mode.includes('s')) n.h = Math.max(MIN_H, start.h + dy)
        if (mode.includes('w')) { n.w = Math.max(MIN_W, start.w - dx); n.left = start.left + start.w - n.w }
        if (mode.includes('n')) { n.h = Math.max(MIN_H, start.h - dy); n.top = start.top + start.h - n.h }
      }
      n.left = Math.min(Math.max(0, n.left), innerWidth - 80)
      n.top = Math.min(Math.max(0, n.top), innerHeight - 40)
      setGeo(n)
    }
    const up = () => {
      delete document.body.dataset.dragging
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  const reset = () => setGeo(null)
  const label = (kind: string, id: string) => {
    if (kind === 'thread') return { Icon: MessagesSquare, name: `${keyOf(id)} 스레드`, unread: channels.find((c) => c.nodeId === id)?.unread ?? 0 }
    const c = channels.find((x) => x.id === id)
    return { Icon: roomIcon(c), name: roomName(c, users, me?.id), unread: c?.unread ?? 0 }
  }

  return (
    <>
      {win && (
        <div className={s.win} style={{ left: g.left, top: g.top, width: g.w, height: g.h }} role="region" aria-label="작은 창" data-peek-keep>
          {win.kind === 'thread'
            ? <ThreadPanel nodeId={win.id} variant="window" onMinimize={minimize} onClose={() => close(win.key)} onHeadPointerDown={startDrag('move')} onHeadDoubleClick={reset} />
            : <MiniRoom roomId={win.id} onMinimize={minimize} onClose={() => close(win.key)} onHeadPointerDown={startDrag('move')} onHeadDoubleClick={reset} />}
          {['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((m) => <span key={m} className={s[`h_${m}`]} onPointerDown={startDrag(m)} />)}
        </div>
      )}
      {wins.some((w) => w.key !== active) && (
        <div className={s.dock} style={{ right: 22 + (peekOpen ? peekWidth : 0) }} data-peek-keep>
          {wins.filter((w) => w.key !== active).map((w) => {
            const { Icon, name, unread } = label(w.kind, w.id)
            return (
              <div key={w.key} className={s.chip}>
                <button type="button" onClick={() => activate(w.key)}><Icon size={14} /><span>{name}</span><CountBadge count={unread} /></button>
                <button type="button" aria-label={`${name} 닫기`} onClick={() => close(w.key)}><X size={13} /></button>
              </div>
            )
          })}
          {/* 2개 이상 쌓이면 한 번에 닫기. 독은 오른쪽부터 쌓이므로(row-reverse) 마지막에 두면 맨 왼쪽에 온다 */}
          {wins.filter((w) => w.key !== active).length > 1 && (
            <button type="button" className={s.closeAll} onClick={closeMinimized}><X size={13} />모두 닫기</button>
          )}
        </div>
      )}
    </>
  )
}
