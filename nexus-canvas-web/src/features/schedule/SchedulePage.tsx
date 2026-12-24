// SchedulePage: 탭 간트 / 스프린트. 같은 데이터(노드 start·due)를 두 가지로 본다
import { Plus } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { Button } from '@/design/Button'
import { SegmentedControl } from '@/design/choice'
import { EmptyState } from '@/design/display'
import { useNodes, useProjects, useSprints } from '@/domain/api'
import { ProjectKey } from '@/features/projects/ProjectKey'
import { useUiStore } from '@/stores/ui'
import { GanttView } from './GanttView'
import { SprintBoardView } from './SprintBoardView'
import { SprintDialogs } from './SprintDialogs'
import { useSprintDialogs } from './useSprintActions'
import s from './schedule.module.css'

export function SchedulePage() {
  const pid = useUiStore((st) => st.currentProjectId)
  const project = (useProjects().data ?? []).find((p) => p.id === pid)
  const nodes = useNodes(pid).data ?? []
  const sprints = useSprints(pid).data ?? []
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'sprint' ? 'sprint' : 'gantt'
  const mode = params.get('view') === 'all' ? 'all' : 'root'
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); p.set(k, v); setParams(p, { replace: true }) }
  return (
    <div className={s.page}>
      <div className={s.titleBar}>
        <h1>타임라인</h1>{project && <span className={s.sub}><ProjectKey project={project} /></span>}
        <SegmentedControl label="보기" value={tab} onChange={(v) => set('tab', v)} items={[['gantt', '간트'], ['sprint', '스프린트']]} />
        <span className={s.sub}>간트와 스프린트는 같은 데이터를 두 가지로 봅니다. 한쪽에서 바꾸면 다른 쪽과 캔버스·포커스에 바로 반영됩니다.</span>
        <span style={{ flex: 1 }} />
        {tab === 'sprint' && <>
          <SegmentedControl label="노드 범위" value={mode} onChange={(v) => set('view', v)} items={[['root', '루트 노드만'], ['all', '전체 노드']]} />
          <Button size="sm" icon={Plus} onClick={() => useSprintDialogs.setState({ edit: { projectId: pid } })}>스프린트 추가</Button>
        </>}
      </div>
      {!project ? <EmptyState text="스페이스를 불러오는 중…" />
        : tab === 'gantt' ? <GanttView project={project} nodes={nodes} sprints={sprints} />
        : <SprintBoardView project={project} nodes={nodes} sprints={sprints} mode={mode} />}
      <SprintDialogs />
    </div>
  )
}
