// Todo + 캘린더: 일/주/월, 여러 날에 걸친 노드 막대, 필터 칩, 미니 달력, 드래그로 일정 이동
NX.state.cal = { view: 'month', cur: NX.d(0), todo: true, ticket: true, mine: false, side: true, expanded: {} };
NX.weekStart = (s) => NX.addDays(s, -NX.parse(s).getDay());
NX.DOW = '일월화수목금토';
NX.calTickets = () => {
  const c = NX.state.cal;
  return !c.ticket ? [] : NX.data.tickets.filter((t) => t.project === NX.state.project && t.due && (!c.mine || t.assignee === NX.data.me) && !(c.hideDone && NX.isDone(t)));
};
// 하루짜리 Todo는 날짜 칸에, 기간 Todo는 노드처럼 막대로 그린다
NX.calTodos = (d) => (NX.state.cal.todo ? NX.data.todos.filter((t) => t.date === d && !NX.isRange(t)) : []);
NX.todosOn = (d) => (NX.state.cal.todo ? NX.data.todos.filter((t) => NX.todoOn(t, d)) : []);
// 한 주에 걸친 노드·기간 Todo를 줄(레인)에 배치. 겹치지 않으면 같은 줄을 재사용한다
NX.calLanes = (ws) => {
  const we = NX.addDays(ws, 6), lanes = [];
  const items = [...NX.calTickets().map((t) => ({ t, s: t.start && t.start < t.due ? t.start : t.due, e: t.due })),
    ...(NX.state.cal.todo ? NX.data.todos.filter(NX.isRange).map((t) => ({ t, s: t.date, e: t.end, todo: true })) : [])]
    .filter((x) => x.s <= we && x.e >= ws)
    .sort((a, b) => a.s.localeCompare(b.s) || NX.diffDays(b.s, b.e) - NX.diffDays(a.s, a.e));
  items.forEach((x) => {
    x.c0 = Math.max(0, NX.diffDays(ws, x.s)); x.c1 = Math.min(6, NX.diffDays(ws, x.e));
    let lane = lanes.findIndex((end) => end < x.c0);
    if (lane < 0) { lane = lanes.length; lanes.push(-1); }
    lanes[lane] = x.c1; x.lane = lane;
  });
  return { items, count: lanes.length };
};
NX.calBar = (x, ws) => {
  const t = x.t, contL = x.s < ws, contR = x.e > NX.addDays(ws, 6);
  if (x.todo) {
    return `<div class="cbar todo-bar ${contL ? 'cont-l' : ''} ${contR ? 'cont-r' : ''} ${t.done ? 'done' : ''}" draggable="true" data-cdrag="todo:${t.id}" data-flash="${t.id}" data-act="peek-todo" data-id="${t.id}"
      style="grid-column:${x.c0 + 1} / ${x.c1 + 2};grid-row:${x.lane + 2};--c:#16a34a" title="${NX.esc(t.title)} · ${NX.fmt(t.date)} ~ ${NX.fmt(t.end)}">
      <input type="checkbox" class="cb sm" data-act="todo-toggle" data-id="${t.id}" ${t.done ? 'checked' : ''}><span class="ellipsis grow">${NX.esc(t.title)}</span>
      ${NX.todoLinks(t).length ? `<span class="tbadge">${NX.icon('link', 10)}${NX.todoLinks(t).length}</span>` : ''}</div>`;
  }
  const tip = `${t.id} ${NX.esc(t.title)} · ${t.start ? `${NX.fmt(t.start)} ~ ` : ''}${NX.fmt(t.due)} 마감`;
  return `<a class="cbar ${contL ? 'cont-l' : ''} ${contR ? 'cont-r' : ''} ${NX.isDone(t) ? 'done' : ''}" href="#/ticket/${t.id}" draggable="true" data-cdrag="tk:${t.id}" data-flash="cal-${t.id}"
    style="grid-column:${x.c0 + 1} / ${x.c1 + 2};grid-row:${x.lane + 2};--c:${NX.ui.stColor(t)}" title="${tip}">
    <b>${t.id}</b><span class="ellipsis grow">${NX.esc(t.title)}</span>${contR ? '' : `${NX.icon('flag', 11, 'due-flag')}${NX.ui.avatar(t.assignee, 16)}`}</a>`;
};
NX.calTodo = (t) => `<div class="ctodo ${t.done ? 'done' : ''}" draggable="true" data-cdrag="todo:${t.id}" data-flash="${t.id}" data-act="peek-todo" data-id="${t.id}" title="${NX.esc(t.title)}">
  <input type="checkbox" class="cb sm" data-act="todo-toggle" data-id="${t.id}" ${t.done ? 'checked' : ''}><span class="ellipsis">${NX.esc(t.title)}</span></div>`;
