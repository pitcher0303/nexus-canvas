// 일정관리: 간트 ↔ 스프린트 보드. 둘 다 티켓의 시작/마감일을 보고, 스프린트는 시작일로 결정된다
NX.state.sch = { tab: 'gantt' };
NX.G = { W: 28, days: 56, from: () => NX.d(-21) };
// 상위 티켓을 옮기면 하위 티켓도 같은 만큼 함께 이동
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
      ${s.tab === 'sprint' ? NX.ui.seg([['root', '대표 티켓만'], ['all', '전체 티켓']], NX.state.kanban.mode, 'kb-mode') : ''}
      <span class="muted small">같은 일정 데이터를 두 가지로 봅니다. 한쪽에서 바꾸면 다른 쪽과 칸반·캘린더에 바로 반영됩니다.</span><span class="grow"></span>
      ${s.tab === 'sprint' ? `<button class="btn sm ghost" data-act="sp-add">${NX.icon('plus', 14)}스프린트 추가</button>` : `<button class="btn sm ghost" data-act="g-expand">${NX.icon('layers', 14)}모두 펼치기</button>`}</div>
      ${s.tab === 'gantt' ? NX.views.schedule.gantt() : NX.views.schedule.sprint()}`;
  },
  after() { const g = NX.$('.g-right'); if (g) g.scrollLeft = NX.diffDays(NX.G.from(), NX.d(0)) * NX.G.W - 300; },
};
NX.on('click', '[data-act=sch-tab]', (e, el) => { NX.state.sch.tab = el.dataset.v; NX.render(); });
NX.on('click', '[data-act=g-expand]', () => { NX.data.tickets.forEach((t) => { NX.state.open[t.id] = true; }); NX.render(); });
NX.on('click', '[data-act=sp-add]', () => {
  const sps = NX.sprints(), last = sps[sps.length - 1], start = last ? NX.addDays(last.end, 1) : NX.d(0);
  NX.data.sprints.push({ id: NX.uid('s'), project: NX.state.project, name: `Sprint ${sps.length + 1}`, start, end: NX.addDays(start, 13) });
  NX.render();
});
NX.views.schedule.gantt = () => {
  const W = NX.G.W, from = NX.G.from(), N = NX.G.days, today = NX.d(0);
  const days = Array.from({ length: N }, (_, i) => NX.addDays(from, i));
  const rows = NX.ganttRows(NX.roots(), 0), x = (d) => NX.diffDays(from, d) * W;
  const we = (d) => [0, 6].includes(NX.parse(d).getDay());
  const sprints = NX.sprints().map((sp) => `<div class="g-sprint ${today >= sp.start && today <= sp.end ? 'cur' : ''}" style="left:${x(sp.start)}px;width:${(NX.diffDays(sp.start, sp.end) + 1) * W - 2}px">${sp.name} · ${NX.fmt(sp.start)}~${NX.fmt(sp.end)}</div>`).join('');
  const bar = (t) => {
    if (!t.start) return `<span class="g-nodate" style="left:${x(today)}px">일정 없음 (백로그) · 스프린트 탭에서 배정</span>`;
    const pr = NX.progress(t.id);
    return `<div class="g-bar ${pr !== null ? 'parent' : ''}" data-bar="${t.id}" data-flash="bar-${t.id}" title="${t.id} ${NX.esc(t.title)} (${NX.fmt(t.start)} ~ ${NX.fmt(t.due)})"
      style="left:${x(t.start)}px;width:${(NX.diffDays(t.start, t.due) + 1) * W - 4}px;--c:${NX.ui.stColor(t)}">
      ${pr !== null ? `<i class="g-prog" style="width:${pr}%"></i>` : ''}<span>${NX.esc(t.title)}${pr !== null ? ` ${pr}%` : ''}</span><b class="g-handle" data-handle="1"></b></div>`;
  };
  return `<div class="gantt"><div class="g-left"><div class="g-lhead">티켓 · ${NX.roots().length}개 대표</div>
    ${rows.map(({ t, depth }) => `<div class="g-lrow" style="padding-left:${8 + depth * 16}px">${NX.children(t.id).length ? NX.ui.tog(t.id, NX.state.open[t.id]) : '<span class="tog"></span>'}
      <a href="#/ticket/${t.id}" class="tid">${t.id}</a><span class="ellipsis grow ${depth ? '' : 'strong'}">${NX.esc(t.title)}</span>${NX.ui.avatar(t.assignee, 20)}</div>`).join('')}</div>
  <div class="g-right"><div class="g-canvas" style="width:${N * W}px">
    <div class="g-sprints">${sprints}</div>
    <div class="g-days">${days.map((d) => `<div class="g-day ${d === today ? 'today' : ''} ${we(d) ? 'we' : ''}" style="width:${W}px">${NX.parse(d).getDate()}</div>`).join('')}</div>
    <div class="g-body">${days.map((d, i) => (we(d) ? `<div class="g-we" style="left:${i * W}px;width:${W}px"></div>` : '')).join('')}
      <div class="g-today" style="left:${x(today) + W / 2}px"></div>
      ${rows.map(({ t }) => `<div class="g-row">${bar(t)}</div>`).join('')}</div>
  </div></div></div>
  <p class="muted small hint">막대를 끌면 일정이 이동하고(하위 포함), 오른쪽 끝을 끌면 마감일이 바뀝니다. 시작일이 다른 스프린트 구간으로 넘어가면 소속 스프린트도 바뀝니다. 막대를 클릭하면 티켓이 열립니다.</p>`;
};
NX.views.schedule.sprint = () => {
  const p = NX.project(), today = NX.d(0), mode = NX.state.kanban.mode;
  const pool = NX.data.tickets.filter((t) => t.project === p.id && (mode === 'all' || !t.parent));
  const cols = [{ id: '', name: '백로그', sub: '일정 미정 · 스프린트 밖' },
    ...NX.sprints().map((sp) => ({ id: sp.id, name: sp.name, sub: `${NX.fmt(sp.start)} ~ ${NX.fmt(sp.end)}`, cur: today >= sp.start && today <= sp.end }))];
  return `<div class="board sprint-board">${cols.map((c) => {
    const cards = pool.filter((t) => ((NX.sprintOf(t) || {}).id || '') === c.id), done = cards.filter(NX.isDone).length;
    return `<div class="col ${c.cur ? 'cur' : ''}" data-sdrop="${c.id}"><div class="col-head"><b>${c.name}</b>${c.cur ? '<span class="tag on">진행 중</span>' : ''}<span class="muted small">${c.sub}</span><span class="grow"></span><span class="muted">${cards.length}</span></div>
      ${c.id ? `<div class="col-prog">${NX.ui.progressBar(cards.length ? Math.round((done / cards.length) * 100) : 0)}</div>` : ''}
      <div class="col-body">${cards.map((t) => NX.views.kanban.card(t, mode === 'root')).join('')}</div></div>`;
  }).join('')}</div>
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
    if (!delta) { el.classList.remove('dragging'); if (!resize) location.hash = `#/ticket/${t.id}`; return; }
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
NX.on('dragover', '[data-sdrop]', (e, el) => { e.preventDefault(); NX.highlight(el); });
NX.on('drop', '[data-sdrop]', (e, el) => {
  e.preventDefault();
  const t = NX.ticket(e.dataTransfer.getData('text/plain'));
  if (!t) return;
  const sp = NX.data.sprints.find((s) => s.id === el.dataset.sdrop);
  if (!sp) { [t, ...NX.descendants(t.id)].forEach((x) => { x.start = null; x.due = null; }); NX.log(t, '백로그로 옮겼습니다'); }
  else if (!t.start) { t.start = sp.start; t.due = NX.addDays(sp.start, 4); NX.log(t, `${sp.name}에 배정했습니다`); }
  else { NX.shiftTicket(t, NX.diffDays(t.start, sp.start)); NX.log(t, `${sp.name}(으)로 옮겼습니다`); }
  NX.motion.mark(t.id, 'drop');
  NX.ui.toast(`${t.id} → ${sp ? sp.name : '백로그'} (간트 일정: ${t.start ? `${NX.fmt(t.start)} ~ ${NX.fmt(t.due)}` : '없음'})`, 'ok');
  NX.render();
});
