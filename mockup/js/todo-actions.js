// 공용 Todo 동작 (React 전환 시 TodoQuickAdd · TodoContextMenu · useTodoActions 로 옮길 단위)
// Todo를 만드는 모든 입구(노드 우클릭, 노드 상세 버튼, 채팅 메시지, 캘린더 +)는 같은 입력창을 쓴다
NX.todo = {};
NX.ui.todoQuickAdd = ({ title = '', nodes = [], date = NX.d(0) } = {}) => NX.ui.modal('Todo 추가', `<label>할 일<input name="title" value="${NX.esc(title)}" placeholder="무엇을 할까요?"></label>
  <div class="row-2 even"><label>시작일<input type="date" name="from" value="${date}"></label><label>종료일 (비우면 하루)<input type="date" name="to"></label></div>
  <div class="qd">${[['오늘', 0], ['내일', 1], ['이번 주 금요일', (5 - NX.today.getDay() + 7) % 7]].map(([l, n]) => `<button type="button" class="fchip" data-act="qd" data-v="${NX.d(n)}" style="--c:#16a34a">${l}</button>`).join('')}</div>
  <label class="lbl">연결 노드 <span class="muted small">여러 개 선택 가능</span></label>${NX.ui.nodePicker('pick', nodes)}`, (m) => {
  const t = m.querySelector('[name=title]').value.trim(), from = m.querySelector('[name=from]').value, to = m.querySelector('[name=to]').value;
  if (!t || !from) { NX.ui.toast('할 일과 시작일을 입력하세요', 'warn'); return false; }
  if (to && to < from) { NX.ui.toast('종료일이 시작일보다 빠릅니다', 'warn'); return false; }
  NX.ui.todoAdded(NX.addTodo(t.replace(/#[A-Z]+-\d+/g, '').trim() || t, from, [...NX.ui.pickedNodes(m), ...NX.tagsIn(t)], to), from === NX.d(0) ? '오늘 Todo' : `${NX.fmt(from)} Todo`);
}, '추가');
NX.on('click', '[data-act=qd]', (e, el) => { el.closest('.modal').querySelector('[name=from]').value = el.dataset.v; });
// 밀린 할 일 → 오늘로 (기간 Todo는 길이를 유지한 채 시작일을 오늘로)
NX.todo.overdue = () => NX.data.todos.filter((t) => !t.done && NX.todoEnd(t) < NX.d(0));
NX.todo.moveTo = (t, d) => { const len = NX.isRange(t) ? NX.diffDays(t.date, t.end) : 0; t.date = d; t.end = len ? NX.addDays(d, len) : null; NX.motion.mark(t.id, 'drop'); };
NX.todo.moveOverdueToday = () => {
  const list = NX.todo.overdue();
  list.forEach((t) => NX.todo.moveTo(t, NX.d(0)));
  NX.ui.toast(`밀린 할 일 ${list.length}개를 오늘로 옮겼습니다`, 'ok'); NX.render();
};
NX.on('click', '[data-act=todo-overdue-today]', () => NX.todo.moveOverdueToday());
// 공용 버튼: 밀린 할 일을 오늘로 (캘린더 일정 패널, 홈 오늘 할 일 카드)
NX.ui.overdueBtn = () => { const n = NX.todo.overdue().length; return n ? `<button class="btn sm overdue-btn" data-act="todo-overdue-today">${NX.icon('calendar', 12)}밀린 ${n}개 오늘로</button>` : ''; };
// Todo 우클릭 메뉴 (모든 화면 공통): data-todo="TodoID"
NX.todo.menu = (e, t) => NX.ctx.open(e, [
  { icon: 'expand', label: 'Todo 상세', run: () => NX.peek.open(t.id, 'todo') },
  { icon: t.done ? 'zap' : 'check', label: t.done ? '미완료로 되돌리기' : '완료', run: () => { t.done = !t.done; if (t.done) NX.motion.mark(t.id, 'done-pop'); NX.render(); } },
  '-',
  { icon: 'calendar', label: '오늘로 옮기기', run: () => { NX.todo.moveTo(t, NX.d(0)); NX.render(); } },
  { icon: 'arrowR', label: '내일로 미루기', run: () => { NX.todo.moveTo(t, NX.addDays(NX.d(0), 1)); NX.render(); } },
  { icon: 'link', label: '연결 노드 편집…', run: () => NX.todo.links(t) },
  '-',
  { icon: 'trash', label: '삭제', danger: true, run: () => { NX.data.todos = NX.data.todos.filter((x) => x !== t); NX.ui.toast('Todo를 삭제했습니다'); NX.render(); } },
], NX.esc(t.title));
NX.todo.links = (t) => NX.ui.modal(`'${NX.esc(t.title)}' 연결 노드`, NX.ui.nodePicker('links', NX.todoLinks(t)), (m) => { t.tickets = NX.ui.pickedNodes(m); NX.ui.toast(`노드 ${t.tickets.length}개를 연결했습니다`, 'ok'); }, '저장');
NX.on('contextmenu', '[data-todo]', (e, el) => { const t = NX.data.todos.find((x) => x.id === el.dataset.todo); if (t) NX.todo.menu(e, t); });
