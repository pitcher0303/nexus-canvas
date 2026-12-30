import { Bell, CalendarDays, ChartGantt, ChevronLeft, ChevronRight, Folder, House, LogOut, MessageSquare, SquareKanban, type LucideIcon } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { LogoMark } from '@/design/LogoMark'
import { avatarText, tagText } from '@/design/userTags'
import { ProfileDialog } from './ProfileDialog'
import { send, useChannels, useMe } from '@/domain/api'
import { useUiStore } from '@/stores/ui'
import { useViewStore } from '@/stores/viewState'
import s from './Sidebar.module.css'

const NAV: { to: string; label: string; icon: LucideIcon }[] = [
  // 메뉴 이름: 허브(홈) · 포커스(Todo) · 캔버스(칸반, 예전 노드 보드) · 타임라인(일정) · 스페이스(프로젝트). 주소도 메뉴 이름을 따른다
  { to: '/', label: '허브', icon: House },
  { to: '/chat', label: '채팅', icon: MessageSquare },
  { to: '/focus', label: '포커스', icon: CalendarDays },
  { to: '/canvas', label: '캔버스', icon: SquareKanban },
  { to: '/timeline', label: '타임라인', icon: ChartGantt },
  { to: '/notifications', label: '알림', icon: Bell },
  { to: '/spaces', label: '스페이스', icon: Folder },
]

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const toggle = useUiStore((st) => st.toggleNav)
  const qc = useQueryClient()
  const navigate = useNavigate()
  // 세션을 끝내고 캐시를 비운다 (다음 사람이 이전 사람의 데이터를 보지 않게). 서버에 닿지 못해도 로그인 화면으로 간다
  const logout = async () => {
    try { await send('POST', '/auth/logout') } catch { /* 세션이 이미 끝났을 수 있다 */ }
    qc.clear(); navigate('/login')
  }
  const me = useMe().data
  const unread = (useChannels().data ?? []).filter((c) => !c.hidden).reduce((n, c) => n + c.unread, 0)   // 채널 + 스레드 (숨긴 대화 제외)
  // 사이드바 접기 단축키 Ctrl+\
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === '\\') { e.preventDefault(); toggle() } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [toggle])
  // 메뉴마다 마지막으로 보던 주소(탭·대화방·스레드 등)를 기억해 다시 누르면 그 주소로
  const [profile, setProfile] = useState(false)
  const loc = useLocation()
  const last = useViewStore((st) => st.last)
  useEffect(() => {
    const sec = NAV.find((n) => n.to !== '/' && (loc.pathname === n.to || loc.pathname.startsWith(`${n.to}/`)))
    const q = new URLSearchParams(loc.search)
    q.delete('m')   // 원글 강조는 한 번만
    if (sec) useViewStore.getState().setLast(sec.to, loc.pathname + (q.size ? `?${q}` : ''))
  }, [loc.pathname, loc.search])
  return (
    <aside className={s.side}>
      <div className={s.logoRow}>
        <Link to="/" className={s.logo}><span className={s.mark}><LogoMark size={20} /></span><span className={s.txt}>Nexus <em>Canvas</em></span></Link>
        <button className={s.tog} onClick={toggle} aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'} title={collapsed ? '사이드바 펼치기 (Ctrl+\\)' : '사이드바 접기 (Ctrl+\\)'}>
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
      </div>
      {!collapsed && <div className={s.label}>워크스페이스</div>}
      <nav className={s.nav}>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={last[to] ?? to} end={to === '/'} title={label} className={({ isActive }) => `${s.item} ${isActive ? s.active : ''}`}>
            <Icon size={18} /><span className={s.txt}>{label}</span>
            {to === '/chat' && unread > 0 && <span className={s.cnt}>{unread}</span>}
          </NavLink>
        ))}
      </nav>
      <div className={s.foot}>
        {/* 누르면 내 프로필(태그 편집) */}
        <button type="button" className={s.me} onClick={() => setProfile(true)} aria-label="내 프로필 · 태그 편집" title="내 프로필 · 태그 편집">
          <span className={s.avatar} style={{ background: me?.color }}>{avatarText(me?.name ?? '')}</span>
          <div className={s.txt}><b>{me?.name}</b><small>{tagText(me) || `온라인 · ${me?.loginId ?? ''}`}</small></div>
        </button>
        <button type="button" className={`${s.logout} ${s.txt}`} title="로그아웃" aria-label="로그아웃" onClick={() => void logout()}><LogOut size={17} /></button>
      </div>
      {profile && <ProfileDialog onClose={() => setProfile(false)} />}
    </aside>
  )
}
