// ConversationList: 찾기 · 안 읽은 대화만 · 새 대화 · 범위(전체/개인/프로젝트) · 전체 스레드 · 개인 대화 / 프로젝트 대화 2단
import { BellOff, ChevronRight, Eye, EyeOff, MessagesSquare, Plus } from 'lucide-react'
import { createElement } from 'react'
import { useViewState } from '@/stores/viewState'
import { Link, useNavigate } from 'react-router'
import { IconButton } from '@/design/Button'
import { FilterChip } from '@/design/choice'
import { cx } from '@/design/cx'
import { AvatarWithTag, CountBadge } from '@/design/display'
import { SearchInput, Select } from '@/design/inputs'
import { useChannels, useMe, useMessages, useProjects, useUsers } from '@/domain/api'
import { mdPlain } from '@/shared/renderMarkdown'
import { filesLabel } from '@/features/files/upload'
import { useChatActions } from '@/domain/chat'
import type { Channel } from '@/domain/types'
import { openMenu } from '@/shared/contextMenu'
import { useHintRef } from '@/shared/hint'
import { roomIcon, roomName } from './room'
import { roomMenuItems, useRoomDialogs } from './roomMenu'
import s from './chatPage.module.css'

const ITEM_HINT = { keys: [['클릭', '대화 열기'], ['우클릭', '읽음 · 알림 끄기 · 멤버 · 나가기']] as [string, string][] }

export function ConversationList({ current, width }: { current: string; width?: number }) {
  const all = useChannels().data ?? []
  const channels = all.filter((c) => !c.hidden)
  const chat = useChatActions()
  const projects = useProjects().data ?? []
  const users = useUsers().data ?? []
  const me = useMe().data
  const [q, setQ] = useViewState('chat:q', '')
  const [unreadOnly, setUnreadOnly] = useViewState('chat:unreadOnly', false)
  const [scope, setScope] = useViewState('chat:scope', 'all')
  const [folded, setFolded] = useViewState<Record<string, boolean>>('chat:folded', {})
  const name = (c: Channel) => roomName(c, users, me?.id)
  const keep = (c: Channel) => (!q.trim() || name(c).toLowerCase().includes(q.trim().toLowerCase())) && (!unreadOnly || c.unread > 0)
  const personal = channels.filter((c) => !c.projectId && keep(c)).sort((a, b) => Number(b.type === 'self') - Number(a.type === 'self') || a.type.localeCompare(b.type))
  // 숨긴 1:1 · 나와의 대화: 목록 맨 아래 "숨긴 대화"에 접어 두고 다시 보이게 할 수 있다
  const hidden = all.filter((c) => c.hidden && !c.projectId && keep(c))
  const threads = channels.filter((c) => c.type === 'thread')
  // 범위: 전체 / 개인 대화만 / 스페이스 대화만 / 스페이스 하나
  const showPersonal = scope === 'all' || scope === 'personal'
  const shownProjects = scope === 'personal' ? [] : projects.filter((p) => scope === 'all' || scope === 'spaces' || scope === p.id)
  return (
    <nav className={s.list} aria-label="대화 목록" style={width ? { width } : undefined}>
      <div className={s.tools}>
        <SearchInput placeholder="대화 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="대화 찾기" />
        <IconButton icon={Plus} label="새 대화" bordered onClick={() => useRoomDialogs.setState({ newChat: true })} />
      </div>
      <div className={s.tools}>
        <Select aria-label="대화 범위" value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="all">전체 대화</option><option value="personal">개인 대화만</option><option value="spaces">스페이스 대화만</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.key} · {p.name}</option>)}
        </Select>
        <FilterChip active={unreadOnly} onToggle={() => setUnreadOnly(!unreadOnly)}>안 읽은 대화만</FilterChip>
      </div>
      <div className={s.scroll}>
        <Link to="/chat/threads" className={cx(s.item, current === 'threads' && s.on)}>
          <MessagesSquare size={16} className={s.threadIc} /><span className={s.itemName}>전체 스레드</span>
          <CountBadge count={threads.reduce((n, c) => n + c.unread, 0)} />
        </Link>
        {showPersonal && <>
          {/* 개인 대화(나와의 대화·1:1)와 그룹 대화를 나눠 각각 접는다. 접혀 있어도 안 읽은 수는 보인다 */}
          {([['__personal', '개인 대화', personal.filter((c) => c.type !== 'group')], ['__group', '그룹 대화', personal.filter((c) => c.type === 'group')]] as const).map(([key, title, list]) => list.length > 0 && (
            <div key={key}>
              <button type="button" className={cx(s.section, s.tierHead)} aria-expanded={!folded[key]} onClick={() => setFolded({ ...folded, [key]: !folded[key] })}>
                <ChevronRight size={13} /><span>{title} {list.length}</span>{folded[key] && <CountBadge count={list.reduce((n, c) => n + c.unread, 0)} />}
              </button>
              {!folded[key] && list.map((c) => <Item key={c.id} c={c} current={current} name={name(c)} />)}
            </div>
          ))}
          {hidden.length > 0 && <>
            <button type="button" className={cx(s.section, s.hiddenHead)} aria-expanded={folded.__hidden === false} onClick={() => setFolded({ ...folded, __hidden: folded.__hidden === false })}>
              <ChevronRight size={13} /><EyeOff size={13} /><span>숨긴 대화 {hidden.length}</span>
            </button>
            {folded.__hidden === false && hidden.map((c) => (
              <div key={c.id} className={s.hiddenRow}>
                <Item c={c} current={current} name={name(c)} sub />
                <button type="button" className={s.unhide} onClick={() => void chat.updateRoom(c.id, { hidden: false })} aria-label={`${c.type === 'self' ? '나와의 대화' : name(c)} 다시 보이기`}>
                  <Eye size={13} />다시 보이기
                </button>
              </div>
            ))}
          </>}
        </>}
        {shownProjects.length > 0 && <div className={s.tier}>스페이스 대화</div>}
        {shownProjects.map((p) => {
          const list = channels.filter((c) => c.projectId === p.id && c.type === 'channel' && keep(c))
          const th = threads.filter((c) => c.projectId === p.id)
          const unread = [...list, ...th].reduce((n, c) => n + c.unread, 0)
          const isFolded = folded[p.id] ?? !unread   // 활동(안 읽음) 없는 프로젝트는 접힌 채 시작
          return (
            <div key={p.id}>
              <button type="button" className={s.section} aria-expanded={!isFolded} onClick={() => setFolded({ ...folded, [p.id]: !isFolded })}>
                <ChevronRight size={13} /><b>{p.key}</b><span>{p.name}</span>{isFolded && <CountBadge count={unread} />}
              </button>
              {!isFolded && <>
                {th.length > 0 && <Link to={`/chat/threads-${p.id}`} className={cx(s.item, s.sub, current === `threads-${p.id}` && s.on)}>
                  <MessagesSquare size={14} className={s.threadIc} /><span className={s.itemName}>스레드 {th.length}개</span><CountBadge count={th.reduce((n, c) => n + c.unread, 0)} />
                </Link>}
                {list.map((c) => <Item key={c.id} c={c} current={current} name={name(c)} sub />)}
              </>}
            </div>
          )
        })}
      </div>
    </nav>
  )
}

