// NotificationsPage: 탭 알림함 / 알림 설정 (/notifications/:tab?)
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { AtSign, Bell, CalendarClock, CheckCheck, MessagesSquare, SquareKanban, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useViewState } from '@/stores/viewState'
import { useNavigate, useParams } from 'react-router'
import { pushNotice, openPushTarget } from '@/app/shell/pushStore'
import { Button } from '@/design/Button'
import { FilterChip, SegmentedControl } from '@/design/choice'
import { cx } from '@/design/cx'
import { EmptyState } from '@/design/display'
import { useNotifications } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import type { NotificationType } from '@/domain/types'
import { NotificationPrefs } from './NotificationPrefs'
import s from './notifications.module.css'

const TYPES: [NotificationType, string, typeof Bell][] = [['mention', '멘션', AtSign], ['thread', '스레드', MessagesSquare], ['node', '노드', SquareKanban], ['assign', '할당', UserPlus], ['due', '마감', CalendarClock]]
const PAGE = 15
const dayLabel = (iso: string) => {
  const d = differenceInCalendarDays(new Date(), parseISO(iso))
  return d <= 0 ? '오늘' : d === 1 ? '어제' : `${d}일 전`
}

export function NotificationsPage() {
  const { tab } = useParams()
  const navigate = useNavigate()
  const list = useNotifications().data ?? []
  const chat = useChatActions()
  const [filter, setFilter] = useViewState<'all' | 'unread' | NotificationType>('notifications:filter', 'all')
  const [limit, setLimit] = useState(PAGE)
  const shown = list.filter((n) => filter === 'all' || (filter === 'unread' ? !n.read : n.type === filter)).sort((a, b) => b.at.localeCompare(a.at))
  const groups: [string, typeof shown][] = []
  for (const n of shown.slice(0, limit)) {
    const label = dayLabel(n.at), last = groups.at(-1)
    if (last?.[0] === label) last[1].push(n); else groups.push([label, [n]])
  }
  const count = (f: typeof filter) => list.filter((n) => f === 'all' || (f === 'unread' ? !n.read : n.type === f)).length
  return (
    <div className={s.page}>
      <div className={s.titleBar}>
        <h1>알림</h1>
        <SegmentedControl label="알림 탭" value={tab === 'settings' ? 'settings' : 'inbox'} onChange={(v) => navigate(v === 'settings' ? '/notifications/settings' : '/notifications')}
          items={[['inbox', '알림함'], ['settings', '알림 설정']]} />
        <span style={{ flex: 1 }} />
        {tab !== 'settings' && <Button size="sm" icon={CheckCheck} disabled={!count('unread')} onClick={() => void chat.readNotification('all')}>모두 읽음</Button>}
      </div>
      {tab === 'settings' ? <NotificationPrefs onTest={() => pushNotice('브라우저 알림 테스트', '이렇게 보입니다. 누르면 알림함으로 갑니다.', { kind: 'node', id: 'NX-101' })} /> : (
        <>
          <div className={s.filters}>
            <FilterChip active={filter === 'all'} onToggle={() => setFilter('all')}>전체 {count('all')}</FilterChip>
            <FilterChip active={filter === 'unread'} onToggle={() => setFilter('unread')} color="var(--bad)">안 읽음 {count('unread')}</FilterChip>
            {TYPES.map(([t, label, Icon]) => <FilterChip key={t} active={filter === t} onToggle={() => setFilter(t)} icon={Icon}>{label} {count(t)}</FilterChip>)}
          </div>
          {groups.map(([label, items]) => (
            <section key={label} className={s.group} aria-label={label}>
              <h3>{label}</h3>
              {items.map((n) => {
                const Icon = TYPES.find(([t]) => t === n.type)?.[2] ?? Bell
                return (
                  <button key={n.id} type="button" className={cx(s.item, !n.read && s.unread)} onClick={() => { void chat.readNotification(n.id); openPushTarget(n.target) }}>
                    <span className={s.ic}><Icon size={15} /></span><span className={s.text}>{n.text}</span><time>{format(parseISO(n.at), 'HH:mm')}</time>
                  </button>
                )
              })}
            </section>
          ))}
          {!shown.length && <EmptyState icon={Bell} text="알림이 없어요" />}
          {shown.length > limit && <Button onClick={() => setLimit(limit + PAGE)}>이전 알림 더 보기</Button>}
        </>
      )}
    </div>
  )
}