// 한 주 행: 날짜 칸(배경) + 노드 막대 레인 + Todo 줄을 하나의 CSS grid에 겹쳐 그린다
NX.calWeek = (ws, opt) => {
  const c = NX.state.cal, today = NX.d(0), { items, count } = NX.calLanes(ws);
  const open = opt.month && c.expanded[ws];   // 더보기로 펼친 주는 줄 수 제한 없이 칸이 늘어난다
  if (open) { opt = { ...opt, maxLanes: 99, maxTodos: 99 }; }
  const lanes = Math.min(count, opt.maxLanes), month = NX.parse(c.cur).getMonth();
  const cells = Array.from({ length: 7 }, (_, i) => {
    const d = NX.addDays(ws, i), dt = NX.parse(d), todos = NX.calTodos(d);
    const hidden = items.filter((x) => x.lane >= lanes && x.c0 <= i && x.c1 >= i).length;
    const more = Math.max(0, todos.length - opt.maxTodos) + hidden;
    const cls = [opt.month && dt.getMonth() !== month ? 'out' : '', d === today ? 'today' : '', d === c.cur ? 'sel' : '', [0, 6].includes(dt.getDay()) ? 'we' : ''].join(' ');
    return `<div class="cday ${cls}" style="grid-column:${i + 1}" data-act="cal-pick" data-d="${d}"><span class="dnum">${dt.getDate()}${opt.month && dt.getDate() === 1 ? `<small>${dt.getMonth() + 1}월</small>` : ''}</span>
        <button class="cadd" data-act="cal-add" data-d="${d}" title="이 날짜에 Todo 추가">${NX.icon('plus', 13)}</button></div>
      <div class="ctodos" style="grid-column:${i + 1};grid-row:${lanes + 2}">${todos.slice(0, opt.maxTodos).map(NX.calTodo).join('')}
      ${more ? `<button class="cmore" data-act="cal-expand" data-w="${ws}">${NX.icon('chevD', 11)}${more}개 더보기</button>` : ''}</div>`;
  }).join('');
  return `<div class="cweek ${opt.month ? 'm' : 'w'} ${open ? 'open' : ''}" data-week="${ws}" data-flash="wk-${ws}" style="grid-template-rows:${opt.month ? 30 : 34}px ${'24px '.repeat(lanes)}1fr">
    ${cells}${items.filter((x) => x.lane < lanes).map((x) => NX.calBar(x, ws)).join('')}
    ${open ? `<button class="cfold" data-act="cal-expand" data-w="${ws}" title="이 주 접기">${NX.icon('chevD', 12, 'up')}접기</button>` : ''}</div>`;
};
NX.views.calendar = {
  render() {
    const c = NX.state.cal, cur = NX.parse(c.cur), ws = NX.weekStart(c.cur), we = NX.parse(NX.addDays(ws, 6));
    const title = c.view === 'month' ? `${cur.getFullYear()}년 ${cur.getMonth() + 1}월`
      : c.view === 'week' ? `${cur.getFullYear()}년 ${NX.parse(ws).getMonth() + 1}월 ${NX.parse(ws).getDate()}일 – ${we.getMonth() + 1}월 ${we.getDate()}일`
        : `${cur.getMonth() + 1}월 ${cur.getDate()}일 ${NX.DOW[cur.getDay()]}요일`;
    const chip = (k, label, icon, color) => `<button class="fchip ${c[k] ? 'on' : ''}" data-act="cal-filter" data-k="${k}" style="--c:${color}">${NX.icon(c[k] ? 'check' : icon, 13)}${label}</button>`;
    return `<div class="page-head cal-head"><div class="cal-nav">
        <button class="icon-btn bordered" data-act="cal-move" data-v="-1" title="이전">${NX.icon('chevL', 16)}</button>
        <button class="icon-btn bordered" data-act="cal-move" data-v="1" title="다음">${NX.icon('chevR', 16)}</button>
        <h1 class="cal-title">${title}</h1><button class="btn sm ghost" data-act="cal-today">오늘</button></div>
      <span class="grow"></span>
      <div class="fchips">${chip('todo', 'Todo', 'todo', '#16a34a')}${chip('ticket', '노드', 'ticket', '#4f46e5')}${chip('mine', '내 노드만', 'user', '#d97706')}${chip('hideDone', '완료 노드 숨기기', 'check', '#64748b')}</div>
      ${NX.ui.seg([['day', '일'], ['week', '주'], ['month', '월']], c.view, 'cal-view')}
      <button class="icon-btn bordered ${c.side ? 'on' : ''}" data-act="cal-side" title="${c.side ? '오른쪽 패널 숨기기' : '오른쪽 패널 보기'}">${NX.icon('rows', 16)}</button></div>
    <div class="cal-wrap ${c.side ? '' : 'no-side'}" style="--side-w:${c.sideW || 300}px"><div class="cal-main" data-flash="cal-view">${NX.views.calendar[c.view]()}</div>
      ${c.side ? `<div class="vgrip"><button class="vgrip-btn" data-act="cal-grip" title="끌어서 오른쪽 패널 너비 조절 · 두 번 누르면 기본">${NX.icon('grip', 13)}</button></div>${NX.views.calendar.side()}` : ''}</div>`;
  },
  month() {
    const cur = NX.parse(NX.state.cal.cur), last = NX.iso(new Date(cur.getFullYear(), cur.getMonth() + 1, 0));
    const weeks = [];
    for (let w = NX.weekStart(NX.iso(new Date(cur.getFullYear(), cur.getMonth(), 1))); w <= last; w = NX.addDays(w, 7)) weeks.push(w);
    return `<div class="dow">${NX.DOW.split('').map((d) => `<div>${d}</div>`).join('')}</div>
      <div class="mbody" style="grid-template-rows:${weeks.map((w) => (NX.state.cal.expanded[w] ? 'auto' : 'minmax(112px, 1fr)')).join(' ')}">${weeks.map((w) => NX.calWeek(w, { month: true, maxLanes: weeks.length > 5 ? 3 : 4, maxTodos: weeks.length > 5 ? 2 : 3 })).join('')}</div>`;
  },
};
NX.views.calendar.week = () => {
  const c = NX.state.cal, ws = NX.weekStart(c.cur), today = NX.d(0);
  const days = Array.from({ length: 7 }, (_, i) => NX.addDays(ws, i));
  return `<div class="wk-head">${days.map((d) => `<button class="wk-h ${d === today ? 'today' : ''} ${d === c.cur ? 'sel' : ''}" data-act="cal-pick" data-d="${d}">
    <span>${NX.DOW[NX.parse(d).getDay()]}</span><b>${NX.parse(d).getDate()}</b></button>`).join('')}</div>
    ${NX.calWeek(ws, { maxLanes: 99, maxTodos: 99 })}`;
};
NX.views.calendar.day = () => {
  const d = NX.state.cal.cur, tks = NX.calTickets(), todos = NX.todosOn(d);
  const due = tks.filter((t) => t.due === d), span = tks.filter((t) => t.start && t.start <= d && d < t.due);
  const card = (t, isDue) => {
    const s = t.start || t.due, total = NX.diffDays(s, t.due) + 1, nth = NX.diffDays(s, d) + 1;
    return `<a class="day-tk" href="#/ticket/${t.id}" style="--c:${NX.ui.stColor(t)}" data-flash="cal-${t.id}">
      <div class="row-flex"><b class="tid">${t.id}</b>${NX.ui.statusBadge(t)}${NX.ui.prio(t.priority)}<span class="grow"></span>${NX.ui.avatar(t.assignee, 22)}</div>
      <div class="day-tk-title">${NX.esc(t.title)}</div>
      <div class="muted small row-flex">${NX.icon(isDue ? 'flag' : 'clock', 12)}${isDue ? '이날 마감' : `${total}일 중 ${nth}일째`} · ${NX.fmt(s)} ~ ${NX.fmt(t.due)}</div>
      <div class="day-line"><i style="width:${Math.round((nth / total) * 100)}%"></i></div></a>`;
  };
  const col = (icon, title, list, html, emptyIcon) => `<div class="day-col"><h4>${NX.icon(icon, 15)}${title}<span class="col-cnt">${list.length}</span></h4>${html || NX.ui.empty(emptyIcon, '없습니다')}</div>`;
  return `<div class="day" data-cdrop="${d}">
    ${col('todo', '할 일', todos, todos.map(NX.ui.todoRow).join(''), 'todo')}
    ${col('flag', '이날 마감', due, due.map((t) => card(t, true)).join(''), 'flag')}
    ${col('layers', '진행 기간 중', span, span.map((t) => card(t, false)).join(''), 'layers')}</div>`;
};
NX.views.calendar.mini = () => {
  const c = NX.state.cal, cur = NX.parse(c.cur), today = NX.d(0), tks = NX.calTickets();
  const s = NX.weekStart(NX.iso(new Date(cur.getFullYear(), cur.getMonth(), 1)));
  const days = Array.from({ length: 42 }, (_, i) => NX.addDays(s, i));
  return `<div class="mini card"><div class="mini-h"><b>${cur.getFullYear()}년 ${cur.getMonth() + 1}월</b><span class="grow"></span>
      <button class="icon-btn sm" data-act="cal-move" data-v="-1" data-unit="month">${NX.icon('chevL', 14)}</button>
      <button class="icon-btn sm" data-act="cal-move" data-v="1" data-unit="month">${NX.icon('chevR', 14)}</button></div>
    <div class="mini-g">${NX.DOW.split('').map((d) => `<span class="mini-dow">${d}</span>`).join('')}
    ${days.map((d) => {
      const dt = NX.parse(d), has = NX.todosOn(d).length || tks.some((t) => t.due === d);
      return `<button class="mini-d ${dt.getMonth() !== cur.getMonth() ? 'out' : ''} ${d === today ? 'today' : ''} ${d === c.cur ? 'sel' : ''}" data-act="cal-pick" data-d="${d}">${dt.getDate()}${has ? '<i></i>' : ''}</button>`;
    }).join('')}</div></div>`;
};
NX.views.calendar.side = () => {
  const d = NX.state.cal.cur, dt = NX.parse(d), today = NX.d(0);
  const todos = NX.data.todos.filter((t) => NX.todoOn(t, d)), due = NX.calTickets().filter((t) => t.due === d);
  const overdue = NX.data.todos.filter((t) => !t.done && NX.todoEnd(t) < today);
  return `<aside class="cal-side">${NX.views.calendar.mini()}
    <div class="card agenda"><div class="agenda-h"><div class="agenda-date"><b>${dt.getDate()}</b><span>${NX.DOW[dt.getDay()]}요일</span></div>
      <span class="tag ${d === today ? 'on' : ''}">${d === today ? '오늘' : `${dt.getMonth() + 1}월 ${dt.getDate()}일`}</span></div>
      <div class="ag-sec">${NX.icon('todo', 14)}할 일<span class="grow"></span><span class="muted small">${todos.filter((t) => t.done).length}/${todos.length} 완료</span></div>
      ${todos.map(NX.ui.todoRow).join('') || NX.ui.empty('todo', '할 일이 없습니다')}
      <div class="todo-add">${NX.icon('plus', 15)}<input placeholder="할 일 추가 후 Enter (#NX-104 #NX-105 로 노드 여러 개 연결)" data-act="todo-add">
        <button class="icon-btn sm" data-act="cal-add" data-d="${d}" title="기간·노드를 지정해 추가">${NX.icon('sliders', 13)}</button></div>
      ${due.length ? `<div class="ag-sec">${NX.icon('flag', 14)}이날 마감 노드</div>${due.map((t) => `<a class="ag-tk" href="#/ticket/${t.id}" style="--c:${NX.ui.stColor(t)}"><b class="tid">${t.id}</b><span class="grow ellipsis">${NX.esc(t.title)}</span>${NX.ui.avatar(t.assignee, 20)}</a>`).join('')}` : ''}
      ${overdue.length ? `<div class="ag-sec warn">${NX.icon('alert', 14)}밀린 할 일 ${overdue.length}</div>${overdue.map(NX.ui.todoRow).join('')}` : ''}
    </div>
    <p class="muted small hint">Todo나 노드 막대를 다른 날짜로 끌어 놓으면 일정이 이동합니다. 노드는 하위 노드와 함께 옮겨지고 칸반·간트·스프린트에 바로 반영됩니다.</p></aside>`;
};
NX.on('click', '[data-act=cal-view]', (e, el) => { NX.state.cal.view = el.dataset.v; NX.motion.mark('cal-view', 'swap'); NX.render(); });
NX.on('click', '[data-act=cal-move]', (e, el) => {
  const c = NX.state.cal, n = +el.dataset.v, unit = el.dataset.unit || c.view;
  if (unit === 'month') { const d = NX.parse(c.cur); d.setDate(1); d.setMonth(d.getMonth() + n); c.cur = NX.iso(d); }
  else c.cur = NX.addDays(c.cur, n * (unit === 'week' ? 7 : 1));
  NX.motion.mark('cal-view', n > 0 ? 'swap-next' : 'swap-prev');
  NX.render();
});
NX.on('click', '[data-act=cal-expand]', (e, el) => {
  const ex = NX.state.cal.expanded, w = el.dataset.w;
  ex[w] = !ex[w];
  if (ex[w]) NX.motion.mark(`wk-${w}`, 'slide');
  NX.render();
});
// 오른쪽 패널 너비: 가운데 손잡이 버튼을 잡고 끈다 (미리보기 패널과 같은 방식)
NX.on('mousedown', '[data-act=cal-grip]', (e, el) => {
  e.preventDefault();
  const wrap = el.closest('.cal-wrap'), right = wrap.getBoundingClientRect().right;
  el.classList.add('active'); document.body.classList.add('is-resizing');
  const move = (ev) => { NX.state.cal.sideW = Math.round(Math.min(640, Math.max(240, right - ev.clientX))); wrap.style.setProperty('--side-w', `${NX.state.cal.sideW}px`); };
  const up = () => { el.classList.remove('active'); document.body.classList.remove('is-resizing'); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
  document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
});
document.addEventListener('dblclick', (e) => { const g = e.target.closest && e.target.closest('[data-act=cal-grip]'); if (g) { NX.state.cal.sideW = 300; NX.render(); } });
NX.on('click', '[data-act=cal-side]', () => { NX.state.cal.side = !NX.state.cal.side; NX.render(); });
NX.on('click', '[data-act=cal-add]', (e, el) => {
  e.stopPropagation();
  const d = el.dataset.d;
  NX.ui.modal('할 일 추가', `<label>할 일<input name="title" placeholder="예: 리뷰 반영 #NX-104"></label>
    <div class="row-2 even"><label>시작일<input type="date" name="from" value="${d}"></label><label>종료일 (비우면 하루)<input type="date" name="to"></label></div>
    <label class="lbl">연결 노드 <span class="muted small">여러 개 선택 가능</span></label>${NX.ui.nodePicker('pick', [])}`, (m) => {
    const title = m.querySelector('[name=title]').value.trim(), from = m.querySelector('[name=from]').value, to = m.querySelector('[name=to]').value;
    if (!title || !from) { NX.ui.toast('할 일과 시작일을 입력하세요', 'warn'); return false; }
    if (to && to < from) { NX.ui.toast('종료일이 시작일보다 빠릅니다', 'warn'); return false; }
    const r = NX.addTodo(title.replace(/#[A-Z]+-\d+/g, '').trim() || title, from, [...NX.ui.pickedNodes(m), ...NX.tagsIn(title)], to);
    if (!r.dup) NX.motion.mark(r.todo.id);
    NX.state.cal.cur = from;
  }, '추가');
});
NX.on('click', '[data-act=cal-today]', () => { NX.state.cal.cur = NX.d(0); NX.motion.mark('cal-view', 'swap'); NX.render(); });
NX.on('click', '[data-act=cal-filter]', (e, el) => { const c = NX.state.cal; c[el.dataset.k] = !c[el.dataset.k]; NX.render(); });
NX.on('click', '[data-act=cal-pick]', (e, el) => { if (e.target.closest('input, a, button.cadd')) return; NX.state.cal.cur = el.dataset.d; NX.render(); });
NX.on('click', '[data-act=cal-day]', (e, el) => { NX.state.cal.cur = el.dataset.d; NX.state.cal.view = 'day'; NX.motion.mark('cal-view', 'swap'); NX.render(); });
NX.on('change', '[data-act=todo-toggle]', (e, el) => {
  NX.data.todos.find((x) => x.id === el.dataset.id).done = el.checked;
  if (el.checked) NX.motion.mark(el.dataset.id, 'done-pop');
  NX.render();
});
// Enter 한 번 = Todo 한 개: 한글 조합 중 Enter·키 반복은 무시하고, 입력값은 바로 비운다 (같은 Todo는 addTodo가 다시 막는다)
NX.on('keydown', '[data-act=todo-add]', (e, el) => {
  if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.repeat || !el.value.trim()) return;
  e.preventDefault();
  const v = el.value.trim(); el.value = '';
  const r = NX.addTodo(v.replace(/#[A-Z]+-\d+/g, '').trim() || v, NX.state.cal.cur, NX.tagsIn(v));
  if (!r.dup) NX.motion.mark(r.todo.id);
  NX.render(); const inp = NX.$('[data-act=todo-add]'); if (inp) inp.focus();
});
// 드래그: 주 행 안의 마우스 x 위치로 날짜를 계산 (막대가 여러 칸에 걸쳐 있어도 정확히 계산)
NX.calDateAt = (e) => {
  const w = e.target.closest('[data-week]');
  if (!w) { const d = e.target.closest('[data-cdrop]'); return d ? d.dataset.cdrop : null; }
  const r = w.getBoundingClientRect();
  return NX.addDays(w.dataset.week, Math.min(6, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * 7))));
};
NX.calHover = (d) => NX.$$('.cday').forEach((el) => el.classList.toggle('drop-on', el.dataset.d === d));
NX.on('dragstart', '[data-cdrag]', (e, el) => {
  const [kind, id] = el.dataset.cdrag.split(':');
  NX.calDrag = { kind, id, from: NX.calDateAt(e) };
  e.dataTransfer.setData('text/plain', el.dataset.cdrag);
  e.dataTransfer.effectAllowed = 'move';
  setTimeout(() => el.classList.add('dragging'), 0);
});
NX.on('dragend', '[data-cdrag]', (e, el) => { el.classList.remove('dragging'); NX.calHover(null); });
NX.on('dragover', '[data-week], [data-cdrop]', (e) => { e.preventDefault(); NX.calHover(NX.calDateAt(e)); });
NX.on('drop', '[data-week], [data-cdrop]', (e) => {
  e.preventDefault();
  const g = NX.calDrag, d = NX.calDateAt(e);
  NX.calDrag = null; NX.calHover(null);
  if (!g || !d) return;
  if (g.kind === 'todo') {   // 기간 Todo는 기간을 유지한 채 이동
    const t = NX.data.todos.find((x) => x.id === g.id), delta = NX.diffDays(g.from || t.date, d);
    t.date = NX.addDays(t.date, delta); if (t.end) t.end = NX.addDays(t.end, delta);
    NX.motion.mark(g.id, 'drop');
  } else {
    const t = NX.ticket(g.id), delta = NX.diffDays(g.from || t.due, d);
    if (!delta) return;
    if (t.start) NX.shiftTicket(t, delta); else t.due = NX.addDays(t.due, delta);
    NX.log(t, `캘린더에서 일정을 ${delta > 0 ? '+' : ''}${delta}일 옮겼습니다`);
    NX.ui.toast(`${t.id} 일정 ${t.start ? `${NX.fmt(t.start)} ~ ` : ''}${NX.fmt(t.due)}`, 'ok');
    NX.motion.mark(`cal-${t.id}`, 'drop');
  }
  NX.render();
});
