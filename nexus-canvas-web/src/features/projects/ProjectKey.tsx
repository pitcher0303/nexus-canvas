// ProjectKey: 프로젝트 키 배지 (홈 목록과 같은 프로젝트 색) + 선택적으로 이름
import { useProjects } from '@/domain/api'
import { projectColor } from '@/domain/projectColor'
import type { Project } from '@/domain/types'
import s from './ProjectKey.module.css'

export function ProjectKey({ project, name = true }: { project: Pick<Project, 'id' | 'key' | 'name'>; name?: boolean }) {
  const projects = useProjects().data ?? []
  return (
    <span className={s.wrap}>
      <b className={s.key} style={{ background: projectColor(projects, project.id) }}>{project.key}</b>
      {name && <span className={s.name}>{project.name}</span>}
    </span>
  )
}
