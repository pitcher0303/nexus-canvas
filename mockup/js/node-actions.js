// 공용 노드 동작 (React 전환 시 NodeContextMenu · NodePeriodDialog · useNodeActions 로 옮길 단위)
// 어느 화면이든 data-node="노드ID"가 붙은 요소를 우클릭하면 같은 메뉴가 뜬다:
// 칸반·스프린트 카드와 하위 행, 간트 막대·행, 캘린더 막대, 노드 칩, 미리보기·상세의 트리, 홈 목록, 채팅 오른쪽 목록
NX.node = {};
NX.node.inherit = (n, t) => { if (!n.start && t && t.start) { n.start = t.start; n.due = t.due; } };
NX.node.ops = {
  sibling: (n, t, after) => { NX.moveNode(n.id, t.id, after); NX.node.inherit(n, t); },
  wrap: (n, t) => { NX.moveNode(n.id, t.id, false); t.parent = n.id; NX.node.inherit(n, t); NX.log(t, `새 상위 노드 ${n.id} 아래로 묶였습니다`); NX.state.open[n.id] = true; },
};
const fresh = (n) => { NX.motion.mark(n.id); NX.motion.mark(`row-${n.id}`, 'fresh'); };
NX.node.add = {
  child: (t) => NX.ui.openCreateTicket('', (n) => { NX.state.open[t.id] = true; fresh(n); }, t.id),
  sibling: (t, after) => NX.ui.openCreateTicket('', (n) => { NX.node.ops.sibling(n, t, after); fresh(n); }, t.parent || ''),
  wrap: (t) => NX.ui.openCreateTicket(`${t.title} 묶음`, (n) => { NX.node.ops.wrap(n, t); fresh(n); }, t.parent || ''),
  root: (date) => NX.ui.openCreateTicket('', (n) => { if (date) { n.start = date; n.due = NX.addDays(date, 4); } fresh(n); }, ''),
};
NX.node.periodModal = (t) => NX.ui.modal(`${t.id} 기간 편집`, `<div class="row-2 even"><label>시작일<input type="date" name="s" value="${t.start || ''}"></label><label>마감일<input type="date" name="d" value="${t.due || ''}"></label></div>
  <label class="chk"><input type="checkbox" class="cb sm" name="kids" ${NX.children(t.id).length ? 'checked' : 'disabled'}>하위 노드도 같은 만큼 함께 이동</label>
  <p class="muted small">시작일이 다른 스프린트 구간으로 넘어가면 소속 스프린트도 바뀝니다.</p>`, (m) => {
  const s = m.querySelector('[name=s]').value, d = m.querySelector('[name=d]').value;
  if (m.querySelector('[name=kids]').checked && t.start && s && s !== t.start) {
    const delta = NX.diffDays(t.start, s);
    NX.descendants(t.id).filter((x) => x.start).forEach((x) => { x.start = NX.addDays(x.start, delta); x.due = NX.addDays(x.due, delta); });
  }
  NX.setPeriod(t, s, d);
}, '저장');
// 예전 이름 유지 (간트 코드·테스트에서 사용)
NX.gInherit = NX.node.inherit; NX.gOps = NX.node.ops; NX.gNew = NX.node.add; NX.gPeriodModal = NX.node.periodModal;
// 노드 우클릭 메뉴 (모든 화면 공통). 화면별로 다른 점은 opts로만 조절
NX.node.menu = (e, t) => {
  const p = NX.project(t.project), done = NX.isDone(t), k = NX.state.kanban, root = NX.rootOf(t);
  const doneId = (p.statuses.find((s) => s.done) || p.statuses[p.statuses.length - 1]).id;
  NX.ctx.open(e, [
    { icon: 'expand', label: '노드 상세', run: () => NX.peek.open(t.id) },
    { icon: 'thread', label: '노드 스레드 열기', run: () => { location.hash = `#/chat/${NX.threadFor(t.id).id}`; } },
    { icon: 'todo', label: 'Todo로 추가…', run: () => NX.ui.todoQuickAdd({ title: t.title, nodes: [t.id] }) },
    { icon: 'calendar', label: '기간 편집', run: () => NX.node.periodModal(t) },
    { icon: done ? 'zap' : 'check', label: done ? '다시 열기' : '완료로 표시', run: () => { NX.ui.toastReopen(NX.setStatus(t, done ? NX.reopenTo(p) : doneId)); NX.motion.mark(t.id, 'done-pop'); NX.render(); } },
    { icon: 'pin', label: k.focus === root.id ? '연결 강조 해제' : `${root.id} 가족 강조 고정`, run: () => { k.focus = k.focus === root.id ? null : root.id; NX.render(); } },
    '-',
    { icon: 'sub', label: '하위 노드 추가', run: () => NX.node.add.child(t) },
    { icon: 'plus', label: '위에 노드 추가 (같은 단계)', run: () => NX.node.add.sibling(t, false) },
    { icon: 'plus', label: '아래에 노드 추가 (같은 단계)', run: () => NX.node.add.sibling(t, true) },
    { icon: 'layers', label: '새 상위 노드로 묶기', run: () => NX.node.add.wrap(t) },
  ], `<b class="tid">${t.id}</b> ${NX.esc(t.title)}`);
};
NX.on('contextmenu', '[data-node]', (e, el) => { const t = NX.ticket(el.dataset.node); if (t) NX.node.menu(e, t); });
NX.on('click', '[data-act=node-more]', (e, el) => NX.node.menu(e, NX.ticket(el.dataset.id)));
NX.on('click', '[data-act=g-setdate]', (e, el) => NX.node.periodModal(NX.ticket(el.dataset.id)));
document.addEventListener('dblclick', (e) => { const b = e.target.closest && e.target.closest('[data-bar]'); if (b) NX.node.periodModal(NX.ticket(b.dataset.bar)); });
