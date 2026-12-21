// 알림함: 탭이 닫혀 있던 동안의 알림 보관, 필터, 알림 설정
NX.state.notiFilter = 'all';
NX.views.notifications = {
  render() {
    const f = NX.state.notiFilter;
    const list = NX.data.notifications.filter((n) => f === 'all' || (f === 'unread' && !n.read) || n.type === f);
    const prefs = [['bell', '브라우저 알림', 'Nexus Canvas 탭이 열려 있을 때 OS 알림으로 표시', true], ['mail', '중요 알림 메일', '멘션, 할당, 마감 1일 전 알림을 사내 메일로 발송', true],
      ['ticket', '티켓 상태 변경', '내가 담당하거나 참여한 티켓의 상태가 바뀌면 알림', true], ['chat', '채널의 모든 메시지', '멘션이 없어도 채널 메시지마다 알림', false]];
    return `<div class="page-head"><h1>알림</h1>
      ${NX.ui.seg([['all', '전체'], ['unread', '안 읽음'], ['mention', '멘션'], ['ticket', '티켓'], ['assign', '할당'], ['due', '마감']], f, 'noti-f')}
      <span class="grow"></span><button class="btn sm ghost" data-act="noti-all">${NX.icon('check', 14)}모두 읽음 처리</button></div>
    <div class="card noti-list">${list.map((n) => `<a class="noti ${n.read ? '' : 'unread'}" href="${n.link}" data-act="noti-open" data-id="${n.id}">
      ${NX.ui.notiIcon(n.type)}<span class="grow">${NX.esc(n.text)}</span><span class="muted small">${n.time}</span>${n.read ? '' : '<i class="unread-dot"></i>'}</a>`).join('') || NX.ui.empty('inbox', '알림이 없습니다')}</div>
    <div class="card"><div class="card-head"><h3>알림 설정</h3></div>
      ${prefs.map(([ic, l, d, on]) => `<label class="pref"><span class="pref-ic">${NX.icon(ic, 16)}</span><span class="grow"><b>${l}</b><span class="muted small">${d}</span></span>
        <input type="checkbox" class="switch" ${on ? 'checked' : ''}></label>`).join('')}
      <p class="muted small notice">${NX.icon('alert', 14)}폐쇄망이라 외부 푸시 서버를 쓸 수 없어, 브라우저 탭이 모두 닫혀 있으면 브라우저 알림을 받지 못합니다. 그동안의 알림은 이 화면에 모이고, 중요 알림은 사내 메일로도 발송됩니다.</p>
      <button class="btn sm ghost" data-act="noti-test">${NX.icon('bell', 14)}브라우저 알림 테스트</button></div>`;
  },
};
NX.on('click', '[data-act=noti-f]', (e, el) => { NX.state.notiFilter = el.dataset.v; NX.render(); });
NX.on('click', '[data-act=noti-all]', () => { NX.data.notifications.forEach((n) => { n.read = true; }); NX.render(); });
NX.on('click', '[data-act=noti-open]', (e, el) => { NX.data.notifications.find((n) => n.id === el.dataset.id).read = true; NX.ui.refreshBell(); });
NX.on('click', '[data-act=noti-test]', () => NX.ui.push('Nexus', '브라우저 알림 테스트입니다', '#/notifications'));
