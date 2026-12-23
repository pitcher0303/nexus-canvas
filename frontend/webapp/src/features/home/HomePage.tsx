// HomePage: 왼쪽 프로젝트 목록(즐겨찾기 → 활동순, 검색) + 오른쪽 선택 프로젝트 요약
import { Plus, Star } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useState } from 'react'
import { Button } from '@/design/Button'
import { cx } from '@/design/cx'
import { CountBadge, ProgressBar } from '@/design/display'
import { SearchInput } from '@/design/inputs'
import { useAllNodes, useChannels, useMe, useProjects } from '@/domain/api'
import { isDone } from '@/domain/nodeRules'
import { projectColor } from '@/domain/projectColor'
import { useProjectActions } from '@/domain/projects'
import type { Project } from '@/domain/types'
import { useUiStore } from '@/stores/ui'
import { ProjectSummary } from './ProjectSummary'
import s from './home.module.css'

export function HomePage() {
  const projects = useProjects().data ?? []
  const nodes = useAllNodes()
  const channels = useChannels().data ?? []
  const me = useMe().data
  const pa = useProjectActions()
  const navigate = useNavigate()
  const { currentProjectId, setProject } = useUiStore()
  const [q, setQ] = useState('')
  const stat = (p: Project) => {
    const ns = nodes.filter((n) => n.projectId === p.id)
    return {
      progress: ns.length ? ns.filter((n) => isDone(p, n)).length / ns.length : null,
      mine: ns.filter((n) => n.assigneeId === me?.id && !isDone(p, n)).length,
      unread: channels.filter((c) => c.projectId === p.id).reduce((a, c) => a + c.unread, 0),
    }
  }
  // 즐겨찾기 먼저, 그다음 활동순(안 읽은 메시지 + 내 노드가 많은 순)
  const sorted = projects.filter((p) => !q.trim() || `${p.key} ${p.name}`.toLowerCase().includes(q.trim().toLowerCase()))
    .map((p) => ({ p, ...stat(p) }))
    .sort((a, b) => Number(b.p.pinned) - Number(a.p.pinned) || (b.unread + b.mine) - (a.unread + a.mine))
  const current = projects.find((p) => p.id === currentProjectId) ?? projects[0]
  return (
    <div className={s.home}>
      <aside className={s.list} aria-label="프로젝트 목록">
        <div className={s.listHead}>
          <h1>프로젝트</h1>
          <Button size="sm" icon={Plus} onClick={() => navigate('/projects?new=1')}>새 프로젝트</Button>
        </div>
        <SearchInput placeholder="프로젝트 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="프로젝트 찾기" />
        <div className={s.rows}>
          {sorted.map(({ p, progress, mine, unread }, i) => (
            <div key={p.id}>
              {(i === 0 && p.pinned) && <div className={s.group}>⭐ 즐겨찾기</div>}
              {!p.pinned && (i === 0 || sorted[i - 1]!.p.pinned) && <div className={s.group}>🔥 활동순</div>}
              <div role="button" tabIndex={0} className={cx(s.row, p.id === current?.id && s.on)} onClick={() => setProject(p.id)}
                onKeyDown={(e) => { if (e.key === 'Enter') setProject(p.id) }} aria-current={p.id === current?.id}>
                <b className={s.key} style={{ background: projectColor(projects, p.id) }}>{p.key}</b>
                <span className={s.name}>{p.name}<ProgressBar value={progress} width={60} /></span>
                {mine > 0 && <small className={s.mine} title="내 진행 중 노드">{mine}</small>}
                <CountBadge count={unread} />
                <button type="button" className={cx(s.star, p.pinned && s.starOn)} aria-label={p.pinned ? '즐겨찾기 해제' : '즐겨찾기'} aria-pressed={p.pinned}
                  onClick={(e) => { e.stopPropagation(); void pa.update(p.id, { pinned: !p.pinned }) }}><Star size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      </aside>
      <section className={s.summary} aria-label="프로젝트 요약">{current && <ProjectSummary project={current} />}</section>
    </div>
  )
}
