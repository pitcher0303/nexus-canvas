// 홈 대시보드: 내 티켓, 오늘 할 일, 현재 스프린트, 최근 대화
NX.views.dashboard = {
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
    <div class="sec-h"><h3>${NX.icon('folder', 16)}내 프로젝트</h3><span class="muted small">카드를 누르면 해당 프로젝트로 전환됩니다</span></div>
    <div class="proj-strip">${NX.data.projects.map((p, i) => {
      const ts = NX.data.tickets.filter((t) => t.project === p.id), done = ts.filter(NX.isDone).length;
      const myOpen = ts.filter((t) => t.assignee === me && !NX.isDone(t)).length;
      const unr = NX.data.channels.filter((c) => c.project === p.id).reduce((n, c) => n + (c.unread || 0), 0);
      const sp2 = NX.sprints(p.id).find((s) => today >= s.start && today <= s.end), on = p.id === NX.state.project;
      return `<button class="pcard ${on ? 'on' : ''}" data-act="proj-pick" data-id="${p.id}" style="--c:${['#5b5bf0', '#0891b2', '#db2777', '#ea580c'][i % 4]}">
        <div class="pcard-top"><span class="pcard-key">${p.key}</span>${on ? `<span class="tag on">${NX.icon('check', 11)}보는 중</span>` : ''}<span class="grow"></span><span class="avatars stack">${p.members.slice(0, 4).map((u) => NX.ui.avatar(u, 22)).join('')}</span></div>
        <b class="pcard-name">${NX.esc(p.name)}</b>
        <div class="pcard-meta"><span>${NX.icon('ticket', 13)}내 티켓 ${myOpen}</span><span>${NX.icon('chat', 13)}안 읽음 ${unr}</span><span>${NX.icon('gantt', 13)}${sp2 ? sp2.name : '스프린트 없음'}</span></div>
        <div class="pcard-prog">${NX.ui.progressBar(ts.length ? Math.round((done / ts.length) * 100) : 0)}</div></button>`;
    }).join('')}<button class="pcard add" data-act="proj-new">${NX.icon('plus', 20)}<span>새 프로젝트</span></button></div>
    <div class="sec-h"><h3>${NX.icon('zap', 16)}${NX.esc(NX.project().name)} 요약</h3></div>
    <div class="stats">
      ${stat('ticket', '#4f46e5', '진행 중인 내 티켓', mine.length, `마감 임박 ${mine.filter((t) => t.due && NX.diffDays(today, t.due) <= 2).length}건`, '#/kanban')}
      ${stat('todo', '#16a34a', '오늘 할 일', `${todos.filter((t) => t.done).length}/${todos.length}`, '완료 / 전체', '#/calendar')}
      ${stat('gantt', '#9333ea', sp ? `${sp.name} 진행률` : '스프린트', `${spPct}%`, sp ? `${NX.diffDays(today, sp.end)}일 남음` : '-', '#/schedule')}
      ${stat('chat', '#ea580c', '안 읽은 메시지', unread, '채널 + 티켓 스레드', '#/chat')}
    </div>
    <div class="grid-2">
      <div class="card"><div class="card-head"><h3>내 티켓</h3><span class="muted small">전체 프로젝트 · ${mine.length}건</span></div>
        ${mine.map((t) => `<a class="row-link" href="#/ticket/${t.id}"><b class="tid">${t.id}</b><span class="grow ellipsis">${NX.esc(t.title)}</span>${NX.ui.statusBadge(t)}<span class="muted small">${t.due ? '~' + NX.fmt(t.due) : '-'}</span></a>`).join('')}</div>
      <div class="card"><div class="card-head"><h3>오늘 할 일</h3><a href="#/calendar" class="small">캘린더 →</a></div>
        ${todos.map(NX.ui.todoRow).join('') || '<p class="muted">오늘 할 일이 없습니다</p>'}</div>
      <div class="card"><div class="card-head"><h3>${sp ? `${sp.name} 진행 현황` : '진행 중인 스프린트 없음'}</h3><a href="#/schedule" class="small">일정관리 →</a></div>
        ${sp ? `<p class="muted small">${NX.fmt(sp.start)} ~ ${NX.fmt(sp.end)} · ${NX.diffDays(today, sp.end)}일 남음</p>
        <div class="big-progress">${NX.ui.progressBar(spT.length ? Math.round((spDone / spT.length) * 100) : 0)}</div>
        <p class="small">${spDone} / ${spT.length} 티켓 완료</p>
        ${spT.filter((t) => !NX.isDone(t)).slice(0, 4).map((t) => `<a class="row-link" href="#/ticket/${t.id}"><b class="tid">${t.id}</b><span class="grow ellipsis">${NX.esc(t.title)}</span>${NX.ui.avatar(t.assignee, 20)}</a>`).join('')}` : ''}</div>
      <div class="card"><div class="card-head"><h3>최근 대화</h3><a href="#/chat" class="small">채팅 →</a></div>
        ${recent.map((m) => `<a class="row-link" href="#/chat/${m.channel}">${NX.ui.avatar(m.user, 22)}<span class="grow ellipsis">${NX.ui.richText(m.text, true)}</span><span class="muted small">${m.time}</span></a>`).join('')}</div>
    </div>`;
  },
};
