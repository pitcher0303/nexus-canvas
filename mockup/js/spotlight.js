// 스포트라이트 검색 (React 전환 시 <CommandPalette>): 화면 가운데에 뜨는 검색·명령 창
// 열기: Ctrl+K · / · 입력 중이 아닐 때 # @ $ ! > 를 바로 누르면 그 범위로 열림 · 상단 검색 버튼
// 범위 기호: # 노드 · @ 사람·대화방 · $ 메시지 · ! Todo · > 명령 · (기호 없음) 전체
// 결과마다 Enter = 기본 동작, → 또는 우클릭 = 그 결과의 동작 메뉴(작은 창으로 열기 등)
NX.spot = { open: false, q: '', idx: 0, items: [] };
NX.spot.scopes = [['#', 'ticket', '노드'], ['@', 'user', '사람·대화방'], ['$', 'chat', '메시지'], ['!', 'todo', 'Todo'], ['>', 'cmd', '명령']];
NX.spot.parse = (raw) => { const p = NX.spot.scopes.find(([k]) => raw.startsWith(k)); return { pfx: p ? p[0] : '', q: (p ? raw.slice(1) : raw).trim().toLowerCase() }; };
NX.spot.show = (raw = '') => {
  Object.assign(NX.spot, { open: true, q: raw, idx: 0 });
  NX.$('#spot-root').innerHTML = `<div class="spot-bg" data-act="spot-close"></div><div class="spot"><div class="spot-in">${NX.icon('search', 18)}
      <input id="spot-q" value="${NX.esc(raw)}" placeholder="노드, 사람, 메시지, Todo, 명령 검색" autocomplete="off"><kbd>Esc</kbd></div>
    <div class="spot-scopes">${NX.spot.scopes.map(([k, ic, l]) => `<button class="spot-sc" data-act="spot-scope" data-k="${k}">${NX.icon(ic, 12)}<b>${NX.esc(k)}</b>${l}</button>`).join('')}</div>
    <div class="spot-list" id="spot-list"></div>
    <div class="spot-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 이동</span><span><kbd>Enter</kbd> 열기</span><span><kbd>→</kbd> 또는 우클릭 동작 메뉴</span><span><kbd>Esc</kbd> 닫기</span></div></div>`;
  const i = NX.$('#spot-q'); i.focus(); i.setSelectionRange(raw.length, raw.length);
  NX.spot.update();
};
NX.spot.close = () => { NX.spot.open = false; NX.$('#spot-root').innerHTML = ''; NX.ctx.close(); };
NX.spot.update = () => {
  const { pfx, q } = NX.spot.parse(NX.spot.q), groups = NX.spot.search(pfx, q);
  NX.spot.items = groups.flatMap((g) => g.items);
  NX.spot.idx = Math.min(NX.spot.idx, Math.max(0, NX.spot.items.length - 1));
  let n = -1;
  NX.$('#spot-list').innerHTML = groups.map((g) => `<div class="spot-g">${NX.icon(g.icon, 12)}${g.label}<span>${g.items.length}${g.more ? '+' : ''}</span></div>
    ${g.items.map((it) => { n += 1; return `<div class="spot-i ${n === NX.spot.idx ? 'on' : ''}" data-act="spot-pick" data-i="${n}">${it.html}
      <span class="spot-hint">${it.hint || ''}</span>${it.actions && it.actions.length ? `<button class="icon-btn sm" data-act="spot-more" data-i="${n}" title="동작 더 보기">${NX.icon('more', 14)}</button>` : ''}</div>`; }).join('')}`).join('')
    || NX.ui.empty('search', q ? `'${NX.esc(q)}' 결과가 없습니다` : '검색어를 입력하세요');
  NX.$$('.spot-sc').forEach((b) => b.classList.toggle('on', b.dataset.k === pfx));
};
NX.dmWith = (u) => {
  let c = NX.data.channels.find((x) => x.type === 'dm' && x.members.includes(u) && x.members.includes(NX.data.me));
  if (!c) { c = { id: `dm-${u}`, project: null, type: 'dm', members: [NX.data.me, u] }; NX.data.channels.push(c); }
  c.hidden = false; return c;
};
const roomActs = (id) => [
  { icon: 'chat', label: '작은 창으로 열기 (최소화 가능)', run: () => NX.openRoomMini(id) },
  { icon: 'expand', label: '채팅에서 열기', run: () => { location.hash = `#/chat/${id}`; } }];
