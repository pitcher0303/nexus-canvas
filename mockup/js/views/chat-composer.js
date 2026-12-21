// 입력창 컨텍스트 메뉴 (Kiro 방식): # 노드 · @ 멤버 · / 명령
NX.cmds = [
  { key: 'ticket', icon: 'ticket', name: '/노드', label: '입력한 내용으로 노드 생성' },
  { key: 'todo', icon: 'todo', name: '/todo', label: '입력한 내용을 오늘 Todo로 추가' },
  { key: 'thread', icon: 'thread', name: '/스레드', label: '노드 전용 스레드 열기' },
  { key: 'file', icon: 'clip', name: '/첨부', label: '파일 첨부' },
];
NX.menu = { open: false, items: [], idx: 0, start: 0, q: '' };
NX.menuItems = (type, q) => {
  const lq = q.toLowerCase();
  if (type === '#') {
    const ts = NX.treeOrder().filter((t) => t.id.toLowerCase().includes(lq) || t.title.toLowerCase().includes(lq)).slice(0, 7);
    return [...ts.map((t) => ({ value: `#${t.id} `, html: `<b class="tid">${t.id}</b><span class="grow ellipsis">${NX.esc(t.title)}</span>${NX.ui.statusBadge(t)}` })),
      { action: 'new-ticket', html: `<span class="plus">${NX.icon('plus', 13)}</span> 새 노드 만들기${q ? ` <b>'${NX.esc(q)}'</b>` : ''}` }];
  }
  if (type === '@') {
    return NX.project().members.map(NX.user).filter((u) => u.name.includes(q))
      .map((u) => ({ value: `@${u.name} `, html: `${NX.ui.avatar(u.id, 20)} ${u.name} <span class="muted small">${u.role}</span>` }));
  }
  return NX.cmds.filter((c) => c.key.includes(lq) || c.name.includes(q) || c.label.includes(q))
    .map((c) => ({ action: c.key, html: `<span class="cmd-ic">${NX.icon(c.icon, 14)}</span><b>${c.name}</b><span class="muted">${c.label}</span>` }));
};
NX.menuClose = () => { NX.menu.open = false; const b = NX.$('#ctx-menu'); if (b) b.classList.add('hidden'); };
NX.menuShow = (ta) => {
  const before = ta.value.slice(0, ta.selectionStart);
  const m = before.match(/(^|\s)([#@/])([^\s#@/]*)$/);
  if (!m) return NX.menuClose();
  const items = NX.menuItems(m[2], m[3]);
  Object.assign(NX.menu, { open: items.length > 0, items, idx: 0, q: m[3], start: before.length - m[3].length - 1 });
  const box = NX.$('#ctx-menu');
  const head = { '#': ['hash', '노드'], '@': ['at', '멤버'], '/': ['cmd', '명령'] }[m[2]];
  const wasHidden = box.classList.contains('hidden');
  box.innerHTML = `<div class="ctx-head"><span>${NX.icon(head[0], 13)}${head[1]}</span><span><kbd>↑↓</kbd> 이동 <kbd>Enter</kbd> 선택 <kbd>Esc</kbd> 닫기</span></div>` +
    items.map((it, i) => `<div class="ctx-item ${i === 0 ? 'on' : ''}" data-act="ctx-pick" data-i="${i}">${it.html}</div>`).join('');
  box.classList.toggle('hidden', !NX.menu.open);
  if (wasHidden && NX.menu.open) NX.motion.pop(box);
};
NX.menuPick = (i) => {
  const ta = NX.$('#composer'), it = NX.menu.items[i], mn = NX.menu, st = NX.state.chat;
  const end = ta.selectionStart, head = ta.value.slice(0, mn.start), tail = ta.value.slice(end);
  NX.menuClose();
  if (it.action) {
    ta.value = (head + tail).replace(/\s+$/, ' ').trimStart();   // 명령 토큰은 지운다
    st.draft = ta.value;
    return NX.runCmd(it.action, it.action === 'new-ticket' ? mn.q : ta.value.trim());
  }
  ta.value = head + it.value + tail;
  const pos = head.length + it.value.length;
  ta.setSelectionRange(pos, pos); ta.focus();
  st.draft = ta.value;
};
NX.runCmd = (key, text) => {
  const st = NX.state.chat;
  if (key === 'new-ticket') return NX.ui.openCreateTicket(text, (t) => { st.draft = `${st.draft.trimEnd()} #${t.id} `.trimStart(); });
  if (key === 'ticket') return NX.ui.openCreateTicket(text, (t) => { st.draft = ''; NX.postMessage(`새 노드를 만들었습니다 #${t.id}`); });
  if (key === 'file') return NX.$('[data-act=attach-file]').click();
  if (key === 'thread') return NX.ui.pickTicket('노드 스레드 열기', '', '열기', (tid) => { location.hash = `#/chat/${NX.threadFor(tid).id}`; });
  if (key === 'todo') {
    if (!text) return NX.ui.toast('/todo 뒤에 할 일 내용을 함께 입력하세요', 'warn');
    NX.addTodo(NX.stripTags(text), NX.d(0), NX.tagsIn(text)[0]);
    st.draft = '';
    NX.ui.toast('오늘 Todo에 추가되었습니다', 'ok', '#/calendar');
    NX.render();
  }
};
NX.send = () => {
  const st = NX.state.chat, text = (st.draft || '').trim();
  if (!text && !st.files.length) return;
  NX.postMessage(text, st.files, st.replyTo);
  st.draft = ''; st.files = []; st.replyTo = null;
  NX.render();
};
NX.on('input', '#composer', (e, ta) => { NX.state.chat.draft = ta.value; NX.menuShow(ta); });
NX.on('keydown', '#composer', (e) => {
  if (e.isComposing || e.keyCode === 229) return;   // 한글 조합 중 Enter 무시
  const mn = NX.menu;
  if (mn.open) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      mn.idx = (mn.idx + (e.key === 'ArrowDown' ? 1 : -1) + mn.items.length) % mn.items.length;
      NX.$$('.ctx-item').forEach((el, i) => el.classList.toggle('on', i === mn.idx));
      return;
    }
    if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); NX.menuPick(mn.idx); return; }
    if (e.key === 'Escape') { NX.menuClose(); return; }
  }
  if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'i')) { e.preventDefault(); NX.mdWrap(e.key === 'b' ? '**' : '*'); return; }
  if (e.key === 'Escape' && NX.state.chat.replyTo) { NX.state.chat.replyTo = null; NX.render(); return; }
  // 일반 모드: Enter 전송 / 마크다운 모드: Enter 줄바꿈, Ctrl+Enter 전송
  if (e.key === 'Enter' && (NX.state.chat.md ? (e.ctrlKey || e.metaKey) : !e.shiftKey)) { e.preventDefault(); NX.send(); }
});
NX.on('input', '#composer', () => {
  const live = NX.$('#md-live'), v = NX.state.chat.draft;
  if (live) live.innerHTML = v.trim() ? NX.md(v) : '<span class="muted">여기에 전송될 모습이 보입니다</span>';
});
NX.on('click', '[data-act=md-mode]', () => { NX.state.chat.md = !NX.state.chat.md; NX.render(); });
NX.on('mousedown', '[data-act=ctx-pick]', (e, el) => { e.preventDefault(); NX.menuPick(+el.dataset.i); });
NX.on('click', '[data-act=send]', () => NX.send());
