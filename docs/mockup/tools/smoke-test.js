// 목업 스모크 테스트: 가짜 DOM에서 모든 화면을 렌더링하고 핵심 규칙을 확인한다. 실행: node mockup/tools/smoke-test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const scripts = [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
const el = () => ({ innerHTML: '', textContent: '', style: {}, value: '', classList: { add() {}, remove() {}, toggle() {}, contains: () => true },
  focus() {}, setSelectionRange() {}, appendChild() {}, querySelector: () => null, querySelectorAll: () => [], scrollTop: 0, scrollHeight: 0, offsetWidth: 0 });
const nodes = {};
const document = { addEventListener() {}, querySelector: (s) => nodes[s] || (nodes[s] = el()), querySelectorAll: () => [], createElement: el };
const ctx = { document, location: { hash: '#/dashboard' }, setTimeout: () => 0, console };
ctx.window = ctx; ctx.addEventListener = () => {};
vm.createContext(ctx);
scripts.forEach((s) => vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s }));
const NX = ctx.NX;
let fail = 0;
const run = (label, fn) => { try { fn(); console.log('ok   ', label); } catch (e) { fail++; console.log('FAIL ', label, e.stack); } };
const go = (r) => { ctx.location.hash = `#/${r}`; NX.render(); if (!nodes['#app'].innerHTML) throw new Error('empty render'); };
['login', 'dashboard', 'chat', 'chat/c2', 'chat/th-NX-103', 'ticket/NX-101', 'ticket/NX-130', 'kanban', 'calendar', 'schedule', 'projects', 'notifications']
  .forEach((r) => run(`render ${r}`, () => go(r)));
