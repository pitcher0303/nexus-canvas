// 상단바. 검색 창(CommandPalette)·새 노드 창은 2~3단계에서 연결한다
import { Bell, Check, ChevronDown, Folder, Plus, Search } from 'lucide-react'
import { Link } from 'react-router'
import { useNotifications, useProjects } from '@/domain/api'
import { openMenu } from '@/shared/contextMenu'
import { openDialog } from '@/stores/dialogs'
import { useUiStore } from '@/stores/ui'
import s from './Topbar.module.css'

export function Topbar() {
  const { currentProjectId, setProject } = useUiStore()
  const projects = useProjects().data ?? []
  const current = projects.find((p) => p.id === currentProjectId)
  const unread = (useNotifications().data ?? []).filter((n) => !n.read).length
  return (
    <header className={s.bar}>
      <button type="button" className={s.proj} aria-label="프로젝트 전환" aria-haspopup="menu"
        onClick={(e) => openMenu(e, projects.map((p) => ({ icon: p.id === currentProjectId ? Check : Folder, label: `${p.key} · ${p.name}`, run: () => setProject(p.id) })), '프로젝트 전환')}>
        <Folder size={15} /><span>{current ? `${current.key} · ${current.name}` : '프로젝트'}</span><ChevronDown size={14} />
      </button>
      <button className={s.search} disabled title="검색·명령 (3단계에서 연결)">
        <Search size={15} /><span>검색하거나 명령 실행…</span><span className={s.pfx}>#</span><span className={s.pfx}>@</span><span className={s.pfx}>$</span><kbd>Ctrl</kbd><kbd>K</kbd>
      </button>
      <span className={s.grow} />
      <button type="button" className={s.primary} onClick={() => openDialog('nodeCreate', { parentId: null })}><Plus size={15} />새 노드</button>
      <Link to="/notifications" className={s.bell} aria-label="알림">
        <Bell size={19} />{unread > 0 && <span className={s.cnt}>{unread}</span>}
      </Link>
    </header>
  )
}
