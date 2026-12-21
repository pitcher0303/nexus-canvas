// 홈 대시보드: 프로젝트(즐겨찾기·검색·카드/목록), 요약, 내 노드, 오늘 할 일, 스프린트, 최근 대화
NX.state.home = { q: '', all: false, view: 'card' };
NX.projStats = (p) => {
  const ts = NX.data.tickets.filter((t) => t.project === p.id), done = ts.filter(NX.isDone).length, today = NX.d(0);
  return { ts, pct: ts.length ? Math.round((done / ts.length) * 100) : 0,
    mine: ts.filter((t) => t.assignee === NX.data.me && !NX.isDone(t)).length,
    unr: NX.data.channels.filter((c) => c.project === p.id).reduce((n, c) => n + (c.unread || 0), 0),
    sp: NX.sprints(p.id).find((s) => today >= s.start && today <= s.end) };
};
NX.projColor = (p) => ['#5b5bf0', '#0891b2', '#db2777', '#ea580c', '#16a34a', '#9333ea', '#0d9488', '#ca8a04'][NX.data.projects.indexOf(p) % 8];
NX.views.dashboard = {
  // 프로젝트가 많아져도: 즐겨찾기 먼저 + 활동(안 읽음·내 노드) 순 정렬, 기본 6개만, 검색, 카드/목록 전환
  projects() {
    const h = NX.state.home, mine = NX.data.projects.filter((p) => p.members.includes(NX.data.me));
    const score = (p) => { const s = NX.projStats(p); return (p.pinned ? 1000 : 0) + s.unr * 10 + s.mine; };
    const list = mine.filter((p) => !h.q || `${p.key} ${p.name} ${p.desc || ''}`.toLowerCase().includes(h.q.toLowerCase())).sort((a, b) => score(b) - score(a));
    const LIMIT = h.view === 'card' ? 6 : 8, shown = h.all || h.q ? list : list.slice(0, LIMIT);
    const star = (p) => `<span class="pin-btn ${p.pinned ? 'on' : ''}" data-act="proj-pin" data-id="${p.id}" title="${p.pinned ? '즐겨찾기 해제' : '즐겨찾기'}">${NX.icon('star', 14)}</span>`;
    const card = (p) => { const s = NX.projStats(p), on = p.id === NX.state.project;
      return `<button class="pcard ${on ? 'on' : ''}" data-act="proj-pick" data-id="${p.id}" style="--c:${NX.projColor(p)}">
        <div class="pcard-top"><span class="pcard-key">${p.key}</span>${on ? `<span class="tag on">${NX.icon('check', 11)}보는 중</span>` : ''}<span class="grow"></span>${star(p)}</div>
        <b class="pcard-name">${NX.esc(p.name)}</b><span class="pcard-desc">${NX.esc(p.desc || '')}</span>
        <div class="pcard-meta"><span>${NX.icon('ticket', 13)}내 노드 ${s.mine}</span><span class="${s.unr ? 'hot' : ''}">${NX.icon('chat', 13)}안 읽음 ${s.unr}</span><span>${NX.icon('gantt', 13)}${s.sp ? s.sp.name : '스프린트 없음'}</span>
          <span class="grow"></span><span class="avatars stack">${p.members.slice(0, 4).map((u) => NX.ui.avatar(u, 20)).join('')}</span></div>
        <div class="pcard-prog">${NX.ui.progressBar(s.pct)}</div></button>`; };
    const row = (p) => { const s = NX.projStats(p);
      return `<button class="prow ${p.id === NX.state.project ? 'on' : ''}" data-act="proj-pick" data-id="${p.id}" style="--c:${NX.projColor(p)}">${star(p)}<span class="pcard-key">${p.key}</span>
        <b class="ellipsis">${NX.esc(p.name)}</b><span class="muted ellipsis grow">${NX.esc(p.desc || '')}</span><span class="prow-n">${NX.icon('ticket', 12)}${s.mine}</span>
        <span class="prow-n ${s.unr ? 'hot' : ''}">${NX.icon('chat', 12)}${s.unr}</span><span class="prow-p">${NX.ui.progressBar(s.pct)}</span></button>`; };
    return `<div class="sec-h"><h3>${NX.icon('folder', 16)}내 프로젝트 <span class="col-cnt">${mine.length}</span></h3>
      <div class="fsearch">${NX.icon('search', 13)}<input placeholder="프로젝트 검색" value="${NX.esc(h.q)}" data-act="home-q"></div><span class="grow"></span>
      ${NX.ui.seg([['card', '카드'], ['list', '목록']], h.view, 'home-view')}
      <button class="btn sm ghost" data-act="proj-new">${NX.icon('plus', 13)}새 프로젝트</button></div>
    ${h.view === 'card' ? `<div class="proj-strip">${shown.map(card).join('')}</div>` : `<div class="card prow-list">${shown.map(row).join('')}</div>`}
    ${!shown.length ? NX.ui.empty('folder', '검색 결과가 없습니다') : ''}
    ${list.length > LIMIT && !h.q ? `<button class="more-btn" data-act="home-all">${NX.icon('chevD', 13, h.all ? 'up' : '')}${h.all ? '접기' : `나머지 ${list.length - LIMIT}개 더 보기`}</button>` : ''}
    <p class="muted small sec-note">${NX.icon('star', 11)} 즐겨찾기한 프로젝트가 먼저 나오고, 그다음은 안 읽은 메시지와 내 노드가 많은 순입니다.</p>`;
  },
  render() {
    const me = NX.data.me, today = NX.d(0);
    const mine = NX.data.tickets.filter((t) => t.assignee === me && !NX.isDone(t));
    const todos = NX.data.todos.filter((t) => t.date === today);
    const sp = NX.sprints().find((s) => today >= s.start && today <= s.end);
    const spT = sp ? NX.data.tickets.filter((t) => NX.sprintOf(t) === sp) : [];
    const spDone = spT.filter(NX.isDone).length;
    const recent = NX.data.messages.filter((m) => m.user !== 'system' && NX.data.channels.find((c) => c.id === m.channel).project === NX.state.project).slice(-5).reverse();
    const unread = NX.data.channels.reduce((n, c) => n + (c.unread || 0), 0);
    const spPct = spT.length ? Math.round((spDone / spT.length) * 100) : 0;
    const stat = (icon, color, label, value, sub, href) => `<a class="stat card" href="${href}" style="--c:${color}"><span class="stat-ic">${NX.icon(icon, 20)}</span>
      <div><div class="stat-v">${value}</div><div class="stat-l">${label}</div></div><span class="muted small stat-sub">${sub}</span></a>`;
    return `<div class="page-head"><div><h1>안녕하세요, ${NX.me().name}님</h1><p class="muted sub-title">${NX.today.toLocaleDateString('ko-KR', { dateStyle: 'full' })}</p></div></div>
    ${NX.views.dashboard.projects(me, today)}
    <div class="sec-h"><h3>${NX.icon('zap', 16)}${NX.esc(NX.project().name)} 요약</h3></div>
    <div class="stats">
      ${stat('ticket', '#4f46e5', '진행 중인 내 노드', mine.length, `마감 임박 ${mine.filter((t) => t.due && NX.diffDays(today, t.due) <= 2).length}건`, '#/kanban')}
      ${stat('todo', '#16a34a', '오늘 할 일', `${todos.filter((t) => t.done).length}/${todos.length}`, '완료 / 전체', '#/calendar')}
      ${stat('gantt', '#9333ea', sp ? `${sp.name} 진행률` : '스프린트', `${spPct}%`, sp ? `${NX.diffDays(today, sp.end)}일 남음` : '-', '#/schedule')}
      ${stat('chat', '#ea580c', '안 읽은 메시지', unread, '채널 + 노드 스레드', '#/chat')}
    </div>
    <div class="grid-2">
      <div class="card"><div class="card-head"><h3>내 노드</h3><span class="muted small">전체 프로젝트 · ${mine.length}건</span></div>
        ${mine.map((t) => `<a class="row-link" href="#/ticket/${t.id}"><b class="tid">${t.id}</b><span class="grow ellipsis">${NX.esc(t.title)}</span>${NX.ui.statusBadge(t)}<span class="muted small">${t.due ? '~' + NX.fmt(t.due) : '-'}</span></a>`).join('')}</div>
      <div class="card"><div class="card-head"><h3>오늘 할 일</h3><a href="#/calendar" class="small">캘린더 →</a></div>
        ${todos.map(NX.ui.todoRow).join('') || '<p class="muted">오늘 할 일이 없습니다</p>'}</div>
      <div class="card"><div class="card-head"><h3>${sp ? `${sp.name} 진행 현황` : '진행 중인 스프린트 없음'}</h3><a href="#/schedule" class="small">일정관리 →</a></div>
        ${sp ? `<p class="muted small">${NX.fmt(sp.start)} ~ ${NX.fmt(sp.end)} · ${NX.diffDays(today, sp.end)}일 남음</p>
        <div class="big-progress">${NX.ui.progressBar(spT.length ? Math.round((spDone / spT.length) * 100) : 0)}</div>
        <p class="small">${spDone} / ${spT.length} 노드 완료</p>
        ${spT.filter((t) => !NX.isDone(t)).slice(0, 4).map((t) => `<a class="row-link" href="#/ticket/${t.id}"><b class="tid">${t.id}</b><span class="grow ellipsis">${NX.esc(t.title)}</span>${NX.ui.avatar(t.assignee, 20)}</a>`).join('')}` : ''}</div>
      <div class="card"><div class="card-head"><h3>최근 대화</h3><a href="#/chat" class="small">채팅 →</a></div>
        ${recent.map((m) => `<a class="row-link" href="#/chat/${m.channel}">${NX.ui.avatar(m.user, 22)}<span class="grow ellipsis">${NX.ui.richText(m.text, true)}</span><span class="muted small">${m.time}</span></a>`).join('')}</div>
    </div>`;
  },
};
