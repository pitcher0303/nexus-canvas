// 스레드 창 (React 전환 시 <ThreadWindow>): 칸반·간트·캘린더 등 어디서든 화면 이동 없이 오른쪽 아래에 뜬다.
// 채팅 화면에서는 같은 내용을 채팅 옆 패널로 보여 준다. 채팅방으로 가려면 창의 [채팅방에서 보기]를 누른다
NX.thWin = { id: null, min: false };
NX.openThread = (tid) => {
  if (NX.state.route === 'chat') { Object.assign(NX.state.chat, { thread: tid, thFocus: true }); NX.render(); return; }
  NX.thWin.open(tid);
};
NX.thWin.open = (tid) => {
  const anim = NX.thWin.id !== tid;
  Object.assign(NX.thWin, { id: tid, min: false, focus: true });
  NX.thWin.render(anim);
};
NX.thWin.close = () => { NX.thWin.id = null; const r = NX.$('#thwin-root'); if (r) r.innerHTML = ''; };
NX.thWin.render = (anim) => {
  const root = NX.$('#thwin-root');
  if (!root) return;
  if (!NX.thWin.id || NX.state.route === 'chat' || NX.state.route === 'login') { root.innerHTML = ''; return; }
  const w = NX.thWin, t = NX.ticket(w.id), room = NX.nodeRoom(w.id).ch, th = NX.threadFor(w.id);
  const right = NX.peek.id ? (NX.state.peekW || 500) + 16 : 20;
  root.innerHTML = w.min
    ? `<button class="thwin-bar" data-act="thwin-max" style="right:${right}px" title="스레드 창 다시 열기">${NX.icon('thread', 14)}<b class="tid">${t.id}</b><span class="ellipsis">${NX.esc(t.title)}</span>
        <span class="muted small">답글 ${NX.thMsgs(t.id).length}</span>${th.unread ? `<span class="cnt">${th.unread}</span>` : ''}${NX.icon('chevD', 14, 'up')}</button>`
    : `<div class="thwin ${anim ? 'enter' : ''}" style="right:${right}px">${NX.views.chat.thread(w.id, room, { win: true })}</div>`;
  const m = root.querySelector('#th-msgs'); if (m) m.scrollTop = m.scrollHeight;
  if (w.focus || NX.state.chat.thFocus) { w.focus = false; NX.state.chat.thFocus = false; const ta = root.querySelector('#th-input'); if (ta) ta.focus(); }
};
NX.on('click', '[data-act=thwin-close]', () => NX.thWin.close());
NX.on('click', '[data-act=thwin-min]', () => { NX.thWin.min = true; NX.thWin.render(); });
NX.on('click', '[data-act=thwin-max]', () => { NX.thWin.min = false; NX.thWin.focus = true; NX.thWin.render(true); });
// 노드 상세·노드 화면의 [스레드] 버튼도 창으로 연다
NX.on('click', '[data-act=open-thread]', (e, el) => NX.openThread(el.dataset.id));
