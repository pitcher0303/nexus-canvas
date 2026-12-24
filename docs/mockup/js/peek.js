// 미리보기 패널: 화면을 떠나지 않고 노드/Todo 상세를 오른쪽에서 보여준다 (채팅·칸반·캘린더·홈 공용)
NX.peek = {
  id: null, kind: 'ticket',
  open(id, kind = 'ticket') { const was = !!NX.peek.id; NX.peek.id = id; NX.peek.kind = kind; NX.peek.render(!was); if (NX.thWin) NX.thWin.render(); },
  close() {
    NX.peek.id = null;
    if (NX.thWin) NX.thWin.render();   // 스레드 창이 미리보기 옆에서 원래 자리로
    const root = NX.$('#peek-root');
    NX.$$('.peek, .peek-bg', root).forEach((el) => el.classList.add('closing'));
    setTimeout(() => { if (!NX.peek.id) root.innerHTML = ''; }, 200);
  },
  render(anim) {
    if (!NX.peek.id) return;
    const root = NX.$('#peek-root'), body = NX.peek[NX.peek.kind](NX.peek.id);
    if (!body) { NX.peek.close(); return; }
    const old = root.querySelector('.peek-body'), scroll = old ? old.scrollTop : 0;
    root.innerHTML = `<div class="peek-bg ${anim ? 'enter' : ''}" data-act="peek-close"></div><aside class="peek ${anim ? 'enter' : ''}" style="width:${NX.state.peekW || 500}px">
      <button class="peek-grip" data-act="peek-grip" title="끌어서 너비 조절 · 두 번 누르면 기본 너비">${NX.icon('grip', 14)}</button>${body}</aside>`;
    const b = root.querySelector('.peek-body');
    if (b && !anim) b.scrollTop = scroll;
  },
};
NX.peek.head = (path, actions) => `<div class="peek-head"><div class="peek-path">${path}</div><span class="grow"></span>${actions}
  <button class="icon-btn" data-act="peek-close" title="닫기 (Esc)">${NX.icon('x', 18)}</button></div>`;
