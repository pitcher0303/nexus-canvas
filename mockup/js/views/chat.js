// 채팅: 프로젝트 채널 + 티켓 스레드, 메시지 액션(티켓 생성/첨부/Todo), 대화 속 티켓 패널
NX.state.chat = { channel: 'c1', search: '', files: [], draft: '' };
NX.chName = (c) => (c.type === 'ticket' ? `${c.ticket} 스레드` : `#${c.name}`);
NX.views.chat = {
  render(chId) {
    const st = NX.state.chat, chs = NX.data.channels.filter((c) => c.project === NX.state.project);
    if (chId) st.channel = chId;
    const ch = chs.find((c) => c.id === st.channel) || chs[0];
    st.channel = ch.id; ch.unread = 0;
    const all = NX.data.messages.filter((m) => m.channel === ch.id);
    const msgs = st.search ? all.filter((m) => m.text.includes(st.search)) : all;
    const linked = [...new Set(all.flatMap((m) => NX.tagsIn(m.text)))].filter(NX.ticket);
    const V = NX.views.chat;
    return `<div class="chat"><div class="ch-list">
        <div class="ch-sec">채널 <button class="icon-btn sm" data-act="new-channel" title="채널 추가">${NX.icon('plus', 14)}</button></div>
        ${chs.filter((c) => c.type === 'channel').map((c) => V.chItem(c, ch)).join('')}
        <div class="ch-sec">티켓 스레드 <span class="muted small">${chs.filter((c) => c.type === 'ticket').length}</span></div>
        ${chs.filter((c) => c.type === 'ticket').map((c) => V.chItem(c, ch)).join('')}
      </div><div class="ch-main">
        <div class="ch-head">${V.head(ch)}<div class="ch-search">${NX.icon('search', 14)}<input placeholder="이 대화에서 검색" value="${NX.esc(st.search)}" data-act="msg-search"></div></div>
        <div class="msgs" id="msgs">${st.search ? `<div class="search-info">'${NX.esc(st.search)}' 검색 결과 ${msgs.length}건 · <a href="javascript:void 0" data-act="clear-search">검색 지우기</a></div>` : ''}
          ${msgs.map(V.msg).join('') || '<p class="muted center">메시지가 없습니다</p>'}</div>
        ${V.composer(ch)}
      </div><aside class="ch-side"><h4>이 대화의 티켓</h4>
        ${linked.map((id) => { const t = NX.ticket(id); return `<a class="side-ticket" href="#/ticket/${id}"><div><b class="tid">${id}</b>${NX.ui.statusBadge(t)}</div><div class="small">${NX.esc(t.title)}</div>
          <div>${NX.ui.avatar(t.assignee, 18)}<span class="muted small">${t.due ? '~' + NX.fmt(t.due) : '일정 없음'}</span>${NX.progress(t.id) !== null ? NX.ui.progressBar(NX.progress(t.id)) : ''}</div></a>`; }).join('') || '<p class="muted small">언급된 티켓이 없습니다</p>'}
        <div class="tips"><div class="tips-h">빠른 입력</div>
          <div><kbd>#</kbd> 티켓 찾기 · 새 티켓</div><div><kbd>@</kbd> 멤버 멘션</div><div><kbd>/</kbd> 명령 (티켓, todo, 스레드, 첨부)</div>
          <div><kbd>**굵게**</kbd> <kbd>*기울임*</kbd> <kbd>\`코드\`</kbd> <kbd>- 목록</kbd></div>
          <div class="muted small">메시지를 <b>우클릭</b>하면 답장, 티켓 만들기, 티켓에 첨부, Todo 추가를 할 수 있습니다. 티켓을 누르면 채팅을 떠나지 않고 오른쪽에 열립니다.</div></div>
      </aside></div>`;
  },
  chItem(c, cur) {
    const t = c.ticket && NX.ticket(c.ticket);
    const label = t ? `<i class="dot" style="background:${NX.ui.stColor(t)}"></i><b class="tid">${t.id}</b><span class="ellipsis">${NX.esc(t.title)}</span>` : `<span class="hash">${NX.icon('hash', 14)}</span><span class="ellipsis">${NX.esc(c.name)}</span>`;
    return `<a href="#/chat/${c.id}" class="ch-item ${c.id === cur.id ? 'active' : ''}">${label}${c.unread ? `<span class="cnt">${c.unread}</span>` : ''}</a>`;
  },
  head(ch) {
    const mem = `<span class="avatars stack">${NX.project().members.slice(0, 4).map((u) => NX.ui.avatar(u, 22)).join('')}</span>`;
    if (ch.type !== 'ticket') return `<span class="ch-ic">${NX.icon('hash', 16)}</span><h3>${NX.esc(ch.name)}</h3>${mem}`;
    const t = NX.ticket(ch.ticket);
    return `<span class="ch-ic">${NX.icon('thread', 16)}</span><h3><span class="tid">${t.id}</span> ${NX.esc(t.title)}</h3>${NX.ui.statusBadge(t)}<a class="btn sm ghost" href="#/ticket/${t.id}">${NX.icon('ticket', 14)}티켓 열기</a>`;
  },
};
// 내 메시지는 오른쪽 말풍선, 같은 사람의 연속 메시지는 아바타·이름 생략, 답장은 원글 제목을 보여준다
NX.views.chat.msg = (m, i, arr) => {
  if (m.user === 'system') return `<div class="msg-sys"><span>${NX.ui.richText(m.text)}</span><span class="muted">${m.time}</span></div>`;
  const prev = arr && arr[i - 1], mine = m.user === NX.data.me, u = NX.user(m.user);
  const cont = prev && prev.user === m.user && !m.replyTo;
  const ref = m.replyTo && NX.findMsg(m.replyTo);
  const refHtml = m.replyTo ? `<button class="reply-ref" data-act="jump-msg" data-id="${m.replyTo}" title="원글로 이동">${NX.icon('reply', 12)}
    <b>${ref ? NX.esc(NX.user(ref.user).name) : ''}</b><span class="ellipsis">${ref ? NX.esc(NX.mdPlain(ref.text, 46)) : '삭제된 메시지입니다'}</span></button>` : '';
  const act = (a, icon, tip) => `<button data-act="${a}" data-id="${m.id}" title="${tip}">${NX.icon(icon, 15)}</button>`;
  return `<div class="msg ${mine ? 'mine' : ''} ${cont ? 'cont' : ''}" data-id="${m.id}" data-flash="${m.id}">
    ${mine ? '' : cont ? '<span class="av-gap"></span>' : NX.ui.avatar(m.user, 34)}
    <div class="msg-body">
      ${cont ? '' : `<div class="msg-meta">${mine ? '' : `<b>${NX.esc(u.name)}</b>`}<span class="muted small">${m.time}</span></div>`}
      ${refHtml}
      <div class="bubble-m">${NX.md(m.text)}</div>
      ${m.files.length ? `<div class="msg-files">${m.files.map(NX.ui.fileChip).join('')}</div>` : ''}
      ${mine ? `<span class="read small ${m.readBy ? 'on' : ''}">${NX.icon('check', 12)}${m.readBy ? `읽음 ${m.readBy}` : '전송됨'}</span>` : ''}
    </div>
    <div class="msg-actions">${act('msg-reply', 'reply', '답장')}${act('msg-ticket', 'ticket', '이 메시지로 티켓 생성')}${act('msg-attach', 'clip', '기존 티켓에 첨부')}${act('msg-todo', 'todo', 'Todo로 추가')}${act('msg-more', 'list', '더보기 (우클릭)')}</div>
  </div>`;
};
NX.views.chat.composer = (ch) => {
  const st = NX.state.chat;
  const ph = ch.type === 'ticket' ? `${ch.ticket} 스레드에 메시지 보내기` : `#${ch.name}에 메시지 보내기`;
  const ref = st.replyTo && NX.findMsg(st.replyTo);
  const tb = (act, v, icon, tip) => `<button class="icon-btn" data-act="${act}" data-v="${v}" title="${tip}">${NX.icon(icon, 16)}</button>`;
  return `<div class="composer"><div id="ctx-menu" class="ctx-menu hidden"></div>
    <div class="composer-box">${ref ? `<div class="reply-bar">${NX.icon('reply', 14)}<b>${NX.esc(NX.user(ref.user).name)}</b>님에게 답장
        <span class="grow ellipsis muted">${NX.esc(NX.mdPlain(ref.text, 60))}</span><button class="icon-btn sm" data-act="reply-cancel" title="답장 취소 (Esc)">${NX.icon('x', 14)}</button></div>` : ''}
      ${st.files.length ? `<div class="pending">${st.files.map(NX.ui.fileChip).join('')}</div>` : ''}
      <textarea id="composer" rows="2" placeholder="${ph}">${NX.esc(st.draft)}</textarea>
      <div class="composer-tools">
        <button class="icon-btn" data-act="attach-file" title="파일 첨부">${NX.icon('clip', 16)}</button>
        ${tb('insert', '#', 'hash', '티켓 (#)')}${tb('insert', '@', 'at', '멘션 (@)')}${tb('insert', '/', 'cmd', '명령 (/)')}<i class="tool-sep"></i>
        ${tb('md', '**', 'bold', '굵게 (Ctrl+B)')}${tb('md', '*', 'italic', '기울임 (Ctrl+I)')}${tb('md', '`', 'code', '코드')}${tb('md', '- ', 'list', '목록')}
        <span class="grow muted small md-hint">마크다운 지원 · Enter 전송 · Shift+Enter 줄바꿈</span>
        <button class="btn primary sm send" data-act="send">${NX.icon('send', 14)}전송</button></div></div></div>`;
};
NX.views.chat.after = () => {
  const el = NX.$('#msgs'), st = NX.state.chat;
  if (el) el.scrollTop = el.scrollHeight;
  if (st.highlight) { const id = st.highlight; st.highlight = null; NX.jumpMsg(id, true); }
  const ta = NX.$('#composer'); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
};
// 원글로 이동: 스크롤 후 하이라이트. 검색으로 숨겨져 있으면 검색을 풀고 다시 그린다
NX.jumpMsg = (id, retried) => {
  const el = NX.$(`.msg[data-id="${id}"]`);
  if (!el) {
    const m = NX.findMsg(id);
    if (!m || retried) { NX.ui.toast('원글을 찾을 수 없습니다', 'warn'); return; }
    NX.state.project = NX.data.channels.find((c) => c.id === m.channel).project;
    Object.assign(NX.state.chat, { search: '', highlight: id });
    if (location.hash === `#/chat/${m.channel}`) NX.render(); else location.hash = `#/chat/${m.channel}`;
    return;
  }
  if (el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  NX.motion.restart(el, 'hl');
};
NX.findMsg = (id) => NX.data.messages.find((m) => m.id === id);
NX.ui.fileChip = (f) => {
  const ext = (f.name.split('.').pop() || '').toUpperCase();
  return `<div class="file-chip"><span class="file-ic" data-ext="${ext}">${NX.icon('file', 16)}</span><div><b>${NX.esc(f.name)}</b><span class="muted small">${ext} · ${f.size || '대기 중'}</span></div></div>`;
};
// 툴바 버튼으로 # @ / 를 입력하면 같은 컨텍스트 메뉴가 열린다
NX.on('click', '[data-act=insert]', (e, el) => {
  const ta = NX.$('#composer'), pos = ta.selectionStart, v = ta.value;
  const pre = pos > 0 && !/\s/.test(v[pos - 1]) ? ' ' : '';
  ta.value = v.slice(0, pos) + pre + el.dataset.v + v.slice(pos);
  const np = pos + pre.length + 1;
  ta.focus(); ta.setSelectionRange(np, np);
  NX.state.chat.draft = ta.value; NX.menuShow(ta);
});
NX.stripTags = (text) => text.replace(/[#@]\S+/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
NX.sysMessage = (text) => NX.data.messages.push({ id: NX.uid('m'), channel: NX.state.chat.channel, user: 'system', time: NX.now(), text, files: [], readBy: 0 });
NX.postMessage = (text, files = [], replyTo = null) => {
  const m = { id: NX.uid('m'), channel: NX.state.chat.channel, user: NX.data.me, time: NX.now(), text, files, readBy: 0, replyTo };
  NX.data.messages.push(m);
  NX.motion.mark(m.id, 'fresh');
  NX.tagsIn(text).forEach((id) => NX.linkMessage(id, m, '언급'));
  // 읽음 표시 시뮬레이션: 다시 그리지 않고 해당 메시지만 갱신
  setTimeout(() => { m.readBy = 2; const r = NX.$(`.msg[data-id="${m.id}"] .read`); if (r) { r.innerHTML = `${NX.icon('check', 12)}읽음 2`; r.classList.add('on'); } }, 2500);
  return m;
};

// 메시지 액션 (hover 버튼과 우클릭 메뉴가 같은 함수를 쓴다)
NX.msgAct = {
  reply(m) { NX.state.chat.replyTo = m.id; NX.render(); },
  ticket(m) {
    NX.ui.openCreateTicket(NX.stripTags(NX.mdPlain(m.text, 80)), (t) => {
      NX.linkMessage(t.id, m, '원본 메시지');
      NX.sysMessage(`${NX.me().name}님이 이 메시지로 티켓을 만들었습니다 #${t.id}`);
    });
  },
  attach(m) {
    NX.ui.pickTicket('티켓에 메시지 첨부', `<blockquote class="quote"><b>${NX.user(m.user).name}</b> ${NX.ui.richText(m.text, true)}</blockquote>`, '첨부', (tid) => {
      NX.linkMessage(tid, m, '첨부');
      NX.sysMessage(`메시지가 티켓에 첨부되었습니다 #${tid}`);
      NX.ui.toast(`${tid} 활동 기록에 추가되었습니다`, 'ok', `#/ticket/${tid}`);
    });
  },
  todo(m) {
    NX.addTodo(NX.stripTags(NX.mdPlain(m.text, 80)) || '채팅에서 추가한 할 일', NX.d(0), NX.tagsIn(m.text)[0]);
    NX.ui.toast('오늘 Todo에 추가되었습니다', 'ok', '#/calendar');
  },
  copy(m) { try { navigator.clipboard.writeText(m.text); } catch (e) { /* 목업 */ } NX.ui.toast('메시지를 복사했습니다'); },
  del(m) { NX.data.messages = NX.data.messages.filter((x) => x !== m); NX.ui.toast('메시지를 삭제했습니다'); NX.render(); },
};
NX.msgMenu = (e, m) => {
  const mine = m.user === NX.data.me;
  NX.ctx.open(e, [
    { icon: 'reply', label: '답장', run: () => NX.msgAct.reply(m) },
    '-',
    { icon: 'ticket', label: '이 메시지로 티켓 만들기', run: () => NX.msgAct.ticket(m) },
    { icon: 'clip', label: '기존 티켓에 첨부', run: () => NX.msgAct.attach(m) },
    { icon: 'todo', label: '오늘 Todo로 추가', run: () => NX.msgAct.todo(m) },
    '-',
    { icon: 'copy', label: '텍스트 복사', run: () => NX.msgAct.copy(m) },
    ...(mine ? [{ icon: 'trash', label: '메시지 삭제', danger: true, run: () => NX.msgAct.del(m) }] : []),
  ], `${NX.esc(NX.user(m.user).name)} · ${m.time}`);
};
['reply', 'ticket', 'attach', 'todo'].forEach((k) => NX.on('click', `[data-act=msg-${k}]`, (e, el) => NX.msgAct[k](NX.findMsg(el.dataset.id))));
NX.on('contextmenu', '.msg[data-id]', (e, el) => { if (e.target.closest('a, .md-pre')) return; NX.msgMenu(e, NX.findMsg(el.dataset.id)); });
NX.on('click', '[data-act=msg-more]', (e, el) => NX.msgMenu(e, NX.findMsg(el.dataset.id)));
NX.on('click', '[data-act=jump-msg]', (e, el) => NX.jumpMsg(el.dataset.id));
NX.on('click', '[data-act=reply-cancel]', () => { NX.state.chat.replyTo = null; NX.render(); });
// 마크다운 툴바: 선택 영역을 감싸거나 줄 앞에 목록 기호를 붙인다
NX.mdWrap = (mark) => {
  const ta = NX.$('#composer'), a = ta.selectionStart, b = ta.selectionEnd, v = ta.value;
  if (mark === '- ') { const ls = v.lastIndexOf('\n', a - 1) + 1; ta.value = v.slice(0, ls) + mark + v.slice(ls); ta.setSelectionRange(b + 2, b + 2); }
  else { const sel = v.slice(a, b) || '텍스트'; ta.value = v.slice(0, a) + mark + sel + mark + v.slice(b); ta.setSelectionRange(a + mark.length, a + mark.length + sel.length); }
  ta.focus(); NX.state.chat.draft = ta.value;
};
NX.on('click', '[data-act=md]', (e, el) => NX.mdWrap(el.dataset.v));
NX.on('keydown', '[data-act=msg-search]', (e, el) => { if (e.key === 'Enter' && !e.isComposing) { NX.state.chat.search = el.value.trim(); NX.render(); } });
NX.on('click', '[data-act=clear-search]', () => { NX.state.chat.search = ''; NX.render(); });
NX.on('click', '[data-act=attach-file]', () => {
  const st = NX.state.chat, names = ['요구사항_v3.pdf', 'screenshot.png', 'api-spec.yaml', '회의록.docx'];
  st.files.push({ name: names[st.files.length % names.length], size: '1.2MB' });
  NX.render();
});
NX.on('click', '[data-act=new-channel]', () => NX.ui.modal('채널 추가', '<label>채널 이름<input name="name" placeholder="예: nexus-design"></label>', (md) => {
  const n = md.querySelector('[name=name]').value.trim().replace(/^#/, '');
  if (!n) return false;
  const c = { id: NX.uid('c'), project: NX.state.project, type: 'channel', name: n };
  NX.data.channels.push(c);
  location.hash = `#/chat/${c.id}`;
}, '추가'));
