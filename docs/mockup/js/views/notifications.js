// 알림: [알림함] 날짜별 묶음 + 15개씩 더 보기, [설정] 별도 탭
NX.state.noti = { f: 'all', limit: 15 };
NX.dayLabel = (d) => (d === 0 ? '오늘' : d === 1 ? '어제' : d < 7 ? `${d}일 전` : `${NX.fmt(NX.d(-d))}`);
NX.views.notifications = {
  render(tab) {
    const all = NX.data.notifications, unread = all.filter((n) => !n.read).length;
    return `<div class="page-head"><h1>알림</h1>
      <div class="tabs">${[['', 'inbox', '알림함', unread], ['settings', 'settings', '알림 설정', 0]].map(([v, icon, l, n]) => `<a class="tab ${(tab || '') === v ? 'on' : ''}" href="#/notifications${v ? `/${v}` : ''}">${NX.icon(icon, 14)}${l}${n ? `<span class="cnt">${n}</span>` : ''}</a>`).join('')}</div></div>
    ${tab === 'settings' ? NX.views.notifications.settings() : NX.views.notifications.inbox()}`;
  },
  inbox() {
    const s = NX.state.noti, all = NX.data.notifications;
    const types = [['all', '전체'], ['unread', '안 읽음'], ['mention', '멘션'], ['thread', '스레드'], ['ticket', '노드'], ['assign', '할당'], ['due', '마감']];
    const cnt = (v) => all.filter((n) => v === 'all' || (v === 'unread' ? !n.read : n.type === v)).length;
    const list = all.filter((n) => s.f === 'all' || (s.f === 'unread' ? !n.read : n.type === s.f));
    const shown = list.slice(0, s.limit), days = [...new Set(shown.map((n) => n.day))];
    return `<div class="noti-bar">${types.map(([v, l]) => `<button class="fchip ${s.f === v ? 'on' : ''}" data-act="noti-f" data-v="${v}" style="--c:#5b5bf0">${l}<span class="fcnt">${cnt(v)}</span></button>`).join('')}
      <span class="grow"></span><button class="btn sm ghost" data-act="noti-all">${NX.icon('check', 14)}모두 읽음</button></div>
    <div class="card noti-list">${days.map((d) => `<div class="noti-day"><span>${NX.dayLabel(d)}</span><i></i></div>
      ${shown.filter((n) => n.day === d).map((n) => `<a class="noti ${n.read ? '' : 'unread'}" href="${n.link}" data-act="noti-open" data-id="${n.id}" data-flash="${n.id}">
        ${NX.ui.notiIcon(n.type)}<span class="grow">${NX.esc(n.text)}</span><span class="muted small">${n.time}</span>${n.read ? '' : '<i class="unread-dot"></i>'}</a>`).join('')}`).join('') || NX.ui.empty('inbox', '알림이 없습니다')}
      ${list.length > s.limit ? `<button class="more-btn" data-act="noti-more">${NX.icon('chevD', 13)}이전 알림 더 보기 <span class="muted">(${list.length - s.limit}개 남음)</span></button>` : list.length ? '<div class="noti-end muted small">모든 알림을 확인했습니다</div>' : ''}</div>`;
  },
  settings() {
    const prefs = [['bell', '브라우저 알림', 'Nexus Canvas 탭이 열려 있을 때 OS 알림으로 표시', true], ['mail', '중요 알림 메일', '멘션, 할당, 마감 1일 전 알림을 사내 메일로 발송', true],
      ['ticket', '노드 상태 변경', '내가 담당하거나 참여한 노드의 상태가 바뀌면 알림', true], ['chat', '채널의 모든 메시지', '멘션이 없어도 채널 메시지마다 알림', false], ['dm', '1:1 · 그룹 대화', '프로젝트 밖 대화의 새 메시지 알림', true]];
    return `<div class="card settings-card"><div class="card-head"><h3>받을 알림</h3></div>
      ${prefs.map(([ic, l, d, on]) => `<label class="pref"><span class="pref-ic">${NX.icon(ic, 16)}</span><span class="grow"><b>${l}</b><span class="muted small">${d}</span></span><input type="checkbox" class="switch" ${on ? 'checked' : ''}></label>`).join('')}</div>
    <div class="card settings-card"><div class="card-head"><h3>방해 금지</h3></div>
      <label class="pref"><span class="pref-ic">${NX.icon('clock', 16)}</span><span class="grow"><b>업무 시간 외 알림 끄기</b><span class="muted small">평일 19:00 ~ 08:00, 주말</span></span><input type="checkbox" class="switch"></label>
      <p class="muted small notice">${NX.icon('alert', 14)}폐쇄망이라 외부 푸시 서버를 쓸 수 없어, 브라우저 탭이 모두 닫혀 있으면 브라우저 알림을 받지 못합니다. 그동안의 알림은 알림함에 모이고, 중요 알림은 사내 메일로도 발송됩니다.</p>
      <button class="btn sm ghost" data-act="noti-test">${NX.icon('bell', 14)}브라우저 알림 테스트</button></div>`;
  },
};
NX.on('click', '[data-act=noti-f]', (e, el) => { Object.assign(NX.state.noti, { f: el.dataset.v, limit: 15 }); NX.render(); });
NX.on('click', '[data-act=noti-more]', () => { NX.state.noti.limit += 15; NX.render(); });
NX.on('click', '[data-act=noti-all]', () => { NX.data.notifications.forEach((n) => { n.read = true; }); NX.render(); });
NX.on('click', '[data-act=noti-open]', (e, el) => { NX.data.notifications.find((n) => n.id === el.dataset.id).read = true; NX.ui.refreshBell(); });
NX.on('click', '[data-act=noti-test]', () => NX.ui.push('Nexus Canvas', '브라우저 알림 테스트입니다', '#/notifications'));
