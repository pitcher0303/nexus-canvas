// ProjectSummary: Hero(키·이름·멤버·바로가기·설명) + StatCard 4개 + 내 노드 · 오늘 할 일 · 스프린트 · 최근 대화
import { CalendarDays, ChartGantt, ListChecks, MessageSquare, SquareKanban, Star, Zap, type LucideIcon } from 'lucide-react'
import { createElement, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { spaceColor } from '@/domain/spaceColor'
import { AvatarStack, EmptyState, ProgressBar } from '@/design/display'
import { useChannels, useMe, useNodes, useSpaces, useSprints, useFocuses, useUsers } from '@/domain/api'
import { isDone, sprintOf } from '@/domain/nodeRules'
import { todoOn } from '@/domain/todoRules'
import type { Space } from '@/domain/types'
import { NodeRow } from '@/features/node/NodeRow'
import { OverdueToTodayButton, TodoRow } from '@/features/todo/TodoRow'
import { shiftDay } from '@/features/schedule/ganttRange'
import { todayIso } from '@/features/todo/useTodoActions'
import { Markdown } from '@/shared/Markdown'
import { RecentChatCard } from './RecentChatCard'
import s from './home.module.css'
import { DueSoonCard } from './DueSoonCard'

function Stat({ icon, color, label, value, sub }: { icon: LucideIcon; color: string; label: string; value: ReactNode; sub: string }) {
  return (
    <div className={s.stat} style={{ '--c': color } as CSSProperties}>
      <span className={s.statIc}>{createElement(icon, { size: 18 })}</span>
      <div><small>{label}</small><b>{value}</b><span>{sub}</span></div>
    </div>
  )
}

export function SpaceSummary({ space: p }: { space: Space }) {
  const color = spaceColor(useSpaces().data ?? [], p.id)
  const nodes = useNodes(p.id).data ?? []
  const sprints = useSprints(p.id).data ?? []
  const focuses = useFocuses().data ?? []
  const channels = useChannels().data ?? []
  const users = useUsers().data ?? []
  const me = useMe().data
  const today = todayIso()
  const done = (n: (typeof nodes)[number]) => isDone(p, n)
  const mine = nodes.filter((n) => n.assigneeId === me?.id && !done(n)).sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'))
  const soon = mine.filter((n) => n.due && n.due <= shiftDay(today, 2)).length   // 마감 임박 = 2일 이내(지난 것 포함)
  const ids = new Set(nodes.map((n) => n.id))
  const todayTodos = focuses.filter((t) => todoOn(t, today))
  const sprint = sprints.find((sp) => today >= sp.start && today <= sp.end)
  const inSprint = sprint ? nodes.filter((n) => sprintOf(sprints, n)?.id === sprint.id) : []
  const sprintDone = inSprint.filter(done).length
  const unread = channels.filter((c) => c.spaceId === p.id).reduce((a, c) => a + c.unread, 0)
  const projTodos = todayTodos.filter((t) => !t.nodeIds.length || t.nodeIds.some((x) => ids.has(x)))
  return (
    <div className={s.sum} style={{ '--pc': color } as CSSProperties}>
      <div className={s.greet}>
        <h1>안녕하세요, {me?.name ?? ''}님 👋</h1>
        <span>{new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</span>
      </div>
      <div className={s.hero}>
        <div className={s.heroTop}>
          <span className={s.heroKey}>{p.key}</span><h2>{p.name}</h2>
          <AvatarStack users={users.filter((u) => p.members.includes(u.id))} max={5} />
          <span style={{ flex: 1 }} />
          <Link to="/canvas" className={s.jump}><SquareKanban size={14} />캔버스</Link>
          <Link to="/timeline" className={s.jump}><ChartGantt size={14} />타임라인</Link>
          <Link to="/focus" className={s.jump}><CalendarDays size={14} />포커스</Link>
          <Link to="/chat" className={s.jump}><MessageSquare size={14} />채팅</Link>
        </div>
        <p className={s.counts}>노드 {nodes.length}개 · 완료 {nodes.filter(done).length}개 · 스테이지 {p.stages.length}개</p>
        {p.desc && <Markdown source={p.desc} />}
      </div>
      <div className={s.stats}>
        <Stat icon={SquareKanban} color="#4f46e5" label="이 스페이스의 내 노드" value={mine.length} sub={`마감 임박 ${soon}`} />
        <Stat icon={ListChecks} color="#16a34a" label="오늘 할 일" value={`${todayTodos.filter((t) => t.done).length}/${todayTodos.length}`} sub="완료/전체" />
        <Stat icon={ChartGantt} color="#9333ea" label="스프린트 진행률" value={`${inSprint.length ? Math.round((sprintDone / inSprint.length) * 100) : 0}%`} sub={sprint ? `${sprint.name} · 남은 일 ${inSprint.length - sprintDone}` : '진행 중인 스프린트 없음'} />
        <Stat icon={MessageSquare} color="#ea580c" label="안 읽은 메시지" value={unread} sub="채널 + 스레드" />
      </div>
      <DueSoonCard />
      <div className={s.grid2}>
        <section className={s.card}><h3><span><Star size={15} className={s.hStar} />내 노드</span></h3>{mine.length ? mine.slice(0, 8).map((n) => <NodeRow key={n.id} nodeId={n.id} showOwner={false} />) : <EmptyState text="맡은 노드가 없어요 🎉" />}</section>
        <section className={s.card}><h3><span><ListChecks size={15} className={s.hTodo} />오늘 할 일</span> <OverdueToTodayButton /></h3>{projTodos.length ? projTodos.map((t) => <TodoRow key={t.id} todo={t} />) : <EmptyState text="오늘 할 일이 없어요 ☕" />}</section>
        <section className={s.card}><h3><span><Zap size={15} className={s.hZap} />스프린트</span> {sprint && <small>{sprint.name}</small>}</h3>{sprint
          ? <><ProgressBar value={inSprint.length ? sprintDone / inSprint.length : null} width={200} /><div className={s.rowsList}>{inSprint.map((n) => <NodeRow key={n.id} nodeId={n.id} />)}</div></>
          : <EmptyState text="진행 중인 스프린트가 없어요" />}</section>
        <RecentChatCard spaceId={p.id} />
      </div>
    </div>
  )
}
