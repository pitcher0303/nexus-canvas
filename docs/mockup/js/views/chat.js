// 채팅: 프로젝트 채널 + 노드 스레드, 메시지 액션(노드 생성/첨부/Todo), 대화 속 노드 패널
NX.state.chat = { channel: 'c1', search: '', files: [], draft: '', md: false, listQ: '', onlyUnread: false, closed: {}, scope: 'all', thread: null, thDraft: '' };
NX.dmPeer = (c) => NX.user(c.members.find((u) => u !== NX.data.me) || NX.data.me);
NX.chName = (c) => (c.type === 'ticket' ? `${c.ticket} 스레드` : c.type === 'self' ? '나와의 대화' : c.type === 'dm' ? NX.dmPeer(c).name : c.type === 'group' ? c.name : `#${c.name}`);
NX.isPersonal = (c) => ['self', 'dm'].includes(c.type);
// 내가 참여한 대화방 (노드 스레드는 방이 아니라 채널 옆 패널로 열리므로 목록에서 제외)
NX.myChannels = () => NX.data.channels.filter((c) => c.type !== 'ticket' && !c.hidden && (c.members || []).includes(NX.data.me));
NX.chLast = (c) => { const ms = NX.data.messages.filter((m) => m.channel === c.id && m.user !== 'system'); return ms[ms.length - 1]; };
NX.thMsgs = (tid) => NX.data.messages.filter((m) => m.channel === `th-${tid}` && m.user !== 'system');
NX.thUnread = (pid) => NX.data.channels.filter((c) => c.type === 'ticket' && c.project === pid).reduce((n, c) => n + (c.unread || 0), 0);
NX.views.chat = {
  // 왼쪽 목록: 범위 선택(전체 / 개인 / 특정 프로젝트) → [개인 대화: 1:1·그룹] [프로젝트 대화: 프로젝트별 채널]
  list(cur) {
    const st = NX.state.chat, q = st.listQ.toLowerCase(), all = NX.myChannels(), scope = st.scope;
    const match = (c) => (!st.onlyUnread || c.unread || c.id === cur.id) && (!q || NX.chName(c).toLowerCase().includes(q));
    const sec = (key, kind, title, icon, list, extraUnr = 0, pre = '') => {
      const items = list.filter(match), unr = list.reduce((n, c) => n + (c.unread || 0), 0) + extraUnr;
      if (!items.length && (q || st.onlyUnread)) return '';
      const auto = kind === 'proj' && scope === 'all' && !unr && !items.some((c) => c.id === cur.id);
      const closed = !q && (st.closed[key] ?? auto);
      return `<div class="ch-group kind-${kind} ${closed ? 'closed' : ''}"><button class="ch-sec" data-act="ch-sec" data-k="${key}" data-c="${closed ? 1 : 0}">${NX.icon('chevR', 12, 'sec-chev')}${icon}<span class="grow ellipsis">${title}</span>
        ${closed ? `<span class="sec-n">${list.length}</span>` : ''}${unr ? `<span class="cnt">${unr}</span>` : ''}</button>${closed ? '' : pre + items.map((c) => NX.views.chat.chItem(c, cur)).join('')}</div>`;
    };
    const projs = NX.data.projects.filter((p) => all.some((c) => c.project === p.id) && (scope === 'all' || scope === p.id));
    const people = scope === 'all' || scope === 'people';
    const thU = NX.thUnreadAll();
    return `<div class="ch-tools"><div class="fsearch">${NX.icon('search', 13)}<input placeholder="대화 찾기" value="${NX.esc(st.listQ)}" data-act="ch-q"></div>
        <button class="icon-btn bordered ${st.onlyUnread ? 'on' : ''}" data-act="ch-unread" title="안 읽은 대화만">${NX.icon('bell', 14)}</button>
        <button class="icon-btn bordered" data-act="new-chat" title="새 대화">${NX.icon('plus', 14)}</button></div>
      <a href="#/chat/threads" class="ch-item threads ${cur.id === 'threads' ? 'active' : ''} ${thU ? 'has-unread' : ''}"><span class="grp-ic th">${NX.icon('thread', 12)}</span>
        <span class="ch-name"><span class="ellipsis">전체 스레드</span><span class="ch-last">프로젝트별로 모아보기 · ${NX.myThreads().length}개</span></span>${thU ? `<span class="cnt">${thU}</span>` : ''}</a>
      <select class="scope-sel" data-act="ch-scope"><option value="all">전체 대화</option><option value="people" ${scope === 'people' ? 'selected' : ''}>개인 대화만 (1:1 · 그룹)</option>
        <optgroup label="프로젝트 대화만">${NX.data.projects.filter((p) => p.members.includes(NX.data.me)).map((p) => `<option value="${p.id}" ${scope === p.id ? 'selected' : ''}>${p.key} · ${NX.esc(p.name)}</option>`).join('')}</optgroup></select>
      ${people ? `<div class="ch-tier">${NX.icon('user', 12)}개인 대화</div>
        ${sec('dm', 'dm', '1:1', NX.icon('dm', 13), [...all.filter((c) => c.type === 'self'), ...all.filter((c) => c.type === 'dm')])}${sec('group', 'group', '그룹', NX.icon('users', 13), all.filter((c) => c.type === 'group'))}` : ''}
      ${projs.length ? `<div class="ch-tier">${NX.icon('folder', 12)}프로젝트 대화</div>
        ${projs.map((p) => {
          const n = NX.myThreads(p.id).length, u = NX.thUnread(p.id);
          const thItem = n ? `<a href="#/chat/threads-${p.id}" class="ch-item threads-p ${cur.id === `threads-${p.id}` ? 'active' : ''} ${u ? 'has-unread' : ''}"><span class="hash">${NX.icon('thread', 13)}</span><span class="ch-name"><span class="ellipsis">스레드 ${n}개</span></span>${u ? `<span class="cnt">${u}</span>` : ''}</a>` : '';
          return sec(p.id, 'proj', NX.esc(p.name), `<span class="pcard-key sm" style="--c:${NX.projColor(p)}">${p.key}</span>`, all.filter((c) => c.project === p.id), u, thItem);
        }).join('')}` : ''}`;
  },
  render(chId) {
    const st = NX.state.chat;
    // #/chat/threads = 전체 스레드, #/chat/threads-p1 = 그 프로젝트의 스레드
    st.inbox = !!chId && (chId === 'threads' || chId.startsWith('threads-'));
    st.inboxP = st.inbox && chId.startsWith('threads-') ? chId.slice(8) : null;
    if (st.inbox) {   // #/chat/threads: 가운데 = 스레드 모아보기, 오른쪽 = 고른 스레드
      const t = st.thread && NX.ticket(st.thread), ch = t ? NX.myChannels().find((c) => c.project === t.project) || NX.myChannels()[0] : null;
      if (ch) NX.state.project = ch.project || NX.state.project;
      return `<div class="chat ${t ? 'has-thread' : ''}" data-split style="--thW:${NX.splitW('thW', 380)}px"><div class="ch-list">${NX.views.chat.list({ id: st.inboxP ? `threads-${st.inboxP}` : 'threads' })}</div><div class="ch-main">${NX.views.chat.threadsInbox()}</div>
        ${t ? NX.ui.splitter('thW', { def: 380, min: 300, max: 760 }) + NX.views.chat.thread(t.id, ch) : `<aside class="ch-side"><div class="tips"><div class="tips-h">스레드 모아보기</div><div class="muted small">내가 답글을 쓴 스레드, 내가 담당한 노드의 스레드, 나를 멘션한 스레드가 최근 답글 순으로 모입니다. 새 답글이 오면 여기와 채팅 메뉴에 숫자가 표시되고 알림도 옵니다.</div></div></aside>`}</div>`;
    }
    // #/chat/th-NX-103 → 그 노드 프로젝트의 채널을 열고 오른쪽에 스레드 패널
    if (chId && chId.startsWith('th-') && NX.ticket(chId.slice(3))) {
      const t = NX.ticket(chId.slice(3)), curCh = NX.data.channels.find((c) => c.id === st.channel);
      st.thread = t.id; NX.threadFor(t.id);
      if (!curCh || curCh.project !== t.project) st.channel = (NX.myChannels().find((c) => c.project === t.project) || {}).id || st.channel;
      chId = null;
    }
    const chs = NX.myChannels();
    if (chId) st.channel = chId;
    const ch = chs.find((c) => c.id === st.channel) || chs[0];
    st.channel = ch.id; ch.unread = 0;
    if (ch.project) NX.state.project = ch.project;
    if (st.thread && ch.project && NX.ticket(st.thread).project !== ch.project) st.thread = null;   // 다른 프로젝트로 가면 스레드 닫힘
    const all = NX.data.messages.filter((m) => m.channel === ch.id);
    const msgs = st.search ? all.filter((m) => m.text.includes(st.search)) : all;
    const linked = [...new Set(all.flatMap((m) => NX.tagsIn(m.text)))].filter(NX.ticket);
    st.first = {};   // 노드별 첫 언급 메시지 → 그 메시지 아래에 "스레드 · 답글 N" 링크
    msgs.forEach((m) => NX.tagsIn(m.text).forEach((id) => { if (!st.first[id]) st.first[id] = m.id; }));
    const V = NX.views.chat;
    return `<div class="chat ${st.thread ? 'has-thread' : ''}" data-split style="--thW:${NX.splitW('thW', 380)}px"><div class="ch-list">${V.list(ch)}</div><div class="ch-main">
        <div class="ch-head">${V.head(ch)}</div>
        <div class="msgs" id="msgs">${st.search ? `<div class="search-info">'${NX.esc(st.search)}' 검색 결과 ${msgs.length}건 · <a href="javascript:void 0" data-act="clear-search">검색 지우기</a></div>` : ''}
          ${msgs.map(V.msg).join('') || '<p class="muted center">메시지가 없습니다</p>'}</div>
        ${V.composer(ch)}
      </div>${st.thread ? NX.ui.splitter('thW', { def: 380, min: 300, max: 760 }) + V.thread(st.thread, ch) : V.side(linked)}</div>`;
  },
  // 오른쪽 기본 패널: 이 대화에서 언급된 노드 = 스레드 입구
  side(linked) {
    return `<aside class="ch-side"><h4>이 대화의 노드 · 스레드</h4>
      ${linked.map((id) => { const t = NX.ticket(id), th = NX.data.channels.find((c) => c.ticket === id), n = NX.thMsgs(id).length;
        return `<div class="side-ticket" data-act="side-node" data-id="${id}" data-node="${id}" title="눌러서 스레드 열기 또는 노드 상세"><div><b class="tid">${id}</b>${NX.ui.statusBadge(t)}<span class="grow"></span>${NX.icon('more', 14, 'muted')}</div><div class="small">${NX.esc(t.title)}</div>
          <div class="th-meta">${NX.icon('thread', 12)}${n ? `답글 ${n}개` : '스레드 시작하기'}${th && th.closed ? '<span class="tag">종료됨</span>' : ''}${th && th.unread ? `<span class="cnt">${th.unread}</span>` : ''}</div></div>`; }).join('') || '<p class="muted small">언급된 노드가 없습니다. 메시지에 <kbd>#</kbd>로 노드를 붙이면 여기에 스레드 입구가 생깁니다.</p>'}
      <div class="tips"><div class="tips-h">스레드는 이렇게 씁니다</div>
        <div class="muted small">채널은 여러 주제가 섞이는 곳이고, <b>스레드는 노드 하나에 대한 대화만</b> 모이는 곳입니다. 스레드의 답글은 노드 활동 기록에 그대로 남고, 노드가 완료되면 스레드도 자동으로 종료됩니다.</div>
        <div><kbd>#</kbd> 노드 · <kbd>@</kbd> 멘션 · <kbd>/</kbd> 명령 · 메시지 <b>우클릭</b> 메뉴</div></div></aside>`;
  },
  chItem(c, cur) {
    const last = NX.chLast(c);
    const ic = c.type === 'self' ? `<span class="dm-av">${NX.ui.avatar(NX.data.me, 24)}<i class="me-badge">나</i></span>`
      : c.type === 'dm' ? `<span class="dm-av">${NX.ui.avatar(NX.dmPeer(c).id, 24)}<i class="online"></i></span>`
      : c.type === 'group' ? `<span class="grp-ic">${c.members.length}</span>` : `<span class="hash">${NX.icon('hash', 14)}</span>`;
    const sub = c.type !== 'channel' && last ? `<span class="ch-last ellipsis">${c.type === 'group' ? `${NX.esc(NX.user(last.user).name)}: ` : ''}${NX.esc(NX.mdPlain(last.text, 30))}</span>` : '';
    return `<a href="#/chat/${c.id}" class="ch-item ${c.type} ${c.id === cur.id ? 'active' : ''} ${c.unread ? 'has-unread' : ''}">${ic}<span class="ch-name"><span class="ellipsis">${NX.esc(c.type === 'channel' ? c.name : NX.chName(c))}</span>${sub}</span>
      ${c.muted ? NX.icon('bellOff', 12, 'muted-ic') : ''}${c.unread ? `<span class="cnt ${c.muted ? 'mute' : ''}">${c.unread}</span>` : ''}</a>`;
  },
  head(ch) {
    const mem = `<button class="avatars stack mem-btn" data-act="room-members" title="멤버 ${ch.members.length}명">${ch.members.slice(0, 4).map((u) => NX.ui.avatar(u, 22)).join('')}${ch.members.length > 4 ? `<span class="more-av">+${ch.members.length - 4}</span>` : ''}</button>`;
    const kind = { self: ['나만 보기', 'k-dm'], dm: ['1:1', 'k-dm'], group: [`그룹 · ${ch.members.length}명`, 'k-group'], channel: ['프로젝트 채널', 'k-proj'] }[ch.type];
    const where = `<span class="where"><span class="kind-tag ${kind[1]}">${kind[0]}</span>${ch.project ? `${NX.icon('folder', 12)}${NX.esc(NX.project(ch.project).name)}` : ''}${ch.muted ? `${NX.icon('bellOff', 12)}알림 꺼짐` : ''}</span>`;
    const menu = `<button class="icon-btn" data-act="room-menu" title="대화방 설정 (멤버, 알림, 나가기)">${NX.icon('more', 18)}</button>`;
    const search = `<div class="ch-search">${NX.icon('search', 14)}<input placeholder="이 대화에서 검색" value="${NX.esc(NX.state.chat.search)}" data-act="msg-search"></div>`;
    const left = ch.type === 'dm' ? `${NX.ui.avatar(NX.dmPeer(ch).id, 32)}<div><h3>${NX.esc(NX.dmPeer(ch).name)}</h3>${where}</div>`
      : `<span class="ch-ic ${kind[1]}">${NX.icon(ch.type === 'group' ? 'users' : ch.type === 'self' ? 'user' : 'hash', 16)}</span><div><h3>${NX.esc(ch.name)}</h3>${where}</div>`;
    return `${left}<span class="grow"></span>${search}${NX.isPersonal(ch) ? '' : mem}${menu}`;
  },
};
// 내 메시지는 오른쪽 말풍선, 같은 사람의 연속 메시지는 아바타·이름 생략, 답장은 원글 제목을 보여준다
NX.views.chat.msg = (m, i, arr) => {
  if (m.user === 'system') return `<div class="msg-sys"><span>${NX.ui.richText(m.text)}</span><span class="muted">${m.time}</span></div>`;
  const prev = arr && arr[i - 1], mine = m.user === NX.data.me, u = NX.user(m.user);
  // 이어진 메시지로 묶는 건 같은 사람이 같은 시각에 연달아 보낸 경우만 (나와의 대화처럼 한 사람만 있는 방이 다 붙지 않게)
  const cont = prev && prev.user === m.user && prev.time === m.time && !m.replyTo;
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
      ${m.thread ? `<button class="th-link from" data-act="open-th" data-id="${m.thread}">${NX.icon('thread', 12)}${m.thread} 스레드에서 보낸 답글</button>` : ''}
      ${Object.keys(NX.state.chat.first || {}).filter((k) => NX.state.chat.first[k] === m.id && NX.thMsgs(k).length && !m.thread).map((k) => {
        const n = NX.thMsgs(k), th = NX.data.channels.find((c) => c.ticket === k);
        return `<button class="th-link" data-act="open-th" data-id="${k}">${NX.icon('thread', 12)}<b>${k}</b> 스레드 · 답글 ${n.length}<span class="avatars stack">${[...new Set(n.map((x) => x.user))].slice(0, 3).map((u) => NX.ui.avatar(u, 16)).join('')}</span>
          <span class="muted">마지막 ${n[n.length - 1].time}</span>${th && th.closed ? '<span class="tag">종료됨</span>' : ''}${th && th.unread ? `<span class="cnt">${th.unread}</span>` : ''}</button>`;
      }).join('')}
      ${mine && m.channel !== 'self' ? `<span class="read small ${m.readBy ? 'on' : ''}">${NX.icon('check', 12)}${m.readBy ? `읽음 ${m.readBy}` : '전송됨'}</span>` : ''}
    </div>
    <div class="msg-actions">${act('msg-reply', 'reply', '답장')}${act('msg-ticket', 'ticket', '이 메시지로 노드 생성')}${act('msg-attach', 'clip', '기존 노드에 첨부')}${act('msg-todo', 'todo', 'Todo로 추가')}${act('msg-more', 'list', '더보기 (우클릭)')}</div>
  </div>`;
};
NX.views.chat.composer = (ch) => {
  const st = NX.state.chat;
  const ph = st.md ? '마크다운으로 작성하세요. Enter는 줄바꿈, Ctrl+Enter로 전송합니다' : ch.type === 'self' ? '나만 보는 메모를 남기세요 (#노드 · /todo 사용 가능)' : `${NX.chName(ch)}에 메시지 보내기`;
  const ref = st.replyTo && NX.findMsg(st.replyTo);
  const tb = (act, v, icon, tip) => `<button class="icon-btn" data-act="${act}" data-v="${v}" title="${tip}">${NX.icon(icon, 16)}</button>`;
  return `<div class="composer"><div id="ctx-menu" class="ctx-menu hidden"></div>
    <div class="composer-box ${st.md ? 'md-on' : ''}">${ref ? `<div class="reply-bar">${NX.icon('reply', 14)}<b>${NX.esc(NX.user(ref.user).name)}</b>님에게 답장
        <span class="grow ellipsis muted">${NX.esc(NX.mdPlain(ref.text, 60))}</span><button class="icon-btn sm" data-act="reply-cancel" title="답장 취소 (Esc)">${NX.icon('x', 14)}</button></div>` : ''}
      ${st.files.length ? `<div class="pending">${st.files.map(NX.ui.fileChip).join('')}</div>` : ''}
      ${st.md ? `<div class="md-bar">${NX.mdTools.map(([v, icon, tip]) => `<button class="icon-btn sm" data-act="md-ins" data-v="${NX.esc(v)}" title="${tip}">${NX.icon(icon, 15)}</button>`).join('')}<span class="grow"></span><span class="muted small">미리보기</span></div>` : ''}
      <div class="composer-split"><textarea id="composer" rows="${st.md ? 6 : 2}" placeholder="${ph}">${NX.esc(st.draft)}</textarea>
        ${st.md ? `<div id="md-live" class="md-live md-body">${st.draft.trim() ? NX.md(st.draft) : '<span class="muted">여기에 전송될 모습이 보입니다</span>'}</div>` : ''}</div>
      <div class="composer-tools">
        <button class="icon-btn" data-act="attach-file" title="파일 첨부">${NX.icon('clip', 16)}</button>
        ${tb('insert', '#', 'hash', '노드 (#)')}${tb('insert', '@', 'at', '멘션 (@)')}${tb('insert', '/', 'cmd', '명령 (/)')}<i class="tool-sep"></i>
        <button class="md-toggle ${st.md ? 'on' : ''}" data-act="md-mode" title="마크다운 입력 모드">${NX.icon('codeblock', 14)}마크다운${st.md ? ' 켜짐' : ''}</button>
        <span class="grow muted small md-hint">${st.md ? '<kbd>Enter</kbd> 줄바꿈 · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> 전송' : '<kbd>Enter</kbd> 전송 · <kbd>Shift</kbd>+<kbd>Enter</kbd> 줄바꿈'}</span>
        <button class="btn primary sm send" data-act="send">${NX.icon('send', 14)}전송</button></div></div></div>`;
};
NX.views.chat.after = () => {
  const el = NX.$('#msgs'), st = NX.state.chat;
  if (el && !st.inbox) el.scrollTop = el.scrollHeight;
  const tm = NX.$('#th-msgs'); if (tm) tm.scrollTop = tm.scrollHeight;
  if (st.highlight) { const id = st.highlight; st.highlight = null; NX.jumpMsg(id, true); }
  const ta = NX.$(st.thFocus && NX.$('#th-input') ? '#th-input' : '#composer');
  st.thFocus = false;
  if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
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
NX.postMessage = (text, files = [], replyTo = null, channel = NX.state.chat.channel) => {
  const m = { id: NX.uid('m'), channel, user: NX.data.me, time: NX.now(), text, files, readBy: 0, replyTo };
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
      NX.sysMessage(`${NX.me().name}님이 이 메시지로 노드를 만들었습니다 #${t.id}`);
    });
  },
  attach(m) {
    NX.ui.pickTicket('노드에 메시지 첨부', `<blockquote class="quote"><b>${NX.user(m.user).name}</b> ${NX.ui.richText(m.text, true)}</blockquote>`, '첨부', (tid) => {
      NX.linkMessage(tid, m, '첨부');
      NX.sysMessage(`메시지가 노드에 첨부되었습니다 #${tid}`);
      NX.ui.toast(`${tid} 활동 기록에 추가되었습니다`, 'ok', `#/ticket/${tid}`);
    });
  },
  todo(m) {
    NX.ui.todoQuickAdd({ title: NX.stripTags(NX.mdPlain(m.text, 80)) || '', nodes: NX.tagsIn(m.text) });
  },
  copy(m) { try { navigator.clipboard.writeText(m.text); } catch (e) { /* 목업 */ } NX.ui.toast('메시지를 복사했습니다'); },
  del(m) { NX.data.messages = NX.data.messages.filter((x) => x !== m); NX.ui.toast('메시지를 삭제했습니다'); NX.render(); },
};
NX.msgMenu = (e, m) => {
  const mine = m.user === NX.data.me;
  NX.ctx.open(e, [
    { icon: 'reply', label: '답장', run: () => NX.msgAct.reply(m) },
    '-',
    { icon: 'ticket', label: '이 메시지로 노드 만들기', run: () => NX.msgAct.ticket(m) },
    { icon: 'clip', label: '기존 노드에 첨부', run: () => NX.msgAct.attach(m) },
    { icon: 'todo', label: 'Todo로 추가…', run: () => NX.msgAct.todo(m) },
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
NX.on('click', '[data-act=ch-sec]', (e, el) => { NX.state.chat.closed[el.dataset.k] = el.dataset.c !== '1'; NX.render(); });
NX.on('change', '[data-act=ch-scope]', (e, el) => { NX.state.chat.scope = el.value; NX.render(); });
NX.on('click', '[data-act=ch-unread]', () => { NX.state.chat.onlyUnread = !NX.state.chat.onlyUnread; NX.render(); });
NX.on('input', '[data-act=ch-q]', (e, el) => {
  if (e.isComposing) return;
  NX.state.chat.listQ = el.value; NX.render();
  const q = NX.$('[data-act=ch-q]'); q.focus(); q.setSelectionRange(q.value.length, q.value.length);
});
// 새 대화: 1:1 / 그룹(프로젝트 없이) / 프로젝트 채널
NX.on('click', '[data-act=new-chat]', () => {
  const others = NX.data.users.filter((u) => u.id !== NX.data.me);
  NX.ui.modal('새 대화', `<div class="seg wide" id="nc-type">${[['dm', '1:1 대화'], ['group', '그룹 대화'], ['channel', '프로젝트 채널']].map(([v, l], i) => `<button type="button" class="${i ? '' : 'on'}" data-act="nc-type" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="nc nc-dm"><label>상대<select name="peer">${others.map((u) => `<option value="${u.id}">${u.name}</option>`).join('')}</select></label></div>
    <div class="nc nc-group hidden"><label>그룹 이름<input name="gname" placeholder="예: 디자인 리뷰"></label><label class="lbl">참여자</label>
      <div class="chk-list">${others.map((u) => `<label class="chk"><input type="checkbox" class="cb" name="gm" value="${u.id}">${u.name}</label>`).join('')}</div>
      <p class="muted small">그룹 대화는 프로젝트에 속하지 않습니다.</p></div>
    <div class="nc nc-channel hidden"><label>프로젝트<select name="proj">${NX.data.projects.map((p) => `<option value="${p.id}" ${p.id === NX.state.project ? 'selected' : ''}>${p.key} · ${NX.esc(p.name)}</option>`).join('')}</select></label>
      <label>채널 이름<input name="cname" placeholder="예: nexus-design"></label></div>`, (m) => {
    const type = NX.$('#nc-type .on', m).dataset.v, val = (n) => m.querySelector(`[name=${n}]`).value.trim();
    let c;
    if (type === 'dm') {
      c = NX.data.channels.find((x) => x.type === 'dm' && x.members.includes(val('peer'))) || { id: `dm-${val('peer')}`, project: null, type: 'dm', members: [NX.data.me, val('peer')] };
      c.hidden = false;
    }
    else if (type === 'group') {
      const gm = NX.$$('[name=gm]:checked', m).map((x) => x.value);
      if (!val('gname') || !gm.length) { NX.ui.toast('그룹 이름과 참여자를 입력하세요', 'warn'); return false; }
      c = { id: NX.uid('g'), project: null, type: 'group', name: val('gname'), members: [NX.data.me, ...gm] };
    } else {
      if (!val('cname')) { NX.ui.toast('채널 이름을 입력하세요', 'warn'); return false; }
      c = { id: NX.uid('c'), project: val('proj'), type: 'channel', name: val('cname').replace(/^#/, ''), members: [...NX.project(val('proj')).members] };
    }
    if (!NX.data.channels.includes(c)) NX.data.channels.push(c);
    location.hash = `#/chat/${c.id}`;
  }, '시작');
});
NX.on('click', '[data-act=nc-type]', (e, el) => {
  const m = el.closest('.modal');
  NX.$$('[data-act=nc-type]', m).forEach((b) => b.classList.toggle('on', b === el));
  NX.$$('.nc', m).forEach((s) => s.classList.toggle('hidden', !s.classList.contains(`nc-${el.dataset.v}`)));
});
NX.on('click', '[data-act=new-channel]', () => NX.ui.modal('채널 추가', '<label>채널 이름<input name="name" placeholder="예: nexus-design"></label>', (md) => {
  const n = md.querySelector('[name=name]').value.trim().replace(/^#/, '');
  if (!n) return false;
  const c = { id: NX.uid('c'), project: NX.state.project, type: 'channel', name: n };
  NX.data.channels.push(c);
  location.hash = `#/chat/${c.id}`;
}, '추가'));
