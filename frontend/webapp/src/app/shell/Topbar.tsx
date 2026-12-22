// 상단바. 프로젝트 전환 메뉴·검색 창(CommandPalette)·새 노드 창은 1~3단계에서 연결한다
import { Bell, Plus, Search } from 'lucide-react'
import { Link } from 'react-router'
import { useNotifications, useProjects } from '@/domain/api'
import { useUiStore } from '@/stores/ui'
import s from './Topbar.module.css'

export function Topbar() {
  const { currentProjectId, setProject } = useUiStore()
  const projects = useProjects().data ?? []
  const unread = (useNotifications().data ?? []).filter((n) => !n.read).length
  return (
    <header className={s.bar}>
      {/* 임시: 기본 select. 1단계에서 ContextMenu 기반 ProjectSwitcher로 교체 */}
      <select className={s.proj} value={currentProjectId} onChange={(e) => setProject(e.target.value)} aria-label="프로젝트 전환">
        {projects.map((p) => <option key={p.id} value={p.id}>{p.key} · {p.name}</option>)}
      </select>
      <button className={s.search} disabled title="검색·명령 (3단계에서 연결)">
        <Search size={15} /><span>검색하거나 명령 실행…</span><span className={s.pfx}>#</span><span className={s.pfx}>@</span><span className={s.pfx}>$</span><kbd>Ctrl</kbd><kbd>K</kbd>
      </button>
      <span className={s.grow} />
      <button className={s.primary} disabled title="새 노드 (2단계에서 연결)"><Plus size={15} />새 노드</button>
      <Link to="/notifications" className={s.bell} aria-label="알림">
        <Bell size={19} />{unread > 0 && <span className={s.cnt}>{unread}</span>}
      </Link>
    </header>
  )
}
