// 노드 스레드: 채널 옆 패널로 열린다. 노드 하나에 대한 대화만 모이고, 답글은 노드 활동 기록에 남는다
// 상위·하위 노드의 스레드는 서로 이어 볼 수 있다: [이 노드만] / [상위·하위 포함] 전환 + 가족 경로 표시
NX.thFamily = (t) => [...NX.ancestors(t.id), t, ...NX.descendants(t.id)];
NX.thStrip = (t) => {
  const chip = (x, rel) => { const n = NX.thMsgs(x.id).length, th = NX.data.channels.find((c) => c.ticket === x.id);
    return `<button class="fam-chip ${x.id === t.id ? 'cur' : ''} ${NX.isDone(x) ? 'done' : ''}" data-act="open-th" data-id="${x.id}" title="${NX.esc(x.title)}">
      <span class="fc-rel">${rel}</span><b class="tid">${x.id}</b>${n ? `<span class="fc-n">${n}</span>` : ''}${th && th.unread ? '<i class="unread-dot"></i>' : ''}</button>`; };
  const kids = NX.children(t.id);
  return `<div class="th-fam">${NX.ancestors(t.id).map((a) => `${chip(a, '상위')}${NX.icon('chevR', 11, 'fc-sep')}`).join('')}${chip(t, '현재')}
    ${kids.length ? `${NX.icon('chevR', 11, 'fc-sep')}${kids.map((c) => chip(c, '하위')).join('')}` : ''}</div>`;
};
NX.views.chat.thread = (tid, ch) => {
  const t = NX.ticket(tid), th = NX.threadFor(tid), st = NX.state.chat, fam = st.thScope === 'family';
  th.unread = 0;
  const ids = fam ? NX.thFamily(t).map((x) => `th-${x.id}`) : [th.id];
  let lastOrigin = null;
  const msgs = NX.data.messages.filter((m) => ids.includes(m.channel)).filter((m) => !fam || m.user !== 'system' || m.channel === th.id);
  const body = msgs.map((m, i, arr) => {
    const origin = m.channel.slice(3), head = fam && origin !== lastOrigin
      ? `<div class="th-origin ${origin === t.id ? 'cur' : ''}">${NX.icon(origin === t.id ? 'thread' : NX.ancestors(t.id).some((a) => a.id === origin) ? 'layers' : 'sub', 12)}
        <button class="link-btn" data-act="open-th" data-id="${origin}"><b>${origin}</b> ${NX.esc(NX.ticket(origin).title)}</button><span class="muted">${origin === t.id ? '현재 노드' : NX.ancestors(t.id).some((a) => a.id === origin) ? '상위 노드' : '하위 노드'}</span></div>` : '';
    lastOrigin = origin;
    return head + NX.views.chat.msg(m, i, head ? null : arr);
  }).join('');
  return `<aside class="ch-thread" data-flash="thread-${tid}">
    <div class="th-head"><span class="ch-ic">${NX.icon('thread', 15)}</span><div class="grow"><div class="th-kicker">노드 스레드${th.closed ? ' · <b>종료됨</b>' : ''}</div>
      <div class="ellipsis"><b class="tid">${t.id}</b> ${NX.esc(t.title)}</div></div>
      <button class="icon-btn" data-act="peek" data-id="${t.id}" title="노드 상세">${NX.icon('expand', 15)}</button>
      <button class="icon-btn" data-act="th-hide" title="스레드 패널 닫기">${NX.icon('x', 17)}</button></div>
    <div class="th-node">${NX.ui.statusBadge(t)}${NX.ui.avatar(t.assignee, 20)}${NX.ui.due(t)}<span class="grow"></span>
      <button class="btn sm ghost" data-act="th-resolve" data-id="${t.id}">${NX.icon(th.closed ? 'zap' : 'check', 13)}${th.closed ? '스레드 다시 열기' : '스레드 종료'}</button></div>
    ${NX.thFamily(t).length > 1 ? `<div class="th-scope">${NX.thStrip(t)}${NX.ui.seg([['node', '이 노드만'], ['family', `상위·하위 포함 (${NX.thFamily(t).length})`]], fam ? 'family' : 'node', 'th-scope')}</div>` : ''}
    <div class="th-msgs" id="th-msgs">${body || NX.ui.empty('thread', '아직 답글이 없습니다. 이 노드에 대한 이야기를 시작하세요')}</div>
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
NX.on('click', '[data-act=th-scope]', (e, el) => { NX.state.chat.thScope = el.dataset.v; NX.render(); });
// 오른쪽 '이 대화의 노드' 항목 클릭 → 스레드 열기 / 노드 상세 중 고르기
NX.on('click', '[data-act=side-node]', (e, el) => {
  const id = el.dataset.id, t = NX.ticket(id), n = NX.thMsgs(id).length;
  NX.ctx.open(e, [
    { icon: 'thread', label: n ? `스레드 열기 (답글 ${n})` : '스레드 시작하기', run: () => { NX.state.chat.thread = id; NX.state.chat.thFocus = true; NX.render(); } },
    { icon: 'expand', label: '노드 상세 보기', run: () => NX.peek.open(id) },
  ], `<b class="tid">${id}</b> ${NX.esc(t.title)}`);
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
