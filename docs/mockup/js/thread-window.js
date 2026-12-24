// 작은 창 (React 전환 시 <MiniWindowDock> + <MiniWindow>): 대화방·노드 스레드를 어디서든 화면 이동 없이 오른쪽 아래에 띄운다.
// 여러 개를 열 수 있고 한 번에 하나만 펼쳐진다. 나머지는 아래쪽 막대(독)로 최소화. 채팅 화면에서는 숨기고 채팅 본 화면을 쓴다
NX.mini = { wins: [], active: null, focus: false };
NX.mini.key = (kind, id) => `${kind}:${id}`;
NX.mini.open = (kind, id) => {
  const key = NX.mini.key(kind, id), anim = NX.mini.active !== key;
  if (!NX.mini.wins.some((w) => w.key === key)) { NX.mini.wins.push({ key, kind, id }); if (NX.mini.wins.length > 5) NX.mini.wins.shift(); }
  Object.assign(NX.mini, { active: key, focus: true });
  NX.mini.render(anim);
};
NX.mini.close = (key) => { NX.mini.wins = NX.mini.wins.filter((w) => w.key !== key); if (NX.mini.active === key) NX.mini.active = null; NX.mini.render(); };
NX.mini.minimize = () => { NX.mini.active = null; NX.mini.render(); };
NX.mini.win = () => NX.mini.wins.find((w) => w.key === NX.mini.active);
// 스레드 열기는 항상 이것 하나: 채팅 화면이면 옆 패널, 아니면 작은 창
NX.openThread = (tid) => {
  if (NX.state.route === 'chat') { Object.assign(NX.state.chat, { thread: tid, thFocus: true }); NX.render(); return; }
  NX.mini.open('thread', tid);
};
// 대화방 열기(작은 창): 검색, 알림, 사람 이름 등에서
NX.openRoomMini = (chId) => {
  if (NX.state.route === 'chat') { location.hash = `#/chat/${chId}`; return; }
  NX.mini.open('room', chId);
};
// 예전 이름(스레드 창) 유지
NX.thWin = { open: (tid) => NX.mini.open('thread', tid), render: () => NX.mini.render(), close: () => { const w = NX.mini.win(); if (w) NX.mini.close(w.key); } };
Object.defineProperty(NX.thWin, 'id', { get: () => { const w = NX.mini.win(); return w && w.kind === 'thread' ? w.id : null; } });
NX.mini.barHtml = (w) => {
  if (w.kind === 'thread') { const t = NX.ticket(w.id), th = NX.threadFor(w.id);
    return `${NX.icon('thread', 13, 'mb-ic th')}<b class="tid">${t.id}</b><span class="ellipsis">${NX.esc(t.title)}</span>${th.unread ? `<span class="cnt">${th.unread}</span>` : ''}`; }
  const c = NX.data.channels.find((x) => x.id === w.id);
  const ic = NX.isPersonal(c) ? NX.ui.avatar(c.type === 'self' ? NX.data.me : NX.dmPeer(c).id, 18) : NX.icon(c.type === 'group' ? 'users' : 'hash', 13, 'mb-ic');
  return `${ic}<span class="ellipsis">${NX.esc(NX.chName(c))}</span>${c.unread ? `<span class="cnt">${c.unread}</span>` : ''}`;
};
// 대화방 작은 창: 최근 메시지 + 간단 입력창 (Enter 전송, #노드 · @멘션 그대로 동작)
NX.mini.room = (c) => {
  c.unread = 0;
  const msgs = NX.data.messages.filter((m) => m.channel === c.id).slice(-40);
  const where = c.project ? NX.esc(NX.project(c.project).name) : c.type === 'self' ? '나만 보기' : NX.isPersonal(c) ? '1:1' : `그룹 · ${c.members.length}명`;
  return `<aside class="ch-thread mini-room"><div class="th-head"><span class="ch-ic">${NX.icon(NX.isPersonal(c) ? 'user' : c.type === 'group' ? 'users' : 'hash', 15)}</span>
      <div class="grow"><div class="th-kicker">${where}</div><div class="ellipsis"><b>${NX.esc(NX.chName(c))}</b></div></div>
      <a class="icon-btn" href="#/chat/${c.id}" title="채팅에서 열기|채팅 화면으로 이동합니다">${NX.icon('expand', 15)}</a>
      <button class="icon-btn" data-act="thwin-min" title="최소화|아래쪽 막대로 줄입니다">${NX.icon('chevD', 16)}</button>
      <button class="icon-btn" data-act="thwin-close" title="작은 창 닫기">${NX.icon('x', 17)}</button></div>
    <div class="th-msgs mini-msgs">${msgs.map(NX.views.chat.msg).join('') || NX.ui.empty('chat', '아직 메시지가 없습니다')}</div>
    <div class="th-compose"><textarea class="mini-input" data-room="${c.id}" rows="2" placeholder="${NX.esc(NX.chName(c))}에 메시지 (Enter 전송)"></textarea></div></aside>`;
};
NX.mini.render = (anim) => {
  const root = NX.$('#thwin-root');
  if (!root) return;
  if (!NX.mini.wins.length || NX.state.route === 'chat' || NX.state.route === 'login') { root.innerHTML = ''; return; }
  const right = NX.peek.id ? (NX.state.peekW || 500) + 16 : 20, w = NX.mini.win(), dock = NX.mini.wins.filter((x) => x !== w);
  const body = w && (w.kind === 'thread' ? NX.views.chat.thread(w.id, NX.nodeRoom(w.id).ch, { win: true }) : NX.mini.room(NX.data.channels.find((c) => c.id === w.id)));
  root.innerHTML = `${dock.length ? `<div class="mini-dock" style="right:${right}px">${dock.map((x) => `<div class="thwin-bar" data-act="mini-open" data-kind="${x.kind}" data-id="${x.id}" title="펼치기">
      ${NX.mini.barHtml(x)}<button class="icon-btn sm" data-act="mini-close" data-key="${x.key}" title="닫기">${NX.icon('x', 12)}</button></div>`).join('')}</div>` : ''}
    ${w ? `<div class="thwin ${anim ? 'enter' : ''} ${NX.mini.geo ? 'moved' : ''}" style="${NX.mini.style(right, dock.length ? 66 : 20)}">${body}
      ${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((d) => `<i class="rz rz-${d}" data-rz="${d}"></i>`).join('')}</div>` : ''}`;
  const m = root.querySelector('.th-msgs'); if (m) m.scrollTop = m.scrollHeight;
  if (NX.mini.focus || NX.state.chat.thFocus) { NX.mini.focus = false; NX.state.chat.thFocus = false; const ta = root.querySelector('#th-input, .mini-input'); if (ta) ta.focus(); }
};
NX.on('click', '[data-act=thwin-close]', () => { const w = NX.mini.win(); if (w) NX.mini.close(w.key); });
NX.on('click', '[data-act=thwin-min]', () => NX.mini.minimize());
NX.on('click', '[data-act=mini-open]', (e, el) => { if (e.target.closest('[data-act=mini-close]')) return; NX.mini.open(el.dataset.kind, el.dataset.id); });
NX.on('click', '[data-act=mini-close]', (e, el) => NX.mini.close(el.dataset.key));
NX.on('keydown', '.mini-input', (e, el) => {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229 || !el.value.trim()) return;
  e.preventDefault();
  NX.postMessage(el.value.trim(), [], null, el.dataset.room); el.value = '';
  NX.mini.focus = true; NX.mini.render();
});
// 위치·크기: 처음엔 오른쪽 아래 고정. 머리를 끌어 옮기거나 가장자리·모서리를 끌어 크기를 바꾸면 그 값을 기억한다 (모든 작은 창 공통)
NX.mini.geo = null;   // { left, top, w, h }
NX.mini.style = (right, bottom) => {
  const g = NX.mini.geo;
  return g ? `left:${g.left}px;top:${g.top}px;width:${g.w}px;height:${g.h}px` : `right:${right}px;bottom:${bottom}px`;
};
NX.mini.clamp = (g) => {
  const W = window.innerWidth, H = window.innerHeight;
  g.w = Math.max(320, Math.min(g.w, W - 16)); g.h = Math.max(280, Math.min(g.h, H - 16));
  g.left = Math.max(8, Math.min(g.left, W - g.w - 8)); g.top = Math.max(8, Math.min(g.top, H - g.h - 8));
  return g;
};
NX.mini.drag = (e, win, dir) => {
  e.preventDefault();
  const r = win.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, s = { left: r.left, top: r.top, w: r.width, h: r.height };
  win.classList.add('moving', 'moved'); document.body.classList.add('is-resizing');
  const move = (ev) => {
    const dx = ev.clientX - x0, dy = ev.clientY - y0, g = { ...s };
    if (!dir) { g.left += dx; g.top += dy; }
    if (dir && dir.includes('e')) g.w += dx;
    if (dir && dir.includes('s')) g.h += dy;
    if (dir && dir.includes('w')) { g.w -= dx; g.left += dx; }
    if (dir && dir.includes('n')) { g.h -= dy; g.top += dy; }
    if (dir && dir.includes('w') && g.w < 320) { g.left -= 320 - g.w; }
    if (dir && dir.includes('n') && g.h < 280) { g.top -= 280 - g.h; }
    NX.mini.geo = NX.mini.clamp(g);
    Object.assign(win.style, { left: `${g.left}px`, top: `${g.top}px`, width: `${g.w}px`, height: `${g.h}px`, right: 'auto', bottom: 'auto' });
  };
  const up = () => { win.classList.remove('moving'); document.body.classList.remove('is-resizing'); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
  document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
};
NX.on('mousedown', '.thwin .th-head', (e, el) => { if (e.button === 0 && !e.target.closest('button, a, input')) NX.mini.drag(e, el.closest('.thwin'), null); });
NX.on('mousedown', '.thwin [data-rz]', (e, el) => { if (e.button === 0) NX.mini.drag(e, el.closest('.thwin'), el.dataset.rz); });
// 머리를 두 번 누르면 원래 자리·크기(오른쪽 아래)로
document.addEventListener('dblclick', (e) => { const h = e.target.closest && e.target.closest('.thwin .th-head'); if (h && !e.target.closest('button, a')) { NX.mini.geo = null; NX.mini.render(); } });
window.addEventListener('resize', () => { if (NX.mini.geo) { NX.mini.clamp(NX.mini.geo); NX.mini.render(); } });
// 노드 상세·노드 화면의 [스레드] 버튼도 작은 창으로 연다
NX.on('click', '[data-act=open-thread]', (e, el) => NX.openThread(el.dataset.id));