// 대표 노드부터 전체 가족 트리를 그리고 현재 노드를 강조 → 어디에 연결된 노드인지 한눈에
NX.peek.lineage = (t) => {
  const root = NX.ancestors(t.id)[0] || t;
  const row = (x, d) => `<button class="pk-row ${x.id === t.id ? 'cur' : ''}" data-act="peek" data-id="${x.id}" data-node="${x.id}" style="padding-left:${10 + d * 18}px">
    ${d ? NX.icon('sub', 12, 'pk-sub') : NX.icon('layers', 12, 'pk-sub')}<i class="dot" style="background:${NX.ui.stColor(x)}"></i><b class="tid">${x.id}</b>
    <span class="grow ellipsis">${NX.esc(x.title)}</span>${NX.children(x.id).length ? NX.ui.progressBar(NX.progress(x.id)) : NX.ui.statusBadge(x)}${NX.ui.avatar(x.assignee, 18)}</button>`
    + NX.children(x.id).map((c) => row(c, d + 1)).join('');
  return row(root, 0);
};
NX.peek.meta = (rows) => `<div class="peek-meta">${rows.map(([icon, label, html]) => `<div class="pm-l">${NX.icon(icon, 14)}${label}</div><div class="pm-v">${html}</div>`).join('')}</div>`;
NX.peek.ticket = (id) => {
  const t = NX.ticket(id);
  if (!t) return '';
  const p = NX.project(t.project), sp = NX.sprintOf(t), chats = t.activity.filter((a) => a.type === 'chat');
  const opt = (list, cur) => list.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`).join('');
  const path = `<span class="tag">${p.key}</span>${NX.ancestors(t.id).map((a) => `<button class="crumb-b" data-act="peek" data-id="${a.id}">${a.id}</button>${NX.icon('chevR', 12)}`).join('')}<b class="tid">${t.id}</b>`;
  return `${NX.peek.head(path, `<button class="icon-btn" data-act="tk-todo" data-id="${t.id}" title="Todo로 추가">${NX.icon('todo', 16)}</button>
    <button class="icon-btn" data-act="node-more" data-id="${t.id}" title="노드 메뉴 (우클릭과 같음)">${NX.icon('more', 16)}</button>
    <button class="icon-btn" data-act="peek-full" data-id="${t.id}" title="전체 화면으로 열기">${NX.icon('expand', 16)}</button>`)}
  <div class="peek-body"><h2 class="peek-title">${NX.esc(t.title)}</h2>
    ${NX.peek.meta([
      ['zap', '상태', `<select class="pill-sel" data-act="tk-status" data-id="${t.id}" style="--c:${NX.ui.stColor(t)}">${opt(p.statuses.map((s) => [s.id, s.name]), t.status)}</select>`],
      ['user', '담당자', `${NX.ui.avatar(t.assignee, 22)}<select class="bare-sel" data-act="tk-field" data-f="assignee" data-label="담당자" data-id="${t.id}">${opt(p.members.map((u) => [u, NX.user(u).name]), t.assignee)}</select>`],
      ['flag', '우선순위', `<select class="bare-sel" data-act="tk-field" data-f="priority" data-label="우선순위" data-id="${t.id}">${opt(['높음', '보통', '낮음'].map((x) => [x, x]), t.priority)}</select>`],
      ['calendar', '기간', `<span class="period"><input type="date" value="${t.start || ''}" data-act="tk-period" data-f="start" data-id="${t.id}">${NX.icon('arrowR', 12)}<input type="date" value="${t.due || ''}" data-act="tk-period" data-f="due" data-id="${t.id}"></span>
        ${t.start && t.due ? `<span class="muted small">${NX.diffDays(t.start, t.due) + 1}일</span>` : ''}`],
      ['gantt', '스프린트', sp ? `<span class="tag pri">${sp.name}</span>` : '<span class="muted">백로그</span>'],
    ])}
    <div class="peek-sec">${NX.icon('file', 14)}상세 내용<span class="grow"></span><button class="icon-btn sm" data-act="desc-edit" data-id="${t.id}" title="상세 내용 편집">${NX.icon('edit', 14)}</button></div>
    <div class="peek-desc md-body">${t.desc ? NX.md(t.desc) : '<span class="muted">아직 상세 내용이 없습니다. 연필 버튼으로 추가하세요.</span>'}</div>
    <div class="peek-sec">${NX.icon('layers', 14)}연결 구조<span class="grow"></span><button class="icon-btn sm" data-act="add-sub-of" data-id="${t.id}" title="하위 노드 추가">${NX.icon('plus', 14)}</button></div>
    <div class="peek-tree">${NX.peek.lineage(t)}</div>
    <div class="peek-sec">${NX.icon('chat', 14)}연결된 대화<span class="col-cnt">${chats.length}</span><span class="grow"></span><button class="btn sm ghost" data-act="open-thread" data-id="${t.id}">${NX.icon('thread', 13)}스레드</button></div>
    ${chats.map((a) => { const ch = NX.data.channels.find((c) => c.id === a.channel);
      return `<button class="peek-chat" data-act="jump-chat" data-ch="${a.channel}" data-msg="${a.msg}">${NX.ui.avatar(a.user, 24)}<div class="grow">
        <div class="small"><b>${NX.user(a.user).name}</b> <span class="muted">· ${ch ? NX.esc(NX.chName(ch)) : ''} · ${a.time}</span> <span class="tag pri">${a.how}</span></div>
        <div class="peek-chat-t">${NX.md(a.text, { plain: true })}</div></div>${NX.icon('arrowR', 14, 'go')}</button>`; }).join('') || NX.ui.empty('chat', '아직 연결된 대화가 없습니다')}
    <div class="peek-sec">${NX.icon('clock', 14)}최근 활동</div>
    <div class="activity">${t.activity.filter((a) => a.type !== 'chat').slice(-5).reverse().map(NX.views.ticket.act).join('')}</div>
    <div class="comment-box"><input placeholder="댓글 입력 후 Enter" data-act="comment" data-id="${t.id}"></div>
  </div>`;
};
NX.peek.todo = (id) => {
  const t = NX.data.todos.find((x) => x.id === id);
  if (!t) return '';
  return `${NX.peek.head(`<span class="tag ok">${NX.icon('todo', 11)}Todo</span>`, `<button class="icon-btn" data-act="todo-del" data-id="${t.id}" title="삭제">${NX.icon('trash', 16)}</button>`)}
  <div class="peek-body"><label class="todo-big ${t.done ? 'done' : ''}"><input type="checkbox" class="cb" data-act="todo-toggle" data-id="${t.id}" ${t.done ? 'checked' : ''}>
      <input class="title-in" value="${NX.esc(t.title)}" data-act="todo-edit" data-f="title" data-id="${t.id}"></label>
    ${NX.peek.meta([
      ['calendar', '시작일', `<input type="date" value="${t.date}" data-act="todo-edit" data-f="date" data-id="${t.id}">`],
      ['range', '종료일', `<input type="date" value="${t.end || ''}" data-act="todo-edit" data-f="end" data-id="${t.id}"><span class="muted small">${NX.isRange(t) ? `${NX.diffDays(t.date, t.end) + 1}일` : '비우면 하루'}</span>`],
    ])}
    <div class="peek-sec">${NX.icon('link', 14)}연결된 노드<span class="col-cnt">${NX.todoLinks(t).length}</span><span class="grow"></span>
      <button class="btn sm ghost" data-act="todo-links" data-id="${t.id}">${NX.icon('plus', 13)}노드 연결</button></div>
    <div class="todo-links">${NX.todoLinks(t).filter(NX.ticket).map((x) => `<div class="tl-row">${NX.ui.ticketChip(x)}<button class="icon-btn sm" data-act="todo-unlink" data-id="${t.id}" data-x="${x}" title="연결 해제">${NX.icon('x', 13)}</button></div>`).join('')
      || NX.ui.empty('link', '연결된 노드가 없습니다')}</div>
  </div>`;
};
// 노드 링크는 화면 이동 대신 미리보기로 연다 (Ctrl/Cmd+클릭은 원래대로 이동)
NX.on('click', 'a[href^="#/ticket/"]', (e, el) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || el.closest('.ticket-page .crumb')) return;
  e.preventDefault();
  NX.peek.open(el.getAttribute('href').split('/')[2]);
});
NX.on('click', '[data-act=peek]', (e, el) => { e.preventDefault(); NX.peek.open(el.dataset.id); });
NX.on('click', '[data-act=peek-todo]', (e, el) => { if (e.target.closest('input, a, button')) return; NX.peek.open(el.dataset.id, 'todo'); });
NX.on('click', '[data-act=peek-close]', () => NX.peek.close());
// 너비 조절: 패널 왼쪽 가운데의 작은 손잡이를 잡고 끈다
NX.on('mousedown', '[data-act=peek-grip]', (e, el) => {
  e.preventDefault();
  const panel = el.closest('.peek'), max = window.innerWidth - 240;
  panel.classList.add('resizing'); el.classList.add('active');
  const move = (ev) => { NX.state.peekW = Math.round(Math.min(max, Math.max(380, window.innerWidth - ev.clientX))); panel.style.width = `${NX.state.peekW}px`; };
  const up = () => { panel.classList.remove('resizing'); el.classList.remove('active'); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
  document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
});
document.addEventListener('dblclick', (e) => {
  const g = e.target.closest && e.target.closest('[data-act=peek-grip]');
  if (g) { NX.state.peekW = 500; g.closest('.peek').style.width = '500px'; }
});
NX.on('click', '[data-act=peek-full]', (e, el) => {
  const labels = { chat: '채팅', kanban: '칸반', calendar: '캘린더', schedule: '일정관리', dashboard: '홈' };
  NX.state.backTo = { hash: location.hash || '#/dashboard', label: labels[NX.state.route] || '이전 화면' };
  NX.peek.close();
  location.hash = `#/ticket/${el.dataset.id}`;
});
NX.on('click', '[data-act=jump-chat]', (e, el) => {
  const ch = NX.data.channels.find((c) => c.id === el.dataset.ch);
  if (ch) NX.state.project = ch.project;
  Object.assign(NX.state.chat, { highlight: el.dataset.msg, search: '' });
  NX.peek.close();
  const h = `#/chat/${el.dataset.ch}`;
  if (location.hash === h) NX.render(); else location.hash = h;
});
NX.on('change', '[data-act=todo-edit]', (e, el) => {
  const t = NX.data.todos.find((x) => x.id === el.dataset.id), f = el.dataset.f;
  if (f === 'end') t.end = el.value && el.value > t.date ? el.value : null;
  else if (f === 'date' && el.value) { const len = NX.isRange(t) ? NX.diffDays(t.date, t.end) : 0; t.date = el.value; if (len) t.end = NX.addDays(el.value, len); }
  else if (el.value) t[f] = el.value;
  if (f === 'end' && el.value && el.value < t.date) NX.ui.toast('종료일은 시작일 이후여야 합니다', 'warn');
  NX.render();
});
NX.on('click', '[data-act=todo-unlink]', (e, el) => {
  const t = NX.data.todos.find((x) => x.id === el.dataset.id);
  t.tickets = t.tickets.filter((x) => x !== el.dataset.x); NX.render();
});
NX.on('click', '[data-act=todo-links]', (e, el) => NX.todo.links(NX.data.todos.find((x) => x.id === el.dataset.id)));
NX.on('click', '[data-act=todo-del]', (e, el) => {
  NX.data.todos = NX.data.todos.filter((x) => x.id !== el.dataset.id);
  NX.peek.close(); NX.ui.toast('Todo를 삭제했습니다'); NX.render();
});
