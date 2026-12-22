// 해시 라우터 + 수신 메시지 시뮬레이션 (실제로는 WebSocket으로 수신)
// 다시 그려도 스크롤을 유지할 영역 (채팅 메시지 목록은 각 화면의 after()가 맨 아래로 맞춘다)
NX.scrollAreas = ['.content', '.board-wrap', '.g-right', '.g-left', '.ch-list', '.hp-list', '.home-main', '.cal-side', '.th-inbox', '.activity'];
NX.render = () => {
  const [route, ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const r = NX.views[route] ? route : 'dashboard', view = NX.views[r];
  const key = `${r}/${params.join('/')}/${NX.state.project}`, changed = key !== NX.state.viewKey;
  NX.state.route = r; NX.state.viewKey = key;
  // 스레드 작은 창을 펼친 채 채팅으로 오면 같은 스레드를 채팅 옆 패널로 옮긴다 (다른 작은 창은 채팅을 나가면 다시 보인다)
  if (r === 'chat' && NX.thWin.id) { NX.state.chat.thread = NX.thWin.id; NX.mini.close(NX.mini.active); }
  NX.menuClose();
  // 같은 화면을 다시 그릴 때(고정·필터·상태 변경 등)는 스크롤 위치를 그대로 유지한다. 다른 화면으로 갈 때만 맨 위에서 시작
  const keep = !changed ? NX.scrollAreas.map((s) => { const el = NX.$(s); return el && [el.scrollTop, el.scrollLeft]; }) : [];
  const html = view.render(...params);
  NX.$('#app').innerHTML = view.bare ? html : NX.shell(r, html);
  if (view.after) view.after(...params);
  keep.forEach((p, i) => { const el = p && NX.$(NX.scrollAreas[i]); if (el) { el.scrollTop = p[0]; el.scrollLeft = p[1]; } });
  NX.motion.apply(changed);
  NX.peek.render(false);   // 열려 있는 미리보기도 최신 데이터로 갱신
  NX.thWin.render();       // 떠 있는 스레드 창도 갱신
  NX.ui.refreshBell();
};
window.addEventListener('hashchange', NX.render);

NX.simIncoming = () => {
  if (NX.state.route === 'login') { setTimeout(NX.simIncoming, 5000); return; }
  const m = NX.M('c2', 'u2', NX.now(), '@김민준 #NX-105 파일 첨부 용량 제한은 몇 MB로 할까요?', { readBy: 0 });
  NX.data.messages.push(m);
  NX.motion.mark(m.id, 'fresh');
  NX.linkMessage('NX-105', m, '언급');
  NX.data.notifications.unshift({ id: NX.uid('n'), type: 'mention', text: '이서연님이 #nexus-frontend에서 회원님을 멘션했습니다', time: '방금', day: 0, read: false, link: '#/chat/c2' });
  NX.ui.push('이서연 · #nexus-frontend', m.text, '#/chat/c2', { kind: 'room', id: 'c2' });
  const viewing = NX.state.route === 'chat' && NX.state.chat.channel === 'c2';
  if (viewing) { NX.render(); return; }
  NX.data.channels.find((c) => c.id === 'c2').unread += 1;
  NX.ui.refreshBell(); NX.mini.render();   // 그 방이 작은 창으로 떠 있으면 바로 보인다
};
setTimeout(NX.simIncoming, 15000);
// 스레드 새 답글 시뮬레이션: 채팅 메뉴·스레드 모아보기 숫자 + 알림
NX.simThread = () => {
  if (NX.state.route === 'login') { setTimeout(NX.simThread, 5000); return; }
  const th = NX.threadFor('NX-104');
  const m = NX.M(th.id, 'u4', NX.now(), '@김민준 최근 본 노드 정렬 기준은 열람 시각으로 할게요. 확인 부탁드려요', { readBy: 0 });
  NX.data.messages.push(m); NX.linkMessage('NX-104', m, '스레드'); NX.motion.mark(m.id, 'fresh');
  const viewing = NX.state.route === 'chat' && NX.state.chat.thread === 'NX-104';
  if (!viewing) th.unread = (th.unread || 0) + 1;
  NX.data.notifications.unshift({ id: NX.uid('n'), type: 'thread', text: '최유나님이 NX-104 스레드에 답글을 남겼습니다', time: '방금', day: 0, read: false, link: '#/chat/th-NX-104' });
  NX.ui.push('최유나 · NX-104 스레드', m.text, '#/chat/th-NX-104', { kind: 'thread', id: 'NX-104' });
  if (NX.state.route === 'chat') NX.render(); else { NX.ui.refreshBell(); NX.mini.render(); }
};
setTimeout(NX.simThread, 30000);

if (!location.hash) location.hash = '#/login'; else NX.render();
