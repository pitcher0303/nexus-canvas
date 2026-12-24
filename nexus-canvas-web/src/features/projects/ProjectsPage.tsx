// ProjectsPage: 프로젝트 카드(누르면 현재 프로젝트 전환) + 선택 프로젝트 정보·멤버 관리 + 새 프로젝트
import { Pencil, Plus, UserMinus, UserPlus } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useState } from 'react'
import { Button, IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { AvatarStack, AvatarWithTag, ProgressBar, Tag } from '@/design/display'
import { useAllNodes, useMe, useProjects, useUsers } from '@/domain/api'
import { isDone } from '@/domain/nodeRules'
import { useProjectActions } from '@/domain/projects'
import { Markdown } from '@/shared/Markdown'
import { useUiStore } from '@/stores/ui'
import { InviteDialog, ProjectCreateDialog, ProjectEditDialog } from './ProjectDialogs'
import s from './projects.module.css'

export function ProjectsPage() {
  const projects = useProjects().data ?? []
  const nodes = useAllNodes()
  const users = useUsers().data ?? []
  const me = useMe().data
  const pa = useProjectActions()
  const { currentProjectId, setProject } = useUiStore()
  const [params, setParams] = useSearchParams()
  const [edit, setEdit] = useState(false)
  const [invite, setInvite] = useState(false)
  const creating = params.get('new') === '1'
  const current = projects.find((p) => p.id === currentProjectId) ?? projects[0]
  const nodesOf = (pid: string) => nodes.filter((n) => n.projectId === pid)
  return (
    <div className={s.page}>
      <div className={s.titleBar}>
        <h1>스페이스</h1><span className={s.sub}>{projects.length}개</span>
        <span style={{ flex: 1 }} />
        <Button size="sm" variant="primary" icon={Plus} onClick={() => setParams({ new: '1' })}>새 스페이스</Button>
      </div>
      <div className={s.grid}>
        {projects.map((p) => {
          const ns = nodesOf(p.id), done = ns.filter((n) => isDone(p, n)).length
          return (
            <button key={p.id} type="button" className={cx(s.card, p.id === current?.id && s.on)} onClick={() => setProject(p.id)} aria-pressed={p.id === current?.id}>
              <div className={s.cardTop}><b className={s.key}>{p.key}</b><span className={s.name}>{p.name}</span></div>
              <p className={s.desc}>{p.desc || '설명 없음'}</p>
              <AvatarStack users={users.filter((u) => p.members.includes(u.id))} max={5} size={22} />
              <div className={s.nums}><span>노드 {ns.length}</span><span>완료 {done}</span><span>스테이지 {p.statuses.length}</span></div>
              <ProgressBar value={ns.length ? done / ns.length : null} width={160} />
            </button>
          )
        })}
      </div>
      {current && (
        <div className={s.detail}>
          <section className={s.panel}>
            <h3>{current.key} · {current.name} <IconButton icon={Pencil} size="sm" label="이름·설명 편집" onClick={() => setEdit(true)} /></h3>
            {current.desc ? <Markdown source={current.desc} /> : <p className={s.none}>설명이 없어요</p>}
          </section>
          <section className={s.panel} aria-label="멤버">
            <h3>멤버 {current.members.length} <Button size="sm" icon={UserPlus} onClick={() => setInvite(true)}>멤버 초대</Button></h3>
            {users.filter((u) => current.members.includes(u.id)).map((u) => (
              <div key={u.id} className={s.member}>
                <AvatarWithTag user={u} size={28} /><b>{u.name}</b>{u.role === 'admin' && <Tag tone="pri">관리자</Tag>}
                <small>진행 중 노드 {nodesOf(current.id).filter((n) => n.assigneeId === u.id && !isDone(current, n)).length}</small>
                <span style={{ flex: 1 }} />
                {u.id !== me?.id && <Button size="sm" variant="ghost" icon={UserMinus}
                  onClick={() => void pa.setMembers(current.id, current.members.filter((x) => x !== u.id), `${u.name}님을 내보냈어요`)}>내보내기</Button>}
              </div>
            ))}
          </section>
        </div>
      )}
      {creating && <ProjectCreateDialog onClose={() => setParams({})} />}
      {edit && current && <ProjectEditDialog project={current} onClose={() => setEdit(false)} />}
      {invite && current && <InviteDialog project={current} onClose={() => setInvite(false)} />}
    </div>
  )
}