const nodeActs = (t) => [
  { icon: 'expand', label: '노드 상세', run: () => NX.peek.open(t.id) },
  { icon: 'thread', label: '스레드 작은 창으로 열기', run: () => NX.openThread(t.id) },
  { icon: 'todo', label: 'Todo로 추가…', run: () => NX.ui.todoQuickAdd({ title: t.title, nodes: [t.id] }) },
  { icon: 'kanban', label: '칸반에서 가족 강조해 보기', run: () => { NX.state.project = t.project; NX.state.kanban.focus = NX.rootOf(t).id; location.hash = '#/kanban'; NX.render(); } },
  { icon: 'file', label: '노드 화면 열기', run: () => { location.hash = `#/ticket/${t.id}`; } }];
const mark = (s, q) => (q ? NX.esc(s).replace(new RegExp(NX.esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (m) => `<mark>${m}</mark>`) : NX.esc(s));
NX.spot.search = (pfx, q) => {
  const has = (s) => !q || String(s).toLowerCase().includes(q), all = !pfx, lim = all ? 5 : 12, g = [];
  const add = (key, icon, label, list) => { if ((all || pfx === key) && list.length) g.push({ icon, label, items: list.slice(0, lim), more: list.length > lim }); };
  const myP = NX.data.projects.filter((p) => p.members.includes(NX.data.me)).map((p) => p.id);
  add('#', 'ticket', '노드', NX.data.tickets.filter((t) => myP.includes(t.project) && has(`${t.id} ${t.title}`)).map((t) => ({
    html: `<i class="dot" style="background:${NX.ui.stColor(t)}"></i><b class="tid">${mark(t.id, q)}</b><span class="ellipsis grow">${mark(t.title, q)}</span><span class="tag">${NX.project(t.project).key}</span>${NX.ui.avatar(t.assignee, 18)}`,
    hint: '상세', run: () => NX.peek.open(t.id), actions: nodeActs(t) })));
  const rooms = NX.myChannels().filter((c) => has(NX.chName(c))).map((c) => ({ c }));
  const people = NX.data.users.filter((u) => u.id !== NX.data.me && has(u.name) && !rooms.some((r) => r.c.type === 'dm' && r.c.members.includes(u.id)));
  add('@', 'user', '사람·대화방', [...rooms.map(({ c }) => ({
    html: `${NX.isPersonal(c) ? NX.ui.avatar(c.type === 'self' ? NX.data.me : NX.dmPeer(c).id, 20) : `<span class="hash">${NX.icon(c.type === 'group' ? 'users' : 'hash', 14)}</span>`}<span class="ellipsis grow">${mark(NX.chName(c), q)}</span>
      <span class="muted small">${c.project ? NX.esc(NX.project(c.project).name) : c.type === 'group' ? `그룹 ${c.members.length}명` : c.type === 'self' ? '메모' : '1:1'}</span>${c.unread ? `<span class="cnt">${c.unread}</span>` : ''}`,
    hint: '작은 창', run: () => NX.openRoomMini(c.id), actions: roomActs(c.id) })),
  ...people.map((u) => ({ html: `${NX.ui.avatar(u.id, 20)}<span class="ellipsis grow">${mark(u.name, q)}</span><span class="muted small">${u.role} · 새 1:1</span>`,
    hint: '작은 창', run: () => NX.openRoomMini(NX.dmWith(u.id).id),   // 1:1 방은 실제로 열 때 만든다
    actions: [{ icon: 'chat', label: '작은 창으로 대화 시작', run: () => NX.openRoomMini(NX.dmWith(u.id).id) }, { icon: 'expand', label: '채팅에서 열기', run: () => { location.hash = `#/chat/${NX.dmWith(u.id).id}`; } }] }))]);
  if (q) {
    const ok = (m) => m.user !== 'system' && has(m.text) && (NX.myChannels().some((c) => c.id === m.channel) || (m.channel.startsWith('th-') && NX.ticket(m.channel.slice(3))));
    add('$', 'chat', '메시지', NX.data.messages.filter(ok).reverse().map((m) => {
      const th = m.channel.startsWith('th-') && m.channel.slice(3), c = NX.data.channels.find((x) => x.id === m.channel);
      return { html: `${NX.ui.avatar(m.user, 20)}<span class="spot-msg grow"><span class="muted small">${th ? `${th} 스레드` : NX.esc(NX.chName(c))} · ${NX.esc(NX.user(m.user).name)} · ${m.time}</span><span class="ellipsis">${mark(NX.mdPlain(m.text, 90), q)}</span></span>`,
        hint: '작은 창', run: () => (th ? NX.openThread(th) : NX.openRoomMini(m.channel)),
        actions: [{ icon: 'chat', label: '작은 창에서 보기', run: () => (th ? NX.openThread(th) : NX.openRoomMini(m.channel)) },
          { icon: 'arrowR', label: '채팅에서 원글 보기', run: () => (th ? (location.hash = `#/chat/th-${th}`) : NX.jumpMsg(m.id)) }] };
    }));
  }
  add('!', 'todo', 'Todo', NX.data.todos.filter((t) => has(t.title)).map((t) => ({
    html: `<span class="spot-cb ${t.done ? 'on' : ''}">${NX.icon('check', 11)}</span><span class="ellipsis grow">${mark(t.title, q)}</span><span class="muted small">${NX.isRange(t) ? `${NX.fmt(t.date)}~${NX.fmt(t.end)}` : NX.fmt(t.date)}</span>`,
    hint: '상세', run: () => NX.peek.open(t.id, 'todo'),
    actions: [{ icon: 'check', label: t.done ? '미완료로' : '완료', run: () => { t.done = !t.done; NX.render(); } }, { icon: 'calendar', label: '오늘로 옮기기', run: () => { NX.todo.moveTo(t, NX.d(0)); NX.render(); } }] })));
  add('>', 'cmd', '명령', NX.spot.cmds().filter((c) => has(c.label)).map((c) => ({ html: `<span class="cmd-ic">${NX.icon(c.icon, 13)}</span><span class="grow">${mark(c.label, q)}</span>${c.kbd ? `<kbd>${c.kbd}</kbd>` : ''}`, hint: '실행', run: c.run })));
  return g;
};
NX.spot.cmds = () => [
  { icon: 'plus', label: '새 노드 만들기', run: () => NX.ui.openCreateTicket('', () => {}) },
  { icon: 'todo', label: '새 Todo 추가', run: () => NX.ui.todoQuickAdd() },
  { icon: 'chat', label: '새 대화 시작', run: () => { location.hash = '#/chat'; setTimeout(() => { const b = NX.$('[data-act=new-chat]'); if (b && b.click) b.click(); }, 50); } },
  { icon: 'user', label: '나와의 대화 작은 창으로 열기', run: () => NX.openRoomMini('self') },
  { icon: 'thread', label: '전체 스레드 보기', run: () => { location.hash = '#/chat/threads'; } },
  { icon: 'calendar', label: '밀린 할 일 오늘로 옮기기', run: () => NX.todo.moveOverdueToday() },
  ...NX.nav.map((n) => ({ icon: n.icon, label: `${n.label}(으)로 이동`, run: () => { location.hash = `#/${n.r}`; } })),
  { icon: 'chevL', label: '사이드바 접기/펼치기', kbd: 'Ctrl+\\', run: () => NX.toggleNav() },
  ...NX.data.projects.filter((p) => p.members.includes(NX.data.me)).map((p) => ({ icon: 'folder', label: `프로젝트 전환: ${p.key} ${p.name}`, run: () => NX.switchProject(p.id) })),
];
NX.spot.run = (i) => { const it = NX.spot.items[i]; if (!it) return; NX.spot.close(); it.run(); };
NX.spot.actions = (i, e) => {
  const it = NX.spot.items[i];
  if (!it || !it.actions) return;
  const row = NX.$$('.spot-i')[i], r = row && row.getBoundingClientRect();
  NX.ctx.open(e || { preventDefault() {}, clientX: r ? r.right - 240 : 200, clientY: r ? r.bottom : 200 },
    it.actions.map((a) => ({ ...a, run: () => { NX.spot.close(); a.run(); } })), '동작');
};
NX.spot.move = (d) => {
  const n = NX.spot.items.length; if (!n) return;
  NX.spot.idx = (NX.spot.idx + d + n) % n;
  NX.$$('.spot-i').forEach((el, i) => el.classList.toggle('on', i === NX.spot.idx));
  const on = NX.$('.spot-i.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
};
NX.on('input', '#spot-q', (e, el) => { NX.spot.q = el.value; NX.spot.idx = 0; NX.spot.update(); });
NX.on('keydown', '#spot-q', (e, el) => {
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); NX.spot.move(e.key === 'ArrowDown' ? 1 : -1); }
  else if (e.key === 'Enter') { e.preventDefault(); NX.spot.run(NX.spot.idx); }
  else if (e.key === 'ArrowRight' && el.selectionStart === el.value.length) { e.preventDefault(); NX.spot.actions(NX.spot.idx); }
  else if (e.key === 'Escape') { e.preventDefault(); NX.spot.close(); }
});
NX.on('click', '[data-act=spot-pick]', (e, el) => { if (e.target.closest('[data-act=spot-more]')) return; NX.spot.run(+el.dataset.i); });
NX.on('click', '[data-act=spot-more]', (e, el) => NX.spot.actions(+el.dataset.i, e));
NX.on('contextmenu', '[data-act=spot-pick]', (e, el) => { e.preventDefault(); NX.spot.idx = +el.dataset.i; NX.spot.actions(+el.dataset.i, e); });
NX.on('mouseover', '[data-act=spot-pick]', (e, el) => { if (NX.spot.idx !== +el.dataset.i) { NX.spot.idx = +el.dataset.i; NX.$$('.spot-i').forEach((x, i) => x.classList.toggle('on', i === NX.spot.idx)); } });
NX.on('click', '[data-act=spot-scope]', (e, el) => {
  const i = NX.$('#spot-q'), { pfx, q } = NX.spot.parse(i.value);
  i.value = pfx === el.dataset.k ? q : el.dataset.k + q; NX.spot.q = i.value; i.focus(); NX.spot.update();
});
NX.on('click', '[data-act=spot-open]', () => NX.spot.show());
NX.on('click', '[data-act=spot-close]', () => NX.spot.close());
// 단축키: Ctrl/⌘+K 어디서나, 입력 중이 아니면 / 와 범위 기호(# @ $ ! >)만 눌러도 열린다
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (NX.spot.open) NX.spot.close(); else NX.spot.show(); return; }
  const t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''));
  if (typing || NX.spot.open || e.ctrlKey || e.metaKey || e.altKey || NX.state.route === 'login') return;
  if (e.key === '/') { e.preventDefault(); NX.spot.show(); }
  else if ('#@$!>'.includes(e.key) && e.key.length === 1) { e.preventDefault(); NX.spot.show(e.key); }
});
