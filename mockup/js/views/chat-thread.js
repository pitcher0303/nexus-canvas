// 노드 스레드: 채널 옆 패널로 열린다. 노드 하나에 대한 대화만 모이고, 답글은 노드 활동 기록에 남는다
NX.views.chat.thread = (tid, ch) => {
  const t = NX.ticket(tid), th = NX.threadFor(tid), st = NX.state.chat;
  th.unread = 0;
  const msgs = NX.data.messages.filter((m) => m.channel === th.id);
  return `<aside class="ch-thread" data-flash="thread-${tid}">
    <div class="th-head"><span class="ch-ic">${NX.icon('thread', 15)}</span><div class="grow"><div class="th-kicker">노드 스레드${th.closed ? ' · <b>종료됨</b>' : ''}</div>
      <div class="ellipsis"><b class="tid">${t.id}</b> ${NX.esc(t.title)}</div></div>
      <button class="icon-btn" data-act="peek" data-id="${t.id}" title="노드 상세">${NX.icon('expand', 15)}</button>
      <button class="icon-btn" data-act="th-hide" title="스레드 패널 닫기">${NX.icon('x', 17)}</button></div>
    <div class="th-node">${NX.ui.statusBadge(t)}${NX.ui.avatar(t.assignee, 20)}${NX.ui.due(t)}<span class="grow"></span>
      <button class="btn sm ghost" data-act="th-resolve" data-id="${t.id}">${NX.icon(th.closed ? 'zap' : 'check', 13)}${th.closed ? '스레드 다시 열기' : '스레드 종료'}</button></div>
    <div class="th-msgs" id="th-msgs">${msgs.map(NX.views.chat.msg).join('') || NX.ui.empty('thread', '아직 답글이 없습니다. 이 노드에 대한 이야기를 시작하세요')}</div>
    ${th.closed ? `<div class="th-closed">${NX.icon('check', 14)}종료된 스레드입니다. 기록은 노드 활동에 남아 있습니다.<button class="link-btn" data-act="th-resolve" data-id="${t.id}">다시 열기</button></div>`
      : `<div class="th-compose"><textarea id="th-input" rows="2" placeholder="${t.id} 스레드에 답글 (Enter 전송)">${NX.esc(st.thDraft)}</textarea>
      <div class="th-tools"><label class="chk small"><input type="checkbox" class="cb sm" id="th-also" ${st.thAlso ? 'checked' : ''}>${ch.type === 'channel' ? `#${NX.esc(ch.name)}` : '현재 대화'}에도 보내기</label>
        <span class="grow"></span><button class="btn primary sm" data-act="th-send">${NX.icon('send', 13)}답글</button></div></div>`}
  </aside>`;
};
NX.thSend = () => {
  const ta = NX.$('#th-input'), st = NX.state.chat, text = ta ? ta.value.trim() : '';
  if (!text) return;
  const tid = st.thread, th = NX.threadFor(tid);
  const m = { id: NX.uid('m'), channel: th.id, user: NX.data.me, time: NX.now(), text, files: [], readBy: 0 };
  NX.data.messages.push(m); NX.linkMessage(tid, m, '스레드'); NX.motion.mark(m.id, 'fresh');
  st.thAlso = NX.$('#th-also').checked;
  if (st.thAlso) {   // 채널에도 보내기: 채널에는 "스레드에서" 표시와 함께 같은 내용이 올라간다
    const c = { id: NX.uid('m'), channel: st.channel, user: NX.data.me, time: NX.now(), text, files: [], readBy: 0, thread: tid };
    NX.data.messages.push(c); NX.motion.mark(c.id, 'fresh');
  }
  st.thDraft = ''; st.thFocus = true;
  NX.render();
};
NX.on('click', '[data-act=open-th]', (e, el) => {
  if (e.target.closest('[data-act=peek]')) return;
  NX.state.chat.thread = el.dataset.id; NX.state.chat.thFocus = true;
  NX.motion.mark(`thread-${el.dataset.id}`, 'pop-in');
  NX.render();
});
NX.on('click', '[data-act=th-hide]', () => { NX.state.chat.thread = null; NX.render(); });
NX.on('click', '[data-act=th-send]', () => NX.thSend());
NX.on('input', '#th-input', (e, el) => { NX.state.chat.thDraft = el.value; });
NX.on('keydown', '#th-input', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); NX.thSend(); } });
NX.on('click', '[data-act=th-resolve]', (e, el) => {
  const th = NX.threadFor(el.dataset.id);
  th.closed = !th.closed;
  NX.data.messages.push({ id: NX.uid('m'), channel: th.id, user: 'system', time: NX.now(), text: `${NX.me().name}님이 스레드를 ${th.closed ? '종료했습니다' : '다시 열었습니다'}`, files: [], readBy: 0 });
  NX.ui.toast(`${el.dataset.id} 스레드를 ${th.closed ? '종료했습니다' : '다시 열었습니다'}`, 'ok');
  NX.render();
});
