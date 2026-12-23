// 상단바: ProjectSwitcher · SearchButton(CommandPalette) · NewNodeButton · NotificationBell
import { Check, ChevronDown, FolderCog, Plus, Search, Star } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { cx } from '@/design/cx'
import { useProjects } from '@/domain/api'
import { ProjectKey } from '@/features/projects/ProjectKey'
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
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  // 바깥 누르기·Esc로 닫기
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc) }
  }, [open])
  return (
    <header className={s.bar}>
      <div ref={wrap} className={s.projWrap}>
        <button type="button" className={s.proj} aria-label="스페이스 전환" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {current ? <ProjectKey project={current} /> : <span>스페이스</span>}<ChevronDown size={14} />
        </button>
        {open && (
          <div className={s.projPop} role="menu" aria-label="스페이스 전환">
            {projects.map((p) => (
              <button key={p.id} type="button" role="menuitem" className={cx(s.projItem, p.id === currentProjectId && s.projOn)} onClick={() => { setProject(p.id); setOpen(false) }}>
                <ProjectKey project={p} />
                {p.pinned && <Star size={12} className={s.projStar} aria-hidden="true" />}
                {p.id === currentProjectId && <Check size={14} className={s.projCheck} aria-hidden="true" />}
              </button>
            ))}
            <div className={s.projSep} role="separator" />
            <button type="button" role="menuitem" className={s.projItem} onClick={() => { setOpen(false); navigate('/projects') }}><FolderCog size={15} />스페이스 관리</button>
          </div>
        )}
      </div>
      <button type="button" className={s.search} onClick={() => openPalette()} aria-label="검색·명령 열기" data-hint="검색·명령|Ctrl+K 또는 / · # @ $ ! > 로 바로 열기">
        <Search size={15} /><span>검색하거나 명령 실행…</span><span className={s.pfx}>#</span><span className={s.pfx}>@</span><span className={s.pfx}>$</span><kbd>Ctrl</kbd><kbd>K</kbd>
      </button>
      <span className={s.grow} />
      <button type="button" className={s.primary} onClick={() => openDialog('nodeCreate', { parentId: null })}><Plus size={15} />새 노드</button>
      <NotificationBell />
    </header>
  )
}
