// Store 헬퍼: 조회, 트리, 진행률 합산, 재오픈 규칙, 스프린트 매핑
NX.state.project = 'p1';
NX.state.open = { 'NX-101': true };   // 칸반·간트가 공유하는 펼침 상태
NX.state.closed = {};                 // 노드 상세 트리의 접힘 상태
NX.user = (id) => NX.data.users.find((u) => u.id === id) || { id, name: '시스템', color: '#9ca3af', role: '' };
NX.me = () => NX.user(NX.data.me);
NX.project = (id = NX.state.project) => NX.data.projects.find((p) => p.id === id);
NX.ticket = (id) => NX.data.tickets.find((t) => t.id === id);
NX.byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
NX.children = (id) => NX.data.tickets.filter((t) => t.parent === id).sort(NX.byOrder);
NX.roots = (pid = NX.state.project) => NX.data.tickets.filter((t) => t.project === pid && !t.parent).sort(NX.byOrder);
NX.nextOrder = () => NX.data.tickets.reduce((m, t) => Math.max(m, t.order ?? 0), 0) + 1;
// 순서 변경: moved를 target 앞(before) 또는 뒤로. 부모가 다르면 target의 부모 아래로 옮긴다(상위 변경)
NX.moveNode = (movedId, targetId, after) => {
  const m = NX.ticket(movedId), t = NX.ticket(targetId);
  if (!m || !t || m === t || NX.descendants(m.id).includes(t)) return null;
  const reparent = m.parent !== t.parent;
  m.parent = t.parent;
  const sibs = (t.parent ? NX.children(t.parent) : NX.roots(t.project)).filter((x) => x !== m);
  sibs.splice(sibs.indexOf(t) + (after ? 1 : 0), 0, m);
  sibs.forEach((x, i) => { x.order = i; });
  return { reparent, reopened: reparent && !NX.isDone(m) ? NX.reopenAncestors(m) : [] };
};
NX.descendants = (id) => NX.children(id).flatMap((c) => [c, ...NX.descendants(c.id)]);
NX.treeOrder = (pid = NX.state.project) => NX.roots(pid).flatMap((r) => [r, ...NX.descendants(r.id)]);
NX.ancestors = (id) => { const out = []; let t = NX.ticket(id); while (t && t.parent) { t = NX.ticket(t.parent); out.unshift(t); } return out; };
NX.status = (t) => NX.project(t.project).statuses.find((s) => s.id === t.status) || { name: t.status };
NX.isDone = (t) => !!NX.status(t).done;
// 대표 노드 진행률: 모든 하위(손자 포함) 중 완료 비율
NX.progress = (id) => { const d = NX.descendants(id); return d.length ? Math.round((d.filter(NX.isDone).length / d.length) * 100) : null; };
// 스프린트는 별도 저장하지 않고 노드 시작일로 결정 → 간트와 스프린트 보드가 같은 데이터를 본다
NX.sprintOf = (t) => (!t.start ? null : NX.data.sprints.find((s) => s.project === t.project && t.start >= s.start && t.start <= s.end) || null);
NX.sprints = (pid = NX.state.project) => NX.data.sprints.filter((s) => s.project === pid);
NX.log = (t, text) => t.activity.push({ type: 'system', user: NX.data.me, time: NX.now(), text });
NX.threadFor = (tid) => {
  let ch = NX.data.channels.find((c) => c.ticket === tid);
  if (!ch) {
    const t = NX.ticket(tid);
    ch = { id: `th-${tid}`, project: t.project, type: 'ticket', ticket: tid, members: [...NX.project(t.project).members], closed: NX.isDone(t) };
    NX.data.channels.push(ch);
  }
  return ch;
};
NX.notifyThread = (t, text) => {
  const ch = NX.data.channels.find((c) => c.ticket === t.id);
  if (ch) NX.data.messages.push({ id: NX.uid('m'), channel: ch.id, user: 'system', time: NX.now(), text, files: [], readBy: 0 });
};

