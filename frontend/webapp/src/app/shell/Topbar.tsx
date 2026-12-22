// 상단바: ProjectSwitcher · SearchButton(CommandPalette) · NewNodeButton · NotificationBell
import { Check, ChevronDown, Folder, FolderCog, Plus, Search } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useProjects } from '@/domain/api'
import { openMenu } from '@/shared/contextMenu'
import { openDialog } from '@/stores/dialogs'
import { openPalette } from '@/stores/palette'
import { useUiStore } from '@/stores/ui'
import { NotificationBell } from './NotificationBell'
import s from './Topbar.module.css'

export function Topbar() {
  const { currentProjectId, setProject } = useUiStore()
  const projects = useProjects().data ?? []
  const current = projects.find((p) => p.id === currentProjectId)
  const navigate = useNavigate()
  return (
    <header className={s.bar}>
      <button type="button" className={s.proj} aria-label="프로젝트 전환" aria-haspopup="menu"
        onClick={(e) => openMenu(e, [
          ...projects.map((p) => ({ icon: p.id === currentProjectId ? Check : Folder, label: `${p.key} · ${p.name}`, run: () => setProject(p.id) })),
          'separator', { icon: FolderCog, label: '프로젝트 관리', run: () => navigate('/projects') },
        ], '프로젝트 전환')}>
        <Folder size={15} /><span>{current ? `${current.key} · ${current.name}` : '프로젝트'}</span><ChevronDown size={14} />
      </button>
      <button type="button" className={s.search} onClick={() => openPalette()} aria-label="검색·명령 열기" data-hint="검색·명령|Ctrl+K 또는 / · # @ $ ! > 로 바로 열기">
        <Search size={15} /><span>검색하거나 명령 실행…</span><span className={s.pfx}>#</span><span className={s.pfx}>@</span><span className={s.pfx}>$</span><kbd>Ctrl</kbd><kbd>K</kbd>
      </button>
      <span className={s.grow} />
      <button type="button" className={s.primary} onClick={() => openDialog('nodeCreate', { parentId: null })}><Plus size={15} />새 노드</button>
      <NotificationBell />
    </header>
  )
}
