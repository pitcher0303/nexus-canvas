// 일정관리: 간트 ↔ 스프린트 보드. 둘 다 노드의 시작/마감일을 보고, 스프린트는 시작일로 결정된다
NX.state.sch = { tab: 'gantt', range: '6w', from: '', to: '' };
NX.G = { W: 28, days: 56, from: () => NX.d(-21) };
// 날짜 범위: 프리셋(2주·6주·3개월·프로젝트 전체) 또는 직접 지정. 하루 폭은 범위에 맞춰 자동 조절
NX.gRange = () => {
  const s = NX.state.sch, t = NX.d(0);
  if (s.range === 'custom' && s.from && s.to && s.from <= s.to) return [s.from, s.to];
  if (s.range === '2w') return [NX.addDays(t, -3), NX.addDays(t, 10)];
  if (s.range === '3m') return [NX.addDays(t, -21), NX.addDays(t, 69)];
  if (s.range === 'all') {
    const ds = NX.data.tickets.filter((x) => x.project === NX.state.project && x.start);
    if (ds.length) return [NX.addDays(ds.map((x) => x.start).sort()[0], -3), NX.addDays(ds.map((x) => x.due).sort().pop(), 3)];
  }
  return [NX.addDays(t, -14), NX.addDays(t, 27)];
};
// 하루 폭 = (화면 가로 - 왼쪽 목록) / 날짜 수 → 어떤 범위든 가로를 꽉 채운다 (최소 10px, 넘치면 가로 스크롤)
NX.gApplyRange = () => {
  const [from, to] = NX.gRange(), n = NX.diffDays(from, to) + 1;
  const c = typeof document.querySelector === 'function' && document.querySelector('.content');
  const iw = (typeof window !== 'undefined' && window.innerWidth) || 1440;
  const cw = c && c.clientWidth ? c.clientWidth - 52 : iw - (NX.state.navCollapsed ? 72 : 228) - 52;
  const avail = Math.max(300, cw - 330 - 4);
  Object.assign(NX.G, { from: () => from, days: n, W: Math.max(10, Math.floor((avail / n) * 10) / 10) });
};
window.addEventListener('resize', () => { if (NX.state.route === 'schedule' && NX.state.sch.tab === 'gantt') { clearTimeout(NX.gRz); NX.gRz = setTimeout(NX.render, 120); } });
// 상위 노드를 옮기면 하위 노드도 같은 만큼 함께 이동
NX.shiftTicket = (t, delta, resizeOnly) => {
  if (!t.start || !delta) return;
  if (resizeOnly) { t.due = NX.addDays(t.due, delta); if (t.due < t.start) t.due = t.start; return; }
  [t, ...NX.descendants(t.id)].filter((x) => x.start).forEach((x) => { x.start = NX.addDays(x.start, delta); x.due = NX.addDays(x.due, delta); });
};
NX.ganttRows = (list, depth, out = []) => {
  list.forEach((t) => { out.push({ t, depth }); if (NX.state.open[t.id]) NX.ganttRows(NX.children(t.id), depth + 1, out); });
  return out;
};
NX.views.schedule = {
  render() {
    const s = NX.state.sch, p = NX.project();
    return `<div class="page-head"><h1>${NX.esc(p.name)} 일정관리</h1>
      ${NX.ui.seg([['gantt', '간트'], ['sprint', '스프린트']], s.tab, 'sch-tab')}
      ${s.tab === 'sprint' ? NX.ui.seg([['root', '대표 노드만'], ['all', '전체 노드']], NX.state.kanban.mode, 'kb-mode') : ''}
      <span class="muted small">같은 일정 데이터를 두 가지로 봅니다. 한쪽에서 바꾸면 다른 쪽과 칸반·캘린더에 바로 반영됩니다.</span><span class="grow"></span>
      ${s.tab === 'sprint' ? `<button class="btn sm ghost" data-act="sp-add">${NX.icon('plus', 14)}스프린트 추가</button>` : `<button class="btn sm ghost" data-act="g-expand">${NX.icon('layers', 14)}모두 펼치기</button>`}</div>
      ${s.tab === 'gantt' ? NX.views.schedule.gantt() : NX.views.schedule.sprint()}`;
  },
  after() {
    const g = NX.$('.g-right');
    if (g && NX.state.sch.tab === 'gantt') g.scrollLeft = Math.max(0, NX.diffDays(NX.G.from(), NX.d(0)) * NX.G.W - 300);
    if (NX.state.sch.tab === 'sprint') NX.kbLines();
  },
};
NX.on('click', '[data-act=sch-tab]', (e, el) => { NX.state.sch.tab = el.dataset.v; NX.render(); });
NX.on('click', '[data-act=g-expand]', () => { NX.data.tickets.forEach((t) => { NX.state.open[t.id] = true; }); NX.render(); });
NX.on('click', '[data-act=sp-add]', () => {
  const sps = NX.sprints(), last = sps[sps.length - 1], start = last ? NX.addDays(last.end, 1) : NX.d(0);
  NX.data.sprints.push({ id: NX.uid('s'), project: NX.state.project, name: `Sprint ${sps.length + 1}`, start, end: NX.addDays(start, 13) });
  NX.render();
});
NX.views.schedule.toolbar = () => {
  const s = NX.state.sch, [from, to] = NX.gRange();
  return `<div class="g-toolbar">${NX.icon('range', 15)}<b>보기 범위</b>
    ${NX.ui.seg([['2w', '2주'], ['6w', '6주'], ['3m', '3개월'], ['all', '프로젝트 전체'], ['custom', '직접 지정']], s.range, 'g-range')}
    <span class="g-dates ${s.range === 'custom' ? 'on' : ''}"><input type="date" value="${from}" data-act="g-from">${NX.icon('arrowR', 13)}<input type="date" value="${to}" data-act="g-to"></span>
    <span class="muted small">${NX.diffDays(from, to) + 1}일 · 화면 너비에 맞춤</span>
    <span class="seg-label">${NX.ui.avatar(NX.data.me, 18)} 내 담당</span>${NX.ui.seg([['off', '표시 안 함'], ['mark', '강조'], ['only', '내 것만 진하게']], s.mine || 'mark', 'g-mine')}<span class="grow"></span>
    <button class="btn sm ghost" data-act="g-new-root">${NX.icon('plus', 13)}새 대표 노드</button></div>`;
};
NX.on('click', '[data-act=g-mine]', (e, el) => { NX.state.sch.mine = el.dataset.v; NX.render(); });
NX.gMine = (t) => (NX.state.sch.mine || 'mark') !== 'off' && t.assignee === NX.data.me;
NX.on('click', '[data-act=g-range]', (e, el) => {
  const s = NX.state.sch;
  if (el.dataset.v === 'custom' && !s.from) [s.from, s.to] = NX.gRange();
  s.range = el.dataset.v; NX.motion.mark('gantt', 'swap'); NX.render();
});
NX.on('change', '[data-act=g-from], [data-act=g-to]', (e, el) => {
  const s = NX.state.sch;
  if (s.range !== 'custom') [s.from, s.to] = NX.gRange();
  s.range = 'custom'; s[el.dataset.act === 'g-from' ? 'from' : 'to'] = el.value;
  if (s.from > s.to) { NX.ui.toast('시작일이 종료일보다 늦습니다', 'warn'); return; }
  NX.render();
});
NX.views.schedule.gantt = () => {
  NX.gApplyRange();
  const W = NX.G.W, from = NX.G.from(), N = NX.G.days, today = NX.d(0), narrow = W < 18;
  const days = Array.from({ length: N }, (_, i) => NX.addDays(from, i));
  const rows = NX.ganttRows(NX.roots(), 0), x = (d) => NX.diffDays(from, d) * W;
  const we = (d) => [0, 6].includes(NX.parse(d).getDay());
  const sprints = NX.sprints().map((sp) => `<div class="g-sprint ${today >= sp.start && today <= sp.end ? 'cur' : ''}" data-sprint="${sp.id}" title="우클릭: 스프린트 편집·삭제" style="left:${x(sp.start)}px;width:${(NX.diffDays(sp.start, sp.end) + 1) * W - 2}px">${sp.name} · ${NX.fmt(sp.start)}~${NX.fmt(sp.end)}</div>`).join('');
  const bar = (t) => {
    if (!t.start) return `<button class="g-nodate" data-act="g-setdate" data-id="${t.id}" style="left:${Math.max(8, Math.min(x(today), N * W - 280))}px">${NX.icon('calendar', 12)}일정 없음 · 눌러서 기간 지정</button>`;
    const pr = NX.progress(t.id);
    return `<div class="g-bar ${pr !== null ? 'parent' : ''} ${NX.gMine(t) ? 'mine' : ''}" data-bar="${t.id}" data-node="${t.id}" data-flash="bar-${t.id}" title="${t.id} ${NX.esc(t.title)} (${NX.fmt(t.start)} ~ ${NX.fmt(t.due)})"
      style="left:${x(t.start)}px;width:${(NX.diffDays(t.start, t.due) + 1) * W - 4}px;--c:${NX.ui.stColor(t)}">
      ${pr !== null ? `<i class="g-prog" style="width:${pr}%"></i>` : ''}<span>${NX.esc(t.title)}${pr !== null ? ` ${pr}%` : ''}</span><b class="g-handle" data-handle="1"></b></div>`;
  };
  // 펼친 상위 노드는 하위 전체를 감싸는 그룹 상자로 표시 (기간 = 하위 포함 최소 시작 ~ 최대 마감)
  const H = 40, groups = rows.map(({ t, depth }, i) => {
    if (!NX.state.open[t.id] || !NX.children(t.id).length) return '';
    let last = i; while (rows[last + 1] && rows[last + 1].depth > depth) last += 1;
    const dated = [t, ...NX.descendants(t.id)].filter((n) => n.start);
    if (!dated.length) return '';
    const s = dated.map((n) => n.start).sort()[0], e = dated.map((n) => n.due).sort().pop();
    // 상자는 하위 행만 감싸고(상위 행의 제목과 겹치지 않게), 라벨은 상자 아래쪽 테두리에 둔다
    return `<div class="g-group" style="top:${(i + 1) * H + 2}px;height:${(last - i) * H - 4}px;left:${x(s) - 6}px;width:${(NX.diffDays(s, e) + 1) * W + 8}px;--f:${NX.famColor(t)}"><span>${t.id} 하위 ${last - i}개 · ${NX.fmt(s)}~${NX.fmt(e)}</span></div>`;
  }).join('');
  const guides = (t, depth) => NX.ancestors(t.id).map((a, i) => `<i class="g-guide" style="left:${18 + i * 18}px;--f:${NX.famColor(a)}"></i>`).join('');
  const dayLabel = (d) => { const dt = NX.parse(d), first = dt.getDate() === 1 || d === from;
    if (narrow) return dt.getDay() === 1 || first ? `<span class="g-dl">${first ? `${dt.getMonth() + 1}월 ` : ''}${dt.getDate()}</span>` : '';
    return first ? `<span class="g-dl">${dt.getMonth() + 1}/${dt.getDate()}</span>` : dt.getDate(); };
  return `${NX.views.schedule.toolbar()}<div class="gantt ${NX.state.sch.mine === 'only' ? 'mine-only' : ''}" data-flash="gantt"><div class="g-left"><div class="g-lhead">노드 · ${NX.roots().length}개 대표<span class="grow"></span><span class="muted small">${NX.icon('grip', 11)} 끌어서 순서 변경</span></div>
    ${rows.map(({ t, depth }) => `<div class="g-lrow ${depth ? 'child' : 'root'} ${NX.gMine(t) ? 'mine' : ''}" data-grow="${t.id}" data-node="${t.id}" data-flash="row-${t.id}" style="padding-left:${10 + depth * 18}px;--f:${NX.famColor(t)}">${guides(t, depth)}
      <span class="g-drag" title="끌어서 순서 변경">${NX.icon('grip', 12)}</span>${NX.children(t.id).length ? NX.ui.tog(t.id, NX.state.open[t.id]) : '<span class="tog"></span>'}
      <a href="#/ticket/${t.id}" class="tid">${t.id}</a><span class="ellipsis grow ${depth ? '' : 'strong'}">${NX.esc(t.title)}</span>${NX.children(t.id).length ? `<span class="col-cnt">${NX.descendants(t.id).length}</span>` : ''}${NX.ui.avatar(t.assignee, 20)}</div>`).join('')}
    <button class="g-ladd" data-act="g-new-root">${NX.icon('plus', 13)}새 대표 노드 <span class="muted small">· 행을 우클릭하면 하위·형제·상위 노드 추가</span></button></div>
  <div class="g-right"><div class="g-canvas" style="width:${N * W}px">
    <div class="g-sprints">${sprints}</div>
    <div class="g-days ${narrow ? 'narrow' : ''}">${days.map((d) => `<div class="g-day ${d === today ? 'today' : ''} ${we(d) ? 'we' : ''} ${NX.parse(d).getDate() === 1 ? 'm1' : ''}" style="width:${W}px">${dayLabel(d)}</div>`).join('')}</div>
    <div class="g-body">${days.map((d, i) => (we(d) && !narrow ? `<div class="g-we" style="left:${i * W}px;width:${W}px"></div>` : '')).join('')}
      ${today >= from && x(today) < N * W ? `<div class="g-today" style="left:${x(today) + W / 2}px"></div>` : ''}${groups}
      ${rows.map(({ t, depth }) => `<div class="g-row ${depth ? 'child' : ''}" data-row="${t.id}" data-node="${t.id}">${bar(t)}</div>`).join('')}<div class="g-empty"></div></div>
  </div></div></div>
  <p class="muted small hint">막대를 끌면 일정이 이동하고(하위 포함), 오른쪽 끝을 끌면 마감일이 바뀝니다. 왼쪽 목록의 행을 위아래로 끌면 우선순위가 바뀌고, 다른 그룹 안으로 놓으면 그 상위 노드 아래로 옮겨집니다. 막대나 노드를 누르면 오른쪽에 상세가 열립니다.</p>`;
};
NX.views.schedule.sprint = () => {
  const p = NX.project(), today = NX.d(0), mode = NX.state.kanban.mode;
  const pool = NX.data.tickets.filter((t) => t.project === p.id && (mode === 'all' || !t.parent));
  const cols = [{ id: '', name: '백로그', sub: '일정 미정 · 스프린트 밖' },
    ...NX.sprints().map((sp) => ({ id: sp.id, name: sp.name, sub: `${NX.fmt(sp.start)} ~ ${NX.fmt(sp.end)}`, cur: today >= sp.start && today <= sp.end }))];
  const k = NX.state.kanban, all = mode === 'all', fn = k.focus && NX.ticket(k.focus);
  const bar = `<div class="filterbar sm">${NX.icon('link', 13)}${all ? `<button class="fchip ${k.lines ? 'on' : ''}" data-act="kb-lines" style="--c:#5b5bf0">${NX.icon('link', 12)}연결선</button>` : ''}
      ${NX.ui.focusChip(all ? '카드 위쪽의 연결 표시를 누르면 같은 대표 노드가 스프린트를 넘어 계속 강조됩니다' : '카드의 핀을 누르면 강조가 고정됩니다. "전체 노드"로 보면 상위·하위 연결선도 보입니다')}</div>`;
  return `${bar}<div class="board-wrap ${fn ? 'fam-hl' : ''}"><div class="board sprint-board">${cols.map((c) => {
    const cards = pool.filter((t) => ((NX.sprintOf(t) || {}).id || '') === c.id), done = cards.filter(NX.isDone).length;
    return `<div class="col ${c.cur ? 'cur' : ''}" data-sdrop="${c.id}"><div class="col-head" ${c.id ? `data-sprint="${c.id}"` : ''}>${c.id ? `<button class="icon-btn sm sp-more" data-act="sp-menu" data-id="${c.id}" title="스프린트 편집·삭제">${NX.icon('more', 14)}</button>` : ''}<b>${c.name}</b>${c.cur ? '<span class="tag on">진행 중</span>' : ''}<span class="muted small">${c.sub}</span><span class="grow"></span><span class="muted">${cards.length}</span></div>
      ${c.id ? `<div class="col-prog">${NX.ui.progressBar(cards.length ? Math.round((done / cards.length) * 100) : 0)}</div>` : ''}
      <div class="col-body">${cards.map((t) => NX.views.kanban.card(t, mode === 'root')).join('')}</div></div>`;
  }).join('')}</div></div>
  <p class="muted small hint">카드를 다른 스프린트로 옮기면 기간을 유지한 채 시작일이 그 스프린트 시작일로 이동합니다(하위 포함). 백로그로 옮기면 일정이 비워집니다.</p>`;
};
NX.on('mousedown', '[data-bar]', (e, el) => {
  if (e.button !== 0) return;
  e.preventDefault();
  const t = NX.ticket(el.dataset.bar), resize = !!e.target.closest('[data-handle]'), x0 = e.clientX, W = NX.G.W;
  const left0 = el.offsetLeft, w0 = el.offsetWidth;
  let delta = 0;
  el.classList.add('dragging');
  const move = (ev) => {
    delta = Math.round((ev.clientX - x0) / W);
    if (resize) el.style.width = `${Math.max(W - 4, w0 + delta * W)}px`; else el.style.left = `${left0 + delta * W}px`;
  };
  const up = () => {
    document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
    if (!delta) { el.classList.remove('dragging'); if (!resize) NX.peek.open(t.id); return; }
    const before = NX.sprintOf(t);
    el.classList.remove('dragging');
    NX.shiftTicket(t, delta, resize);
    NX.motion.mark(`bar-${t.id}`, 'drop');
    const after = NX.sprintOf(t);
    NX.log(t, `${resize ? '마감일' : '일정'}을 ${delta > 0 ? '+' : ''}${delta}일 조정했습니다`);
    if (before !== after) NX.ui.toast(`${t.id}: ${before ? before.name : '스프린트 밖'} → ${after ? after.name : '스프린트 밖'} (스프린트 보드에 반영)`, 'ok');
    else NX.ui.toast(`${t.id} 일정 ${NX.fmt(t.start)} ~ ${NX.fmt(t.due)}`, 'ok');
    NX.render();
  };
  document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
});
// 노드 우클릭 메뉴·기간 편집·노드 추가는 공용 모듈(js/node-actions.js). 여기는 간트 전용 동작만
NX.on('click', '[data-act=g-new-root]', () => NX.gNew.root());
// 스프린트 편집·삭제 (스프린트 보드 컬럼 머리의 ⋯ / 우클릭, 간트 스프린트 띠 우클릭)
NX.sprintNodes = (sp) => NX.data.tickets.filter((t) => t.project === sp.project && NX.sprintOf(t) === sp);
NX.sprintMenu = (e, sp) => NX.ctx.open(e, [
  { icon: 'edit', label: '이름·기간 편집', run: () => NX.sprintEdit(sp) },
  { icon: 'trash', label: '스프린트 삭제…', danger: true, run: () => NX.sprintDelete(sp) },
], `${NX.esc(sp.name)} · ${NX.fmt(sp.start)}~${NX.fmt(sp.end)}`);
NX.sprintEdit = (sp) => NX.ui.modal(`${NX.esc(sp.name)} 편집`, `<label>이름<input name="n" value="${NX.esc(sp.name)}"></label>
  <div class="row-2 even"><label>시작일<input type="date" name="s" value="${sp.start}"></label><label>종료일<input type="date" name="e" value="${sp.end}"></label></div>
  <p class="muted small">기간을 바꾸면 노드의 시작일을 기준으로 소속 스프린트가 다시 정해집니다.</p>`, (m) => {
  const n = m.querySelector('[name=n]').value.trim(), s = m.querySelector('[name=s]').value, en = m.querySelector('[name=e]').value;
  if (!n || !s || !en || s > en) { NX.ui.toast('이름과 올바른 기간을 입력하세요', 'warn'); return false; }
  Object.assign(sp, { name: n, start: s, end: en }); NX.ui.toast('스프린트를 저장했습니다', 'ok');
}, '저장');
NX.sprintDelete = (sp) => {
  const nodes = NX.sprintNodes(sp), next = NX.sprints(sp.project).find((x) => x.start > sp.end);
  NX.ui.modal(`${NX.esc(sp.name)} 삭제`, `<p>이 스프린트에 속한 노드 <b>${nodes.length}개</b>를 어떻게 할까요?</p>
    <div class="radio-list">
      <label class="chk row"><input type="radio" name="how" value="keep" checked> 일정은 그대로 두기 <span class="muted small">(스프린트 밖 노드가 됩니다)</span></label>
      ${next ? `<label class="chk row"><input type="radio" name="how" value="next"> ${NX.esc(next.name)}(으)로 옮기기 <span class="muted small">(기간을 유지한 채 시작일 이동, 하위 포함)</span></label>` : ''}
      <label class="chk row"><input type="radio" name="how" value="backlog"> 백로그로 보내기 <span class="muted small">(일정 비우기)</span></label></div>`, (m) => {
    const how = m.querySelector('[name=how]:checked').value;
    const tops = nodes.filter((t) => !nodes.includes(NX.ticket(t.parent)));   // 상위가 같이 옮겨지는 하위는 한 번만
    if (how === 'next') tops.forEach((t) => NX.shiftTicket(t, NX.diffDays(t.start, next.start)));
    if (how === 'backlog') nodes.forEach((t) => { t.start = null; t.due = null; });
    NX.data.sprints = NX.data.sprints.filter((x) => x !== sp);
    NX.ui.toast(`${NX.esc(sp.name)}를 삭제했습니다`, 'ok');
  }, '삭제');
};
NX.on('click', '[data-act=sp-menu]', (e, el) => NX.sprintMenu(e, NX.data.sprints.find((s) => s.id === el.dataset.id)));
NX.on('contextmenu', '[data-sprint]', (e, el) => NX.sprintMenu(e, NX.data.sprints.find((s) => s.id === el.dataset.sprint)));
// 빈 곳 우클릭: 누른 위치의 날짜로 새 대표 노드
NX.on('contextmenu', '.g-body, .g-left, .g-empty', (e, el) => {
  if (e.target.closest('[data-node]')) return;
  const cv = el.closest('.gantt') && el.closest('.gantt').querySelector('.g-canvas'), r = cv && cv.getBoundingClientRect();
  const date = r && e.clientX > r.left ? NX.addDays(NX.G.from(), Math.floor((e.clientX - r.left) / NX.G.W)) : null;
  NX.ctx.open(e, [{ icon: 'plus', label: date ? `새 대표 노드 (${NX.fmt(date)} 시작)` : '새 대표 노드', run: () => NX.gNew.root(date) }], '간트');
});
NX.on('click', '[data-act=g-setdate]', (e, el) => NX.gPeriodModal(NX.ticket(el.dataset.id)));
document.addEventListener('dblclick', (e) => { const b = e.target.closest && e.target.closest('[data-bar]'); if (b) NX.gPeriodModal(NX.ticket(b.dataset.bar)); });
// 간트 왼쪽 행 위아래 드래그(js/drag.js): 형제 사이 순서 변경, 다른 부모의 행 위에 놓으면 그 부모 아래로 이동
NX.gRowDrop = (id, targetId, after) => {
  const before = NX.ticket(id).parent, r = NX.moveNode(id, targetId, after);
  if (!r) { NX.ui.toast('자기 자신이나 하위 노드 안으로는 옮길 수 없습니다', 'warn'); NX.render(); return; }
  const m = NX.ticket(id);
  if (r.reparent) { NX.log(m, `상위 노드를 ${m.parent || '없음(대표)'}(으)로 변경했습니다`); NX.ui.toast(`${id} 상위: ${before || '대표'} → ${m.parent || '대표 노드'}`, 'ok'); NX.ui.toastReopen(r.reopened); }
  else NX.ui.toast(`${id} 우선순위를 변경했습니다`, 'ok');
  if (m.parent) NX.state.open[m.parent] = true;
  NX.motion.mark(`row-${id}`, 'drop');
  NX.render();
};
// 스프린트 컬럼에 놓기
NX.spDrop = (t, el) => {
  if (!t) return;
  const sp = NX.data.sprints.find((s) => s.id === el.dataset.sdrop);
  if (!sp) { [t, ...NX.descendants(t.id)].forEach((x) => { x.start = null; x.due = null; }); NX.log(t, '백로그로 옮겼습니다'); }
  else if (!t.start) { t.start = sp.start; t.due = NX.addDays(sp.start, 4); NX.log(t, `${sp.name}에 배정했습니다`); }
  else { NX.shiftTicket(t, NX.diffDays(t.start, sp.start)); NX.log(t, `${sp.name}(으)로 옮겼습니다`); }
  NX.motion.mark(t.id, 'drop');
  NX.ui.toast(`${t.id} → ${sp ? sp.name : '백로그'} (간트 일정: ${t.start ? `${NX.fmt(t.start)} ~ ${NX.fmt(t.due)}` : '없음'})`, 'ok');
  NX.render();
};