/** ConversationItem: 유형별 모양 + 마지막 메시지 미리보기 + 알림 꺼짐. 우클릭 = RoomContextMenu */
function Item({ c, current, name, sub }: { c: Channel; current: string; name: string; sub?: boolean }) {
  const users = useUsers().data ?? []
  const me = useMe().data
  const chat = useChatActions()
  const navigate = useNavigate()
  const last = useMessagesLast(c.id)
  const ref = useHintRef(ITEM_HINT)
  const other = c.type === 'dm' ? users.find((u) => u.id !== me?.id && c.members.includes(u.id)) : c.type === 'self' ? me : undefined
  return (
    <div ref={ref} role="link" tabIndex={0} className={cx(s.item, sub && s.sub, c.id === current && s.on)} data-room={c.id}
      onClick={() => navigate(`/chat/${c.id}`)} onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/chat/${c.id}`) }}
      onContextMenu={(e) => me && openMenu(e, roomMenuItems(chat, c, me.id, { fromList: true }), name)}>
      {other ? <AvatarWithTag user={other} size={26} badge={c.type === 'dm' && other.online !== false ? <i className={s.online} /> : undefined} />
        : <span className={s.roomIc}>{createElement(roomIcon(c), { size: 15 })}</span>}
      <span className={s.itemBody}>
        <span className={s.itemName}>{c.type === 'self' ? '나와의 대화' : name}{c.type === 'group' && <small> {c.members.length}</small>}</span>
        {last && <span className={s.preview}>{last}</span>}
      </span>
      {c.muted && <BellOff size={13} className={s.muted} aria-label="알림 꺼짐" />}
      <CountBadge count={c.unread} muted={c.muted} />
    </div>
  )
}

function useMessagesLast(channelId: string) {
  const list = useMessages(channelId).data ?? []
  const m = list.at(-1)
  return m ? mdPlain(m.text, 34) || filesLabel(m.files) : ''
}
