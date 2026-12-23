// ProjectSummary: Hero(키·이름·멤버·바로가기·설명) + StatCard 4개 + 내 노드 · 오늘 할 일 · 스프린트 · 최근 대화
import { CalendarDays, ChartGantt, MessageSquare, SquareKanban } from 'lucide-react'
import { Link } from 'react-router'
import { AvatarStack, EmptyState, ProgressBar } from '@/design/display'
import { useChannels, useMe, useNodes, useSprints, useTodos, useUsers } from '@/domain/api'
import { isDone, sprintOf } from '@/domain/nodeRules'
import { todoOn } from '@/domain/todoRules'
import type { Project } from '@/domain/types'
import { NodeChip } from '@/features/node/NodeChip'
import { OverdueToTodayButton, TodoRow } from '@/features/todo/TodoRow'
import { shiftDay } from '@/features/schedule/ganttRange'
import { todayIso } from '@/features/todo/useTodoActions'
import { Markdown } from '@/shared/Markdown'
import { RecentChatCard } from './RecentChatCard'
import s from './home.module.css'

export function ProjectSummary({ project: p }: { project: Project }) {
  const nodes = useNodes(p.id).data ?? []
  const sprints = useSprints(p.id).data ?? []
  const todos = useTodos().data ?? []
  const channels = useChannels().data ?? []
  const users = useUsers().data ?? []
  const me = useMe().data
  const today = todayIso()
  const done = (n: (typeof nodes)[number]) => isDone(p, n)
  const mine = nodes.filter((n) => n.assigneeId === me?.id && !done(n)).sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'))
  const soon = mine.filter((n) => n.due && n.due <= shiftDay(today, 2)).length   // 마감 임박 = 2일 이내(지난 것 포함)
  const ids = new Set(nodes.map((n) => n.id))
  const todayTodos = todos.filter((t) => todoOn(t, today))
  const sprint = sprints.find((sp) => today >= sp.start && today <= sp.end)
  const inSprint = sprint ? nodes.filter((n) => sprintOf(sprints, n)?.id === sprint.id) : []
  const sprintDone = inSprint.filter(done).length
  const unread = channels.filter((c) => c.projectId === p.id).reduce((a, c) => a + c.unread, 0)
  const projTodos = todayTodos.filter((t) => !t.nodeIds.length || t.nodeIds.some((x) => ids.has(x)))
  return (
    <div className={s.sum}>
      <div className={s.hero}>
        <div className={s.heroTop}>
          <span className={s.heroKey}>{p.key}</span><h2>{p.name}</h2>
          <AvatarStack users={users.filter((u) => p.members.includes(u.id))} max={5} />
          <span style={{ flex: 1 }} />
          <Link to="/kanban" className={s.jump}><SquareKanban size={14} />칸반</Link>
          <Link to="/schedule" className={s.jump}><ChartGantt size={14} />일정</Link>
          <Link to="/calendar" className={s.jump}><CalendarDays size={14} />캘린더</Link>
          <Link to="/chat" className={s.jump}><MessageSquare size={14} />채팅</Link>
        </div>
        <p className={s.counts}>노드 {nodes.length}개 · 완료 {nodes.filter(done).length}개 · 컬럼 {p.statuses.length}개</p>
        {p.desc && <Markdown source={p.desc} />}
      </div>
      <div className={s.stats}>
        <div className={s.stat}><small>이 프로젝트의 내 노드</small><b>{mine.length}</b><span>마감 임박 {soon}</span></div>
        <div className={s.stat}><small>오늘 할 일</small><b>{todayTodos.filter((t) => t.done).length}/{todayTodos.length}</b><span>완료/전체</span></div>
        <div className={s.stat}><small>스프린트 진행률</small><b>{inSprint.length ? Math.round((sprintDone / inSprint.length) * 100) : 0}%</b><span>{sprint ? `${sprint.name} · 남은 일 ${inSprint.length - sprintDone}` : '진행 중인 스프린트 없음'}</span></div>
        <div className={s.stat}><small>안 읽은 메시지</small><b>{unread}</b><span>채널 + 스레드</span></div>
      </div>
      <div className={s.grid2}>
        <section className={s.card}><h3>내 노드</h3>{mine.length ? mine.slice(0, 8).map((n) => <div key={n.id} className={s.line}><NodeChip nodeId={n.id} /></div>) : <EmptyState text="맡은 노드가 없어요" />}</section>
        <section className={s.card}><h3>오늘 할 일 <OverdueToTodayButton /></h3>{projTodos.length ? projTodos.map((t) => <TodoRow key={t.id} todo={t} />) : <EmptyState text="오늘 할 일이 없어요" />}</section>
        <section className={s.card}><h3>스프린트 {sprint && <small>{sprint.name}</small>}</h3>{sprint
          ? <><ProgressBar value={inSprint.length ? sprintDone / inSprint.length : null} width={200} /><div className={s.chips}>{inSprint.map((n) => <NodeChip key={n.id} nodeId={n.id} />)}</div></>
          : <EmptyState text="진행 중인 스프린트가 없어요" />}</section>
        <RecentChatCard projectId={p.id} />
      </div>
    </div>
  )
}
