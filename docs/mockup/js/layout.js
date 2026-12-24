// 앱 셸: 사이드바 + 상단바 (프로젝트 전환, 통합 검색, 알림 벨)
NX.nav = [
  { r: 'dashboard', icon: 'home', label: '홈' },
  { r: 'chat', icon: 'chat', label: '채팅' },
  { r: 'kanban', icon: 'kanban', label: '칸반' },
  { r: 'calendar', icon: 'calendar', label: 'Todo · 캘린더' },
  { r: 'schedule', icon: 'gantt', label: '일정관리' },
  { r: 'projects', icon: 'folder', label: '프로젝트' },
  { r: 'notifications', icon: 'bell', label: '알림' },
];
NX.logo = (big) => `<div class="logo ${big ? 'big' : ''}"><span class="logo-mark">${NX.icon('layers', big ? 20 : 17)}</span><span>Nexus <em>Canvas</em></span></div>`;
NX.shell = (route, content) => {
  const unread = NX.data.channels.reduce((n, c) => n + (c.unread || 0), 0), p = NX.project(), me = NX.me();
  const active = route === 'ticket' ? 'kanban' : route;
  const navC = NX.state.navCollapsed;
  return `<div class="shell ${navC ? 'nav-collapsed' : ''}"><aside class="sidebar">
    <div class="logo-row">${NX.logo()}<button class="nav-tog" data-act="nav-toggle" title="${navC ? '사이드바 펼치기' : '사이드바 접기'} (Ctrl+\\)">${NX.icon(navC ? 'chevR' : 'chevL', 15)}</button></div>
    <div class="nav-label">워크스페이스</div>
    <nav>${NX.nav.map((n) => `<a href="#/${n.r}" class="${active === n.r ? 'active' : ''}" title="${n.label}"><span class="ic">${NX.icon(n.icon, 18)}</span><span class="nav-txt">${n.label}</span>${n.r === 'chat' && unread ? `<span class="cnt">${unread}</span>` : ''}</a>`).join('')}</nav>
    <div class="side-foot">${NX.ui.avatar(me.id, 32)}<div class="grow"><b>${me.name}</b><small><i class="online"></i>온라인 · ${me.role}</small></div><a href="#/login" class="logout" title="로그아웃">${NX.icon('logout', 17)}</a></div>
  </aside><div class="main"><header class="topbar">
    <button class="proj-btn" data-act="proj-menu"><span class="pcard-key">${p.key}</span><span class="ellipsis">${NX.esc(p.name)}</span>${NX.icon('chevD', 14)}</button>
    <button class="search-btn" data-act="spot-open" title="검색·명령|# 노드 · @ 사람·대화방 · $ 메시지 · ! Todo · > 명령">${NX.icon('search', 15)}<span class="grow">검색하거나 명령 실행…</span>
      <span class="sp-pfx">#</span><span class="sp-pfx">@</span><span class="sp-pfx">$</span><kbd>Ctrl</kbd><kbd>K</kbd></button>
    <span class="grow"></span>
    <button class="btn primary sm" data-act="quick-ticket">${NX.icon('plus', 15)}새 노드</button>
    <button class="bell" id="bell" data-act="toggle-bell" title="알림">${NX.icon('bell', 19)}<span id="bell-count" class="cnt"></span></button>
    <div id="bell-pop" class="bell-pop hidden"></div>
  </header><section class="content r-${route}">${content}</section></div></div>`;
};
// 사이드바 접기: 아이콘만 남긴다. 상태는 브라우저에 기억
try { NX.state.navCollapsed = localStorage.getItem('nx-nav') === '1'; } catch (e) { NX.state.navCollapsed = false; }
NX.toggleNav = () => {
  NX.state.navCollapsed = !NX.state.navCollapsed;
  try { localStorage.setItem('nx-nav', NX.state.navCollapsed ? '1' : '0'); } catch (e) { /* 목업 */ }
  NX.render();
};
NX.on('click', '[data-act=nav-toggle]', () => NX.toggleNav());
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === '\\') { e.preventDefault(); NX.toggleNav(); } });
NX.on('change', '[data-act=switch-project]', (e, el) => {
  NX.state.project = el.value;
  if (location.hash.startsWith('#/ticket')) location.hash = '#/kanban'; else NX.render();
});
NX.switchProject = (id) => {
  NX.state.project = id;
  if (location.hash.startsWith('#/ticket')) location.hash = '#/kanban'; else NX.render();
};
NX.on('click', '[data-act=proj-menu]', (e, el) => {
  const r = el.getBoundingClientRect();
  NX.ctx.open({ preventDefault() {}, clientX: r.left, clientY: r.bottom + 6 }, [
    ...NX.data.projects.map((x) => ({ icon: x.id === NX.state.project ? 'check' : 'folder', label: `${x.key} · ${NX.esc(x.name)}`, run: () => NX.switchProject(x.id) })),
    '-', { icon: 'folder', label: '프로젝트 관리', run: () => { location.hash = '#/projects'; } },
  ], '프로젝트 전환');
});
NX.on('click', '[data-act=quick-ticket]', () => NX.ui.openCreateTicket('', (t) => { location.hash = `#/ticket/${t.id}`; }));
NX.on('keydown', '[data-act=global-search]', (e, el) => {
  if (e.key !== 'Enter' || e.isComposing || !el.value.trim()) return;
  const q = el.value.trim().toLowerCase();
  const t = NX.data.tickets.find((x) => x.id.toLowerCase() === q) || NX.data.tickets.find((x) => x.title.toLowerCase().includes(q));
  if (t) location.hash = `#/ticket/${t.id}`;
  else { NX.state.chat.search = el.value.trim(); location.hash = '#/chat'; NX.render(); }
});
NX.on('click', '[data-act=toggle-bell]', () => {
  const pop = NX.$('#bell-pop');
  pop.innerHTML = `<div class="pop-head"><b>알림</b><span class="muted small">${NX.data.notifications.filter((n) => !n.read).length}개 안 읽음</span></div>` +
    NX.data.notifications.slice(0, 5).map((n) => `<a class="noti ${n.read ? '' : 'unread'}" href="${n.link}" data-act="noti-open" data-id="${n.id}">${NX.ui.notiIcon(n.type)}<span class="grow small">${NX.esc(n.text)}</span><span class="muted small">${n.time}</span></a>`).join('') +
    `<a class="bell-pop-foot" href="#/notifications">모든 알림 보기 ${NX.icon('arrowR', 14)}</a>`;
  pop.classList.toggle('hidden');
  if (!pop.classList.contains('hidden')) NX.motion.pop(pop);
});
