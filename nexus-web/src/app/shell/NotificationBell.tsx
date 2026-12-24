// NotificationBell + BellPopover: 안 읽은 알림 수, 새 알림이 오면 벨이 흔들림, 팝오버에 최근 5개 + 모든 알림 보기
import { formatDistanceToNowStrict, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { AtSign, Bell, CalendarClock, MessagesSquare, SquareKanban, UserPlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { cx } from '@/design/cx'
import { useNotifications } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import type { NotificationType } from '@/domain/types'
import { openPushTarget } from './pushStore'
import s from './Topbar.module.css'

const NOTI_ICON: Record<NotificationType, typeof Bell> = { mention: AtSign, thread: MessagesSquare, node: SquareKanban, assign: UserPlus, due: CalendarClock }

export function NotificationBell() {
  const list = useNotifications().data ?? []
  const chat = useChatActions()
  const unread = list.filter((n) => !n.read).length
  const [open, setOpen] = useState(false)
  const [ring, setRing] = useState(false)
  const prev = useRef(unread)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (unread > prev.current) { setRing(true); const t = setTimeout(() => setRing(false), 900); prev.current = unread; return () => clearTimeout(t) }
    prev.current = unread
  }, [unread])
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div ref={box} className={s.bellWrap}>
      <button type="button" className={cx(s.bell, ring && s.ring)} aria-label={`알림 ${unread}개`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Bell size={19} />{unread > 0 && <span className={s.cnt}>{unread}</span>}
      </button>
      {open && (
        <div className={s.pop} role="region" aria-label="최근 알림">
          <div className={s.popHead}><b>알림</b>{unread > 0 && <button type="button" onClick={() => void chat.readNotification('all')}>모두 읽음</button>}</div>
          {list.slice(0, 5).map((n) => {
            const Icon = NOTI_ICON[n.type]
            return (
              <button key={n.id} type="button" className={cx(s.noti, !n.read && s.unread)}
                onClick={() => { setOpen(false); void chat.readNotification(n.id); openPushTarget(n.target.kind === 'room' ? { kind: 'room', id: n.target.id } : n.target) }}>
                <Icon size={15} /><span>{n.text}</span><time>{formatDistanceToNowStrict(parseISO(n.at), { locale: ko, addSuffix: true })}</time>
              </button>
            )
          })}
          {!list.length && <div className={s.none}>알림이 없어요</div>}
          <Link to="/notifications" className={s.all} onClick={() => setOpen(false)}>모든 알림 보기</Link>
        </div>
      )}
    </div>
  )
}
