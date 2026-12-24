// 홈: 왼쪽 = 프로젝트 목록(즐겨찾기·검색·활동순, 스크롤), 오른쪽 = 고른 프로젝트의 요약
NX.state.home = { q: '' };
NX.projStats = (p) => {
  const ts = NX.data.tickets.filter((t) => t.project === p.id), done = ts.filter(NX.isDone).length, today = NX.d(0);
  return { ts, pct: ts.length ? Math.round((done / ts.length) * 100) : 0,
    mine: ts.filter((t) => t.assignee === NX.data.me && !NX.isDone(t)).length,
    unr: NX.data.channels.filter((c) => c.project === p.id && (c.members || []).includes(NX.data.me)).reduce((n, c) => n + (c.unread || 0), 0),
    sp: NX.sprints(p.id).find((s) => today >= s.start && today <= s.end) };
};
NX.projColor = (p) => ['#5b5bf0', '#0891b2', '#db2777', '#ea580c', '#16a34a', '#9333ea', '#0d9488', '#ca8a04'][NX.data.projects.indexOf(p) % 8];
NX.views.dashboard = {
  projList() {
    const h = NX.state.home, mine = NX.data.projects.filter((p) => p.members.includes(NX.data.me));
    const score = (p) => { const s = NX.projStats(p); return s.unr * 10 + s.mine; };
    const list = mine.filter((p) => !h.q || `${p.key} ${p.name} ${p.desc || ''}`.toLowerCase().includes(h.q.toLowerCase())).sort((a, b) => score(b) - score(a));
    const row = (p) => { const s = NX.projStats(p);
      return `<button class="prow ${p.id === NX.state.project ? 'on' : ''}" data-act="proj-pick" data-id="${p.id}" style="--c:${NX.projColor(p)}">
        <span class="pcard-key">${p.key}</span><span class="prow-txt"><b class="ellipsis">${NX.esc(p.name)}</b><span class="prow-sub">${NX.ui.progressBar(s.pct)}${s.mine ? `<span>${NX.icon('ticket', 11)}${s.mine}</span>` : ''}</span></span>
        ${s.unr ? `<span class="cnt">${s.unr}</span>` : ''}<span class="pin-btn ${p.pinned ? 'on' : ''}" data-act="proj-pin" data-id="${p.id}" title="${p.pinned ? '즐겨찾기 해제' : '즐겨찾기'}">${NX.icon('star', 13)}</span></button>`; };
    const pinned = list.filter((p) => p.pinned), rest = list.filter((p) => !p.pinned);
    return `<aside class="home-proj card"><div class="hp-head"><h3>${NX.icon('folder', 15)}내 프로젝트<span class="col-cnt">${mine.length}</span></h3>
        <button class="icon-btn bordered" data-act="proj-new" title="새 프로젝트">${NX.icon('plus', 14)}</button></div>
      <div class="fsearch">${NX.icon('search', 13)}<input placeholder="프로젝트 검색" value="${NX.esc(h.q)}" data-act="home-q"></div>
      <div class="hp-list">${pinned.length ? `<div class="hp-sec">${NX.icon('star', 11)}즐겨찾기</div>${pinned.map(row).join('')}` : ''}
        ${rest.length ? `<div class="hp-sec">${NX.icon('zap', 11)}활동순</div>${rest.map(row).join('')}` : ''}${list.length ? '' : NX.ui.empty('folder', '검색 결과가 없습니다')}</div>
      <p class="muted small hp-note">별을 누르면 즐겨찾기에 고정됩니다. 나머지는 안 읽은 메시지와 내 노드가 많은 순입니다.</p></aside>`;
  },
  render() {
    const me = NX.data.me, today = NX.d(0), p = NX.project(), s = NX.projStats(p);
    const mine = s.ts.filter((t) => t.assignee === me && !NX.isDone(t)), allMine = NX.data.tickets.filter((t) => t.assignee === me && !NX.isDone(t)).length;
    const todos = NX.data.todos.filter((t) => NX.todoOn(t, today)), sp = s.sp;
    const spT = sp ? s.ts.filter((t) => NX.sprintOf(t) === sp) : [], spDone = spT.filter(NX.isDone).length;
    const pch = NX.myChannels().filter((c) => c.project === p.id);
    const recent = NX.data.messages.filter((m) => m.user !== 'system' && pch.some((c) => c.id === m.channel)).slice(-5).reverse();
    const stat = (icon, color, label, value, sub, href) => `<a class="stat card" href="${href}" style="--c:${color}"><span class="stat-ic">${NX.icon(icon, 20)}</span>
      <div><div class="stat-v">${value}</div><div class="stat-l">${label}</div></div><span class="muted small stat-sub">${sub}</span></a>`;
    const link = (href, icon, l) => `<a class="btn sm ghost" href="${href}">${NX.icon(icon, 13)}${l}</a>`;
    return `<div class="home">${NX.views.dashboard.projList()}<section class="home-main">
      <div class="home-greet"><h1>안녕하세요, ${NX.me().name}님</h1><span class="muted">${NX.today.toLocaleDateString('ko-KR', { dateStyle: 'full' })} · 전체 프로젝트에서 진행 중인 내 노드 ${allMine}건</span></div>
      <div class="card proj-hero" data-flash="hero-${p.id}" style="--c:${NX.projColor(p)}"><div class="ph-top"><span class="pcard-key">${p.key}</span><h2>${NX.esc(p.name)}</h2>
          <span class="avatars stack">${p.members.slice(0, 5).map((u) => NX.ui.avatar(u, 24)).join('')}</span><span class="grow"></span>
          ${link('#/kanban', 'kanban', '칸반')}${link('#/schedule', 'gantt', '일정')}${link('#/calendar', 'calendar', '캘린더')}${pch[0] ? link(`#/chat/${pch[0].id}`, 'chat', '채팅') : ''}</div>
        <div class="ph-desc md-body">${p.desc ? NX.md(p.desc) : '<span class="muted">프로젝트 설명이 없습니다</span>'}</div></div>
      <div class="stats">
        ${stat('ticket', '#4f46e5', '이 프로젝트의 내 노드', mine.length, `마감 임박 ${mine.filter((t) => t.due && NX.diffDays(today, t.due) <= 2).length}건`, '#/kanban')}
        ${stat('todo', '#16a34a', '오늘 할 일', `${todos.filter((t) => t.done).length}/${todos.length}`, '완료 / 전체', '#/calendar')}
        ${stat('gantt', '#9333ea', sp ? `${sp.name} 진행률` : '스프린트', `${spT.length ? Math.round((spDone / spT.length) * 100) : 0}%`, sp ? `${NX.diffDays(today, sp.end)}일 남음` : '-', '#/schedule')}
        ${stat('chat', '#ea580c', '안 읽은 메시지', s.unr + NX.thUnread(p.id), '채널 + 스레드', pch[0] ? `#/chat/${pch[0].id}` : '#/chat')}</div>
      <div class="grid-2">
        <div class="card"><div class="card-head"><h3>내 노드</h3><span class="muted small">${mine.length}건</span></div>
          ${mine.map((t) => `<a class="row-link" href="#/ticket/${t.id}" data-node="${t.id}"><b class="tid">${t.id}</b><span class="grow ellipsis">${NX.esc(t.title)}</span>${NX.ui.statusBadge(t)}${NX.ui.due(t)}</a>`).join('') || NX.ui.empty('ticket', '진행 중인 내 노드가 없습니다')}</div>
        <div class="card"><div class="card-head"><h3>오늘 할 일</h3><span class="grow"></span>${NX.ui.overdueBtn()}<a href="#/calendar" class="small">캘린더 ${NX.icon('arrowR', 12)}</a></div>
          ${todos.map(NX.ui.todoRow).join('') || NX.ui.empty('todo', '오늘 할 일이 없습니다')}</div>
        <div class="card"><div class="card-head"><h3>${sp ? `${sp.name} 진행 현황` : '진행 중인 스프린트 없음'}</h3><a href="#/schedule" class="small">일정관리 ${NX.icon('arrowR', 12)}</a></div>
          ${sp ? `<p class="muted small">${NX.fmt(sp.start)} ~ ${NX.fmt(sp.end)} · ${spDone} / ${spT.length} 노드 완료</p><div class="big-progress">${NX.ui.progressBar(spT.length ? Math.round((spDone / spT.length) * 100) : 0)}</div>
          ${spT.filter((t) => !NX.isDone(t)).slice(0, 4).map((t) => `<a class="row-link" href="#/ticket/${t.id}" data-node="${t.id}"><b class="tid">${t.id}</b><span class="grow ellipsis">${NX.esc(t.title)}</span>${NX.ui.avatar(t.assignee, 20)}</a>`).join('')}` : NX.ui.empty('gantt', '스프린트가 없습니다')}</div>
        <div class="card"><div class="card-head"><h3>최근 대화</h3></div>
          ${recent.map((m) => `<a class="row-link" href="#/chat/${m.channel}">${NX.ui.avatar(m.user, 22)}<span class="grow ellipsis">${NX.ui.richText(m.text, true)}</span><span class="muted small">${m.time}</span></a>`).join('') || NX.ui.empty('chat', '최근 대화가 없습니다')}</div>
      </div></section></div>`;
  },
};
