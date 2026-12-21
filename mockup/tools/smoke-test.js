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
run('home project cards', () => { go('dashboard'); if (!nodes['#app'].innerHTML.includes('pcard')) throw new Error('no cards'); });
run('unified chat list: DM + group + all projects', () => {
  go('chat/dm-u2'); const h = nodes['#app'].innerHTML;
  ['1:1 대화', '그룹 대화', '사내 포털 개편', 'Nexus 플랫폼'].forEach((s) => { if (!h.includes(s)) throw new Error(`missing ${s}`); });
  go('chat/g-lead');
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
run('home: favorites first, limited, list view', () => {
  NX.state.home.view = 'list'; go('dashboard');
  if (!nodes['#app'].innerHTML.includes('class="prow')) throw new Error('no list view');
  NX.state.home.view = 'card'; go('dashboard');
  const h = nodes['#app'].innerHTML;
  if (!h.includes('home-all')) throw new Error('8 projects should show "more" after 6 cards');
  if (h.indexOf('pin-btn on') > h.indexOf('pin-btn ')) throw new Error('favorite project is not listed first');
});
run('kanban pinned family focus', () => { const k = NX.state.kanban; k.mode = 'all'; k.focus = 'NX-101'; go('kanban'); if (!nodes['#app'].innerHTML.includes('focus-chip')) throw new Error('no focus'); k.focus = null; k.mode = 'root'; });
run('UI says 노드, not 티켓', () => {
  const h = ['dashboard', 'chat', 'kanban', 'calendar', 'schedule', 'ticket/NX-101', 'projects', 'notifications'].map((r) => { go(r); return nodes['#app'].innerHTML; }).join('');
  const m = h.match(/.{0,20}티켓.{0,10}/); if (m) throw new Error(m[0]);
});
run('brand renamed', () => { go('dashboard'); if (!nodes['#app'].innerHTML.includes('Canvas')) throw new Error('no Nexus Canvas'); });
console.log(fail ? `${fail} FAILED` : 'ALL PASSED');
process.exitCode = fail ? 1 : 0;
