import { Bell, CalendarDays, ChartGantt, ChevronLeft, ChevronRight, Folder, House, Layers, LogOut, MessageSquare, SquareKanban, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink } from 'react-router'
import { useChannels, useMe } from '@/domain/api'
import { useUiStore } from '@/stores/ui'
import s from './Sidebar.module.css'

const NAV: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: '홈', icon: House },
  { to: '/chat', label: '채팅', icon: MessageSquare },
  { to: '/kanban', label: '칸반', icon: SquareKanban },
  { to: '/calendar', label: 'Todo · 캘린더', icon: CalendarDays },
  { to: '/schedule', label: '일정관리', icon: ChartGantt },
  { to: '/projects', label: '프로젝트', icon: Folder },
  { to: '/notifications', label: '알림', icon: Bell },
]

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const toggle = useUiStore((st) => st.toggleNav)
  const me = useMe().data
  const unread = (useChannels().data ?? []).reduce((n, c) => n + c.unread, 0)   // 채널 + 스레드
  // 사이드바 접기 단축키 Ctrl+\
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === '\\') { e.preventDefault(); toggle() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [toggle])
  return (
    <aside className={s.side}>
      <div className={s.logoRow}>
        <Link to="/" className={s.logo}><span className={s.mark}><Layers size={17} /></span><span className={s.txt}>Nexus <em>Canvas</em></span></Link>
        <button className={s.tog} onClick={toggle} aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'} title={collapsed ? '사이드바 펼치기 (Ctrl+\\)' : '사이드바 접기 (Ctrl+\\)'}>
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
      </div>
      {!collapsed && <div className={s.label}>워크스페이스</div>}
      <nav className={s.nav}>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} title={label} className={({ isActive }) => `${s.item} ${isActive ? s.active : ''}`}>
            <Icon size={18} /><span className={s.txt}>{label}</span>
            {to === '/chat' && unread > 0 && <span className={s.cnt}>{unread}</span>}
          </NavLink>
        ))}
      </nav>
      <div className={s.foot}>
        <span className={s.avatar} style={{ background: me?.color }}>{me?.name[0]}</span>
        <div className={s.txt}><b>{me?.name}</b><small>온라인 · {me?.loginId}</small></div>
        <Link to="/login" className={`${s.logout} ${s.txt}`} title="로그아웃"><LogOut size={17} /></Link>
      </div>
    </aside>
  )
}