run('calendar day/week/month', () => ['day', 'week', 'month'].forEach((v) => { NX.state.cal.view = v; go('calendar'); }));
run('kanban all mode', () => { NX.state.kanban.mode = 'all'; go('kanban'); NX.state.kanban.mode = 'root'; });
run('sprint tab', () => { NX.state.sch.tab = 'sprint'; go('schedule'); NX.state.sch.tab = 'gantt'; });
run('project switch', () => { NX.state.project = 'p2'; ['chat', 'kanban', 'schedule', 'calendar'].forEach(go); NX.state.project = 'p1'; });
run('richText', () => { const h = NX.ui.richText('#NX-104 @김민준'); if (!h.includes('tchip') || !h.includes('mention me')) throw new Error(h); });
run('context menu items', () => {
  if (!NX.menuItems('#', 'NX-10').length || !NX.menuItems('@', '이').length || NX.menuItems('/', '').length !== 4) throw new Error('menu');
});
run('progress rollup', () => { if (typeof NX.progress('NX-101') !== 'number') throw new Error('no progress'); });
run('reopen on addChild (GitHub style)', () => {
  const ids = NX.addChild('NX-131', '추가 하위').reopened.map((t) => t.id);
  if (!ids.includes('NX-130') || !ids.includes('NX-131')) throw new Error(ids.join());
});
run('sprint follows start date, children move together', () => {
  const t = NX.ticket('NX-120'), s3 = NX.data.sprints.find((s) => s.id === 's3');
  NX.shiftTicket(t, NX.diffDays(t.start, s3.start));
  if (NX.sprintOf(t).id !== 's3' || NX.ticket('NX-121').start !== s3.start) throw new Error('shift failed');
});
run('render after mutations', () => ['ticket/NX-130', 'kanban', 'schedule'].forEach(go));
run('calendar lanes do not overlap', () => {
  const { items } = NX.calLanes(NX.weekStart(NX.d(0)));
  items.forEach((a) => items.forEach((b) => { if (a !== b && a.lane === b.lane && a.c0 <= b.c1 && b.c0 <= a.c1) throw new Error(`${a.t.id}/${b.t.id}`); }));
  if (!items.length) throw new Error('no bars this week');
});
run('no emoji icons left in views', () => {
  const html = ['dashboard', 'chat', 'kanban', 'calendar', 'schedule', 'notifications'].map((r) => { go(r); return nodes['#app'].innerHTML; }).join('');
  const m = html.match(/[\u{1F300}-\u{1FAFF}\u2611\u23CE\u25B8\u25BE\u2699]/gu);
  if (m) throw new Error(`found: ${[...new Set(m)].map((c) => `U+${c.codePointAt(0).toString(16)}`).join(' ')}`);
});
run('markdown render is escaped and formatted', () => {
  const h = NX.md('**굵게** *기울임* `x<y` ~~취소~~\n- 하나\n- 둘\n```js\na<b\n```\n<script>');
  ['<strong>굵게</strong>', '<em>기울임</em>', 'x&lt;y', '<del>', '<ul class="md-list">', 'md-pre', '&lt;script&gt;'].forEach((s) => { if (!h.includes(s)) throw new Error(`missing ${s}`); });
  if (h.includes('<script>')) throw new Error('XSS');
});
run('reply shows original author/snippet and right-aligned mine', () => {
  NX.state.project = 'p1'; go('chat/c2');
  const h = nodes['#app'].innerHTML;
  if (!h.includes('reply-ref') || !h.includes('msg mine')) throw new Error('no reply-ref or mine bubble');
});
run('peek ticket + todo render', () => {
  NX.peek.open('NX-104'); if (!nodes['#peek-root'].innerHTML.includes('pk-row cur')) throw new Error('no lineage');
  NX.peek.open('t1', 'todo'); if (!nodes['#peek-root'].innerHTML.includes('todo-big')) throw new Error('no todo peek');
  NX.peek.id = null;
});
run('kanban swimlanes + filters', () => {
  const k = NX.state.kanban;
  k.group = 'assignee'; go('kanban'); if (!nodes['#app'].innerHTML.includes('lane-h')) throw new Error('no lanes');
  k.group = 'family'; go('kanban'); if (!nodes['#app'].innerHTML.includes('fam-tag')) throw new Error('no family tag');
  k.f.prio = '높음'; k.f.who = ['u2']; go('kanban');
  k.group = 'none'; k.mode = 'root'; k.f = { who: [], prio: '', due: '', sprint: '', root: '', q: '' }; go('kanban');
});
run('home: project list left + summary right', () => {
  go('dashboard'); const h = nodes['#app'].innerHTML;
  if (!h.includes('home-proj') || !h.includes('home-main') || !h.includes('proj-hero')) throw new Error('layout');
});
run('unified chat list: personal vs project tiers + scope', () => {
  go('chat/dm-u2'); let h = nodes['#app'].innerHTML;
  ['개인 대화', '프로젝트 대화', '사내 포털 개편', 'Nexus 플랫폼', 'scope-sel'].forEach((s) => { if (!h.includes(s)) throw new Error(`missing ${s}`); });
  if (h.includes('ch-item ticket')) throw new Error('threads should not be rooms in the list');
  NX.state.chat.scope = 'people'; go('chat/dm-u2'); h = nodes['#app'].innerHTML;
  if (h.includes('kind-proj')) throw new Error('people scope shows project sections');
  NX.state.chat.scope = 'all'; go('chat/g-lead');
});
run('thread opens as side panel next to channel', () => {
  go('chat/th-NX-103'); const h = nodes['#app'].innerHTML;
  if (!h.includes('ch-thread') || !h.includes('msgs')) throw new Error('no thread panel');
  if (NX.state.chat.channel.startsWith('th-')) throw new Error('thread became the room');
  const t = NX.ticket('NX-103'), done = NX.project('p1').statuses.find((s) => s.done).id;
  NX.setStatus(t, done); if (!NX.threadFor('NX-103').closed) throw new Error('not auto-closed on done');
  NX.setStatus(t, 'review'); if (NX.threadFor('NX-103').closed) throw new Error('not reopened');
  NX.state.chat.thread = null;
});
run('room leave + undo, members', () => {
  const c = NX.data.channels.find((x) => x.id === 'g-lunch');
  NX.state.chat.channel = 'g-lunch'; NX.roomLeave(c);
  if (NX.myChannels().includes(c)) throw new Error('still in room');
  c.members.push(NX.data.me); NX.roomMembers(c);
  if (!nodes['#modal-root'].innerHTML.includes('mem-row')) throw new Error('no member list');
});
run('kanban drop + sprint drop functions', () => {
  const t = NX.ticket('NX-105');
  NX.kbDrop(t, { dataset: { drop: 'doing', lane: '' } }); if (t.status !== 'doing') throw new Error('kb drop');
  NX.spDrop(t, { dataset: { sdrop: 's3' } }); if (NX.sprintOf(t).id !== 's3') throw new Error('sprint drop');
});
run('gantt range presets + custom', () => {
  NX.state.sch.tab = 'gantt';
  ['2w', '6w', '3m', 'all'].forEach((r) => { NX.state.sch.range = r; go('schedule'); if (!nodes['#app'].innerHTML.includes('g-toolbar')) throw new Error(r); });
  Object.assign(NX.state.sch, { range: 'custom', from: NX.d(-5), to: NX.d(5) }); go('schedule');
  if (NX.G.days !== 11) throw new Error(`days ${NX.G.days}`);
  NX.state.sch.range = '6w';
});
run('markdown mode composer + heading', () => {
  NX.state.chat.md = true; NX.state.chat.draft = '## 제목\n- a'; go('chat/c1');
  if (!nodes['#app'].innerHTML.includes('md-live')) throw new Error('no live preview');
  if (!NX.md('## 제목').includes('md-h2')) throw new Error('no heading');
  NX.state.chat.md = false; NX.state.chat.draft = '';
});
run('node create modal has markdown description', () => { NX.ui.openCreateTicket('x'); if (!nodes['#modal-root'].innerHTML.includes('md-ed')) throw new Error('no editor'); });
run('gantt reorder + reparent', () => {
  NX.state.project = 'p1';
  const r1 = NX.moveNode('NX-106', 'NX-102', false);
  if (!r1 || r1.reparent || NX.children('NX-101')[0].id !== 'NX-106') throw new Error('reorder failed');
  const r2 = NX.moveNode('NX-113', 'NX-121', true);
  if (!r2 || !r2.reparent || NX.ticket('NX-113').parent !== 'NX-120') throw new Error('reparent failed');
  if (NX.moveNode('NX-101', 'NX-104', true)) throw new Error('allowed move into own descendant');
  NX.state.open['NX-120'] = true; go('schedule');
  if (!nodes['#app'].innerHTML.includes('g-group')) throw new Error('no group box');
});
run('calendar expand week instead of day view', () => {
  const ws = NX.weekStart(NX.d(0)); NX.state.cal.view = 'month'; NX.state.cal.expanded[ws] = true; go('calendar');
  if (!nodes['#app'].innerHTML.includes('cweek m open')) throw new Error('not expanded');
});
run('notifications inbox paged + settings separate', () => {
  go('notifications'); let h = nodes['#app'].innerHTML;
  if (!h.includes('noti-day') || !h.includes('noti-more') || h.includes('switch')) throw new Error('inbox wrong');
  go('notifications/settings'); h = nodes['#app'].innerHTML;
  if (!h.includes('switch') || h.includes('noti-day')) throw new Error('settings wrong');
});
run('home: favorites section first', () => {
  go('dashboard'); const h = nodes['#app'].innerHTML;
  if (!(h.indexOf('즐겨찾기') < h.indexOf('활동순'))) throw new Error('favorites not first');
  if (h.indexOf('pin-btn on') > h.indexOf('pin-btn "')) throw new Error('pinned project not first');
});
run('kanban pinned family focus', () => { const k = NX.state.kanban; k.mode = 'all'; k.focus = 'NX-101'; go('kanban'); if (!nodes['#app'].innerHTML.includes('focus-chip')) throw new Error('no focus'); k.focus = null; k.mode = 'root'; });
run('UI says 노드, not 티켓', () => {
  const h = ['dashboard', 'chat', 'kanban', 'calendar', 'schedule', 'ticket/NX-101', 'projects', 'notifications'].map((r) => { go(r); return nodes['#app'].innerHTML; }).join('');
  const m = h.match(/.{0,20}티켓.{0,10}/); if (m) throw new Error(m[0]);
});
run('todo: no duplicates, multiple nodes, date range', () => {
  const n = NX.data.todos.length;
  const a = NX.addTodo('중복 테스트', NX.d(0), ['NX-104']), b = NX.addTodo('중복 테스트', NX.d(0), ['NX-105']);
  if (!b.dup || NX.data.todos.length !== n + 1) throw new Error('duplicate added');
  if (a.todo.tickets.join() !== 'NX-104,NX-105') throw new Error('links not merged');
  const r = NX.addTodo('기간 Todo', NX.d(1), [], NX.d(3));
  if (!NX.isRange(r.todo) || !NX.todoOn(r.todo, NX.d(2)) || NX.todoOn(r.todo, NX.d(4))) throw new Error('range');
  NX.state.cal.view = 'month'; go('calendar'); if (!nodes['#app'].innerHTML.includes('todo-bar')) throw new Error('range todo bar');
  NX.peek.open(r.todo.id, 'todo'); if (!nodes['#peek-root'].innerHTML.includes('todo-links')) throw new Error('peek links'); NX.peek.id = null;
});
run('thread family scope (parent + child conversations)', () => {
  NX.state.chat.thScope = 'family'; go('chat/th-NX-103'); const h = nodes['#app'].innerHTML;
  if (!h.includes('th-fam') || !h.includes('th-origin')) throw new Error('no family view');
  NX.state.chat.thScope = 'node'; NX.state.chat.thread = null;
});
run('node period edit keeps start <= due', () => {
  const t = NX.ticket('NX-121'); NX.setPeriod(t, NX.d(10), NX.d(5));
  if (t.due !== t.start) throw new Error('not corrected');
  NX.peek.open('NX-121'); if (!nodes['#peek-root'].innerHTML.includes('tk-period')) throw new Error('peek no period'); NX.peek.id = null;
});
run('project invite / remove syncs channels', () => {
  NX.state.project = 'p2'; const p = NX.project('p2');
  NX.projSetMember(p, 'u2', true); if (!NX.data.channels.find((c) => c.id === 'c4').members.includes('u2')) throw new Error('channel not synced');
  NX.projSetMember(p, 'u2', false); if (p.members.includes('u2')) throw new Error('not removed');
  go('projects'); if (!nodes['#app'].innerHTML.includes('proj-invite')) throw new Error('no invite button');
  NX.state.project = 'p1';
});
run('sprint board has family wrap + lines code safe', () => {
  NX.state.kanban.mode = 'all'; NX.state.sch.tab = 'sprint'; go('schedule');
  if (!nodes['#app'].innerHTML.includes('board-wrap')) throw new Error('no wrap');
  NX.state.kanban.mode = 'root'; NX.state.sch.tab = 'gantt';
});
run('sidebar collapse', () => {
  NX.state.navCollapsed = true; go('dashboard'); if (!nodes['#app'].innerHTML.includes('nav-collapsed')) throw new Error('not collapsed');
  NX.state.navCollapsed = false;
});
run('threads inbox lists my threads with unread', () => {
  NX.threadFor('NX-112').unread = 2; go('chat/threads'); const h = nodes['#app'].innerHTML;
  if (!h.includes('th-inbox') || !h.includes('thi unread')) throw new Error('inbox');
  if (!h.includes('스레드 모아보기')) throw new Error('list entry');
});
run('calendar hide done nodes', () => {
  NX.state.cal.hideDone = true; if (NX.calTickets().some(NX.isDone)) throw new Error('done shown');
  NX.state.cal.hideDone = false; go('calendar'); if (!nodes['#app'].innerHTML.includes('data-act="vgrip"')) throw new Error('no grip');
});
run('kanban focus kept in root mode', () => {
  const k = NX.state.kanban; k.mode = 'root'; k.focus = 'NX-110'; go('kanban'); const h = nodes['#app'].innerHTML;
  if (!h.includes('board-wrap fam-hl') && !h.includes('board-wrap  fam-hl') && !h.includes('fam-hl')) throw new Error('no hl');
  if (!h.includes('fam-goto') || !h.includes('pin-mini on')) throw new Error('no goto/pin');
  k.focus = null;
});
run('gantt: sibling + wrap node ops, full width', () => {
  const t = NX.ticket('NX-122'), s = NX.addChild('NX-120', '형제').ticket;
  NX.gOps.sibling(s, t, false); const kids = NX.children('NX-120').map((x) => x.id);
  if (kids.indexOf(s.id) !== kids.indexOf('NX-122') - 1) throw new Error('sibling order');
  const w = NX.addChild('NX-120', '묶음').ticket; NX.gOps.wrap(w, t);
  if (t.parent !== w.id || w.parent !== 'NX-120' || !w.start) throw new Error('wrap');
  NX.state.sch.range = '2w'; go('schedule'); if (NX.G.W < 40) throw new Error(`2w should be wide, got ${NX.G.W}`);
  NX.state.sch.range = '6w';
});
run('self chat exists and has no member/invite actions', () => {
  go('chat/self'); const h = nodes['#app'].innerHTML;
  if (!h.includes('나와의 대화') || !h.includes('me-badge')) throw new Error('no self chat');
});
run('threads grouped by project + per-project inbox + open room', () => {
  NX.threadFor('NX-112').unread = 1; go('chat/threads'); let h = nodes['#app'].innerHTML;
  if (!h.includes('thi-proj') || !h.includes('threads-p')) throw new Error('no project grouping');
  go('chat/threads-p1'); h = nodes['#app'].innerHTML; if (!h.includes('Nexus 플랫폼 스레드')) throw new Error('project inbox');
  const r = NX.nodeRoom('NX-104'); if (!r.ch || !r.msg) throw new Error('room lookup');
});
run('chat/thread splitter + calendar splitter share one component', () => {
  NX.state.chat.thread = 'NX-103'; go('chat/c1'); const h = nodes['#app'].innerHTML;
  if (!h.includes('data-key="thW"') || !h.includes('--thW')) throw new Error('no chat splitter');
  NX.state.chat.thread = null;
});
run('data-node / data-todo markers on every view', () => {
  NX.state.kanban.mode = 'all';
  [['kanban', 'data-node'], ['schedule', 'data-node'], ['calendar', 'data-node'], ['calendar', 'data-todo'], ['dashboard', 'data-node'], ['ticket/NX-101', 'data-node']].forEach(([r, a]) => {
    go(r); if (!nodes['#app'].innerHTML.includes(a)) throw new Error(`${r} missing ${a}`);
  });
  NX.state.kanban.mode = 'root';
});
run('todo quick add (shared) + overdue to today', () => {
  NX.ui.todoQuickAdd({ title: 'x', nodes: ['NX-104'] }); const h = nodes['#modal-root'].innerHTML;
  if (!h.includes('npick-i on') || !h.includes('data-act="qd"')) throw new Error('quick add');
  if (!NX.todo.overdue().length) throw new Error('sample overdue missing');
  NX.todo.moveOverdueToday(); if (NX.todo.overdue().length) throw new Error('not moved');
});
run('sprint delete: move to next keeps nodes, sprint removed', () => {
  const sp = NX.data.sprints.find((s) => s.id === 's2'), nodesIn = NX.sprintNodes(sp).length;
  NX.sprintDelete(sp); if (!nodes['#modal-root'].innerHTML.includes(`${nodesIn}개`)) throw new Error('modal count');
  NX.data.sprints = NX.data.sprints.filter((x) => x !== sp);
  NX.state.sch.tab = 'sprint'; go('schedule'); if (nodes['#app'].innerHTML.includes('data-sprint="s2"')) throw new Error('still shown');
  NX.state.sch.tab = 'gantt';
});
run('kanban sticky header', () => { go('kanban'); if (!nodes['#app'].innerHTML.includes('sticky-head')) throw new Error('no sticky'); });
run('thread window opens in place (no jump to chat), moves to side panel in chat', () => {
  go('kanban'); NX.openThread('NX-104');
  if (NX.state.route !== 'kanban') throw new Error('navigated away');
  const h = nodes['#thwin-root'].innerHTML; if (!h.includes('thwin') || !h.includes('data-tid="NX-104"') || !h.includes('thwin-close')) throw new Error('no window');
  NX.mini.minimize(); if (!nodes['#thwin-root'].innerHTML.includes('thwin-bar')) throw new Error('minimize');
  NX.mini.open('thread', 'NX-104');
  go('chat/c1'); if (NX.state.chat.thread !== 'NX-104' || NX.thWin.id) throw new Error('not moved to side panel');
  NX.state.chat.thread = null;
});
run('hover hints describe actions', () => {
  const el = (cls, data) => ({ dataset: data, classList: { contains: (c) => cls.includes(c) } });
  const k = NX.tip.hintFor(el(['kcard'], { node: 'NX-101' })); if (!k.keys.some(([a]) => a === '우클릭') || !k.keys.some(([a]) => a === '끌기')) throw new Error('kcard hint');
  const g = NX.tip.hintFor(el(['g-bar'], { node: 'NX-101' })); if (!g.keys.some(([a]) => a === '더블클릭')) throw new Error('bar hint');
  const b = NX.tip.hintFor(el([], { tip: '채팅방에서 보기|설명' })); if (b.title !== '채팅방에서 보기' || b.desc !== '설명') throw new Error('button hint');
});
run('todo row is two-line (title + meta)', () => {
  const h = NX.ui.todoRow(NX.data.todos.find((t) => t.tickets.length > 1));
  if (!h.includes('todo-title') || !h.includes('todo-meta')) throw new Error('layout');
});
run('mini windows: room + thread, one open, rest docked', () => {
  go('kanban'); NX.openRoomMini('c2'); NX.openThread('NX-104'); NX.openRoomMini('self');
  const h = nodes['#thwin-root'].innerHTML;
  if (!h.includes('mini-room') || !h.includes('mini-dock') || (h.match(/class="thwin-bar"/g) || []).length !== 2) throw new Error('dock');
  const n = NX.data.messages.length; NX.postMessage('작은 창에서 보냄', [], null, 'self');
  if (NX.data.messages.length !== n + 1 || NX.data.messages[n].channel !== 'self') throw new Error('send to room');
  NX.mini.wins = []; NX.mini.active = null;
});
run('spotlight: scopes, results, per-item actions', () => {
  NX.spot.show('#NX-10'); let it = NX.spot.items;
  if (!it.length || !it[0].actions.some((a) => a.label.includes('스레드'))) throw new Error('node scope');
  NX.spot.q = '@이서연'; NX.spot.update(); it = NX.spot.items;
  if (!it.length || !it[0].actions.some((a) => a.label.includes('작은 창'))) throw new Error('room scope');
  NX.spot.q = '$컨텍스트'; NX.spot.update(); if (!NX.spot.items.length) throw new Error('message scope');
  NX.spot.q = '!리뷰'; NX.spot.update(); if (!NX.spot.items.length) throw new Error('todo scope');
  NX.spot.q = '>칸반'; NX.spot.update(); if (!NX.spot.items.length) throw new Error('command scope');
  NX.spot.q = '채팅'; NX.spot.update(); if (new Set(NX.spot.search('', '채팅').map((g) => g.label)).size < 2) throw new Error('mixed');
  const before = NX.data.channels.length; NX.spot.q = '@'; NX.spot.update();
  if (NX.data.channels.length !== before) throw new Error('search must not create rooms');
  NX.spot.close();
});
run('gantt highlights my nodes', () => {
  NX.state.sch.tab = 'gantt'; NX.state.sch.mine = 'only'; go('schedule'); const h = nodes['#app'].innerHTML;
  if (!h.includes('g-bar  mine') && !h.includes('mine" data-bar') && !h.includes(' mine"')) throw new Error('no mine class');
  if (!h.includes('mine-only')) throw new Error('only mode');
  NX.state.sch.mine = 'mark';
});
run('re-render on same view restores scroll (pin does not jump to top)', () => {
  go('kanban'); const c = nodes['.content'];
  c.scrollTop = 640;
  const orig = document.querySelector; let reset = false;
  document.querySelector = (s) => { const el = orig(s); if (s === '#app' && !reset) { reset = true; c.scrollTop = 0; } return el; };   // innerHTML 교체로 스크롤이 0이 되는 상황 흉내
  NX.state.kanban.focus = 'NX-110'; NX.render();
  document.querySelector = orig; NX.state.kanban.focus = null;
  if (c.scrollTop !== 640) throw new Error(`scrollTop ${c.scrollTop}`);
});
run('self chat messages are not glued together', () => {
  go('chat/self'); const h = nodes['#app'].innerHTML;
  if ((h.match(/class="msg mine cont/g) || []).length) throw new Error('self messages collapsed');
});
run('mini window geometry: drag/resize clamp + style', () => {
  const g = NX.mini.clamp({ left: -50, top: 9999, w: 100, h: 100 });
  if (g.w < 320 || g.h < 280 || g.left < 8) throw new Error('clamp');
  NX.mini.geo = { left: 100, top: 80, w: 420, h: 500 };
  go('kanban'); NX.openRoomMini('c1');
  const h = nodes['#thwin-root'].innerHTML; if (!h.includes('left:100px') || !h.includes('data-rz="se"')) throw new Error('geo not applied');
  NX.mini.geo = null; NX.mini.wins = []; NX.mini.active = null;
});
run('brand renamed', () => { go('dashboard'); if (!nodes['#app'].innerHTML.includes('Canvas')) throw new Error('no Nexus Canvas'); });
console.log(fail ? `${fail} FAILED` : 'ALL PASSED');
process.exitCode = fail ? 1 : 0;