// GitHub 방식 재오픈: 하위가 열린 상태가 되면 완료된 상위 체인을 다시 연다
NX.reopenTo = (proj) => (proj.statuses.find((s, i) => i > 0 && !s.done) || proj.statuses[0]).id;
NX.reopenAncestors = (t) => NX.ancestors(t.id).filter(NX.isDone).map((a) => {
  a.status = NX.reopenTo(NX.project(a.project));
  const th = NX.data.channels.find((c) => c.ticket === a.id);
  if (th) th.closed = false;
  NX.log(a, `하위 노드 ${t.id} 때문에 다시 열렸습니다 (Reopened)`);
  NX.notifyThread(a, `#${a.id} 이(가) 다시 열렸습니다`);
  return a;
});
NX.setStatus = (t, statusId) => {
  if (t.status === statusId) return [];
  const st = NX.project(t.project).statuses.find((s) => s.id === statusId);
  t.status = statusId;
  // 노드가 완료되면 스레드도 자동 종료, 다시 열리면 스레드도 다시 열림
  const th = NX.data.channels.find((c) => c.ticket === t.id);
  if (th && th.closed !== !!st.done) { th.closed = !!st.done; NX.notifyThread(t, st.done ? '노드가 완료되어 스레드가 종료되었습니다' : '노드가 다시 열려 스레드도 다시 열렸습니다'); }
  NX.log(t, `상태를 '${st.name}'(으)로 변경했습니다`);
  NX.notifyThread(t, `#${t.id} 상태가 '${st.name}'(으)로 변경되었습니다`);
  return st.done ? [] : NX.reopenAncestors(t);
};
NX.newId = (pid) => `${NX.project(pid).key}-${NX.data.seq[pid]++}`;
NX.addChild = (parentId, title, assignee, desc) => {
  const p = NX.ticket(parentId), proj = NX.project(p.project);
  const t = NX.T(NX.newId(p.project), p.project, title, parentId, proj.statuses[0].id, assignee || NX.data.me, p.start, p.due, '보통', desc);
  t.order = NX.nextOrder();
  NX.data.tickets.push(t);
  NX.log(t, '노드를 생성했습니다');
  NX.log(p, `하위 노드 ${t.id}를 추가했습니다`);
  return { ticket: t, reopened: NX.reopenAncestors(t) };
};
NX.createTicket = (pid, title, assignee, desc) => {
  const t = NX.T(NX.newId(pid), pid, title, null, NX.project(pid).statuses[0].id, assignee || NX.data.me, null, null, '보통', desc);
  t.order = NX.nextOrder();
  NX.data.tickets.push(t);
  NX.log(t, '노드를 생성했습니다');
  return t;
};
// Todo: 노드 여러 개 연결(tickets[]), 기간(date ~ end). 같은 날 같은 제목의 미완료 Todo는 다시 만들지 않는다
NX.todoLinks = (t) => t.tickets || [];
NX.todoEnd = (t) => t.end || t.date;
NX.todoOn = (t, d) => d >= t.date && d <= NX.todoEnd(t);
NX.isRange = (t) => !!t.end && t.end > t.date;
NX.addTodo = (title, date, tickets, end) => {
  const links = [...new Set([].concat(tickets || []).filter((x) => x && NX.ticket(x)))];
  const dup = NX.data.todos.find((t) => !t.done && t.title === title && t.date === date);
  if (dup) {
    links.forEach((x) => { if (!dup.tickets.includes(x)) dup.tickets.push(x); });
    NX.ui.toast(`이미 있는 Todo입니다: ${NX.esc(title)}`, 'warn');
    return { todo: dup, dup: true };
  }
  const todo = { id: NX.uid('t'), title, date, end: end && end > date ? end : null, done: false, tickets: links };
  NX.data.todos.push(todo);
  return { todo, dup: false };
};
