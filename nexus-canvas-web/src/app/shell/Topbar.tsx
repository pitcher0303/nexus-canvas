// 상단바: ProjectSwitcher · SearchButton(CommandPalette) · NewNodeButton · NotificationBell
import { Check, ChevronDown, FolderCog, Plus, Search, Star } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { cx } from '@/design/cx'
import { useSpaces } from '@/domain/api'
import { SpaceKey } from '@/features/spaces/SpaceKey'
import { openDialog } from '@/stores/dialogs'
import { openPalette } from '@/stores/palette'
import { useUiStore } from '@/stores/ui'
import { NotificationBell } from './NotificationBell'
import s from './Topbar.module.css'

export function Topbar() {
  const { currentSpaceId, setSpace } = useUiStore()
  const spaces = useSpaces().data ?? []
  const current = spaces.find((p) => p.id === currentSpaceId)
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
          {current ? <SpaceKey space={current} /> : <span>스페이스</span>}<ChevronDown size={14} />
        </button>
        {current?.archived && <span className={s.archived} role="note" title="보관된 스페이스는 읽기만 돼요">보관됨 · 읽기 전용</span>}
        {open && (
          <div className={s.projPop} role="menu" aria-label="스페이스 전환">
            {/* 보관한 스페이스는 전환 메뉴에서 뺀다 (스페이스 관리 화면 아래에 접혀 있다) */}
            {spaces.filter((p) => !p.archived || p.id === currentSpaceId).map((p) => (
              <button key={p.id} type="button" role="menuitem" className={cx(s.projItem, p.id === currentSpaceId && s.projOn)} onClick={() => { setSpace(p.id); setOpen(false) }}>
                <SpaceKey space={p} />
                {p.pinned && <Star size={12} className={s.projStar} aria-hidden="true" />}
                {p.id === currentSpaceId && <Check size={14} className={s.projCheck} aria-hidden="true" />}
              </button>
            ))}
            <div className={s.projSep} role="separator" />
            <button type="button" role="menuitem" className={s.projItem} onClick={() => { setOpen(false); navigate('/spaces') }}><FolderCog size={15} />스페이스 관리</button>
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
