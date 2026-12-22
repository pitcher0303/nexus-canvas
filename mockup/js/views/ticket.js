// 노드 상세: 하위 트리 + 진행률, 재오픈, 채팅이 쌓이는 활동 기록, 연결된 Todo
NX.views.ticket = {
  render(id) {
    const t = NX.ticket(id);
    if (!t) return '<p>노드를 찾을 수 없습니다</p>';
    NX.state.project = t.project;
    const p = NX.project(t.project), sp = NX.sprintOf(t), pr = NX.progress(t.id), F = NX.views.ticket.field;
    const todos = NX.data.todos.filter((x) => NX.todoLinks(x).includes(t.id));
    const sel = (f, opts) => `<select data-act="tk-field" data-f="${f}" data-id="${t.id}">${opts}</select>`;
    const back = NX.state.backTo;
    return `<div class="crumb">${back ? `<a class="back-btn" href="${back.hash}">${NX.icon('back', 14)}${back.label}(으)로 돌아가기</a><span class="crumb-sep"></span>` : ''}<a href="#/kanban">${p.key} 칸반</a>${NX.ancestors(t.id).map((a) => ` / <a href="#/ticket/${a.id}">${a.id}</a>`).join('')} / <b>${t.id}</b></div>
    <div class="ticket-page"><div class="tk-main">
      <h1 class="tk-title"><span class="tid">${t.id}</span> ${NX.esc(t.title)} ${NX.ui.statusBadge(t)}</h1>
      <div class="card tk-desc md-body"><div class="card-head"><h3>${NX.icon('file', 15)}상세 내용</h3><button class="btn sm ghost" data-act="desc-edit" data-id="${t.id}">${NX.icon('edit', 13)}편집</button></div>
        ${t.desc ? NX.md(t.desc) : '<span class="muted">상세 내용이 없습니다</span>'}</div>
      <div class="card"><div class="card-head"><h3>하위 노드 ${pr !== null ? NX.ui.progressBar(pr) : ''}</h3><span class="muted small">깊이 제한 없이 추가할 수 있습니다</span></div>
        <div class="tree">${NX.views.ticket.tree(t.id, 0)}</div>
        <div class="add-sub"><input id="sub-title" placeholder="+ 하위 노드 제목 입력 후 Enter${NX.isDone(t) ? '  (완료된 노드가라 추가하면 다시 열립니다)' : ''}" data-act="add-sub" data-id="${t.id}"></div></div>
      <div class="card"><div class="card-head"><h3>활동 · 대화 기록</h3><button class="btn sm ghost" data-act="open-thread" data-id="${t.id}">${NX.icon('thread', 14)}노드 스레드 열기</button></div>
        <div class="activity">${t.activity.slice().reverse().map(NX.views.ticket.act).join('')}</div>
        <div class="comment-box"><input placeholder="댓글 입력 후 Enter" data-act="comment" data-id="${t.id}"></div></div>
    </div><aside class="tk-side card">
      ${F('상태', `<select data-act="tk-status" data-id="${t.id}">${p.statuses.map((s) => `<option value="${s.id}" ${s.id === t.status ? 'selected' : ''}>${s.name}</option>`).join('')}</select>`)}
      ${F('담당자', sel('assignee', p.members.map((u) => `<option value="${u}" ${u === t.assignee ? 'selected' : ''}>${NX.user(u).name}</option>`).join('')))}
      ${F('우선순위', sel('priority', ['높음', '보통', '낮음'].map((x) => `<option ${x === t.priority ? 'selected' : ''}>${x}</option>`).join('')))}
      ${F('시작일', `<input type="date" value="${t.start || ''}" data-act="tk-period" data-f="start" data-id="${t.id}">`)}
      ${F('마감일', `<input type="date" value="${t.due || ''}" data-act="tk-period" data-f="due" data-id="${t.id}">`)}
      ${F('스프린트', sp ? `${sp.name} <span class="muted small">(시작일 기준 자동)</span>` : '<span class="muted">백로그</span>')}
      ${F('상위 노드', t.parent ? NX.ui.ticketChip(t.parent) : '<span class="muted">없음 (대표 노드)</span>')}
      ${F('연결된 Todo', todos.map(NX.ui.todoRow).join('') || '<span class="muted small">없음</span>')}
      <button class="btn sm block ghost" data-act="tk-todo" data-id="${t.id}">${NX.icon('todo', 14)}Todo로 추가…</button>
    </aside></div>`;
  },
  field: (label, html) => `<div class="field"><label>${label}</label><div>${html}</div></div>`,
};
NX.views.ticket.tree = (id, depth) => NX.children(id).map((c) => {
  const kids = NX.children(c.id).length, open = !NX.state.closed[c.id];
  return `<div class="tree-row" data-flash="${c.id}" data-node="${c.id}" style="padding-left:${depth * 22 + 4}px">
    ${kids ? NX.ui.tog(c.id, open, 'toggle-tree') : '<span class="tog"></span>'}
    <input type="checkbox" class="cb" data-act="tk-done" data-id="${c.id}" ${NX.isDone(c) ? 'checked' : ''} title="완료 처리">
    <a href="#/ticket/${c.id}" class="tid">${c.id}</a><span class="grow ${NX.isDone(c) ? 'strike' : ''}">${NX.esc(c.title)}</span>
    ${kids ? NX.ui.progressBar(NX.progress(c.id)) : ''}${NX.ui.statusBadge(c)}${NX.ui.avatar(c.assignee, 20)}
    <button class="icon-btn sm row-act" data-act="add-sub-of" data-id="${c.id}" title="이 노드에 하위 추가">${NX.icon('plus', 14)}</button></div>
    ${kids && open ? `<div class="tree-kids" data-flash="tree-${c.id}">${NX.views.ticket.tree(c.id, depth + 1)}</div>` : ''}`;
}).join('') || (depth === 0 ? '<p class="muted small">하위 노드가 없습니다</p>' : '');
NX.views.ticket.act = (a) => {
  const u = NX.user(a.user);
  if (a.type === 'chat') {
    const ch = NX.data.channels.find((c) => c.id === a.channel);
    return `<div class="act chat">${NX.ui.avatar(a.user, 26)}<div class="grow"><div class="small"><b>${u.name}</b> · ${a.time} · <span class="tag pri">${NX.icon('chat', 11)}${a.how}</span>
      <button class="link-btn" data-act="jump-chat" data-ch="${a.channel}" data-msg="${a.msg}">${ch ? NX.esc(NX.chName(ch)) : ''}에서 원글 보기 ${NX.icon('arrowR', 12)}</button></div><div class="bubble">${NX.ui.richText(a.text)}</div></div></div>`;
  }
  if (a.type === 'comment') return `<div class="act">${NX.ui.avatar(a.user, 26)}<div class="grow"><div class="small"><b>${u.name}</b> · ${a.time}</div><div class="bubble">${NX.esc(a.text)}</div></div></div>`;
  return `<div class="act sys"><span class="dot-s"></span><span class="small"><b>${u.name}</b> ${NX.esc(a.text)} <span class="muted">${a.time}</span></span></div>`;
};
const enter = (e, el) => e.key === 'Enter' && !e.isComposing && el.value.trim();
NX.on('keydown', '[data-act=add-sub]', (e, el) => {
  if (!enter(e, el)) return;
  const r = NX.addChild(el.dataset.id, el.value.trim());
  NX.ui.toastReopen(r.reopened);
  NX.ui.toast(`${r.ticket.id} 하위 노드가 추가되었습니다`, 'ok');
  NX.motion.mark(r.ticket.id);
  NX.render(); NX.$('#sub-title').focus();
});
NX.on('click', '[data-act=add-sub-of]', (e, el) => NX.ui.openCreateTicket('', () => {}, el.dataset.id));
NX.on('keydown', '[data-act=comment]', (e, el) => {
  if (!enter(e, el)) return;
  NX.ticket(el.dataset.id).activity.push({ type: 'comment', user: NX.data.me, time: NX.now(), text: el.value.trim() });
  NX.render();
});
NX.on('change', '[data-act=tk-status]', (e, el) => { NX.ui.toastReopen(NX.setStatus(NX.ticket(el.dataset.id), el.value)); NX.render(); });
NX.on('change', '[data-act=tk-done]', (e, el) => {
  const t = NX.ticket(el.dataset.id), sts = NX.project(t.project).statuses;
  NX.ui.toastReopen(NX.setStatus(t, el.checked ? (sts.find((s) => s.done) || sts[sts.length - 1]).id : sts[0].id));
  NX.motion.mark(t.id);
  NX.render();
});
NX.on('change', '[data-act=tk-field]', (e, el) => {
  const t = NX.ticket(el.dataset.id);
  t[el.dataset.f] = el.value || null;
  const field = el.closest('.field');
  NX.log(t, `${el.dataset.label || (field ? field.querySelector('label').textContent : '값')} 값을 변경했습니다`);
  NX.render();
});
NX.on('click', '[data-act=toggle-tree]', (e, el) => {
  const id = el.dataset.id;
  NX.state.closed[id] = !NX.state.closed[id];
  if (!NX.state.closed[id]) NX.motion.mark(`tree-${id}`, 'slide');
  NX.render();
});
// 기간 편집 (미리보기 패널, 간트 우클릭 공용): 시작 > 마감이 되지 않게 맞춘다
NX.setPeriod = (t, start, due) => {
  if (start && due && start > due) { NX.ui.toast('시작일이 마감일보다 늦어 마감일을 시작일로 맞췄습니다', 'warn'); due = start; }
  if (start && !due) due = start;
  const before = NX.sprintOf(t);
  t.start = start || null; t.due = due || null;
  NX.log(t, t.start ? `기간을 ${NX.fmt(t.start)} ~ ${NX.fmt(t.due)}(으)로 변경했습니다` : '일정을 비웠습니다');
  const after = NX.sprintOf(t);
  if (before !== after) NX.ui.toast(`${t.id}: ${before ? before.name : '백로그'} → ${after ? after.name : '백로그'}`, 'ok');
  NX.motion.mark(`bar-${t.id}`, 'drop');
};
NX.on('change', '[data-act=tk-period]', (e, el) => {
  const t = NX.ticket(el.dataset.id), v = { start: t.start, due: t.due, [el.dataset.f]: el.value || null };
  NX.setPeriod(t, v.start, v.due); NX.render();
});
NX.on('click', '[data-act=desc-edit]', (e, el) => {
  const t = NX.ticket(el.dataset.id);
  NX.ui.modal(`${t.id} 상세 내용`, NX.ui.mdEditor('desc', t.desc, '마크다운으로 작성할 수 있습니다', 10), (m) => {
    t.desc = m.querySelector('[name=desc]').value;
    NX.log(t, '상세 내용을 수정했습니다');
  }, '저장');
});
NX.on('click', '[data-act=open-thread]', (e, el) => { location.hash = `#/chat/${NX.threadFor(el.dataset.id).id}`; });
NX.on('click', '[data-act=tk-todo]', (e, el) => { const t = NX.ticket(el.dataset.id); NX.ui.todoQuickAdd({ title: t.title, nodes: [t.id] }); });
