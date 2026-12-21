// 해시 라우터 + 수신 메시지 시뮬레이션 (실제로는 WebSocket으로 수신)
NX.render = () => {
  const [route, ...params] = location.hash.replace(/^#\/?/, '').split('/');
  const r = NX.views[route] ? route : 'dashboard', view = NX.views[r];
  const key = `${r}/${params.join('/')}/${NX.state.project}`, changed = key !== NX.state.viewKey;
  NX.state.route = r; NX.state.viewKey = key;
  NX.menuClose();
  const html = view.render(...params);
  NX.$('#app').innerHTML = view.bare ? html : NX.shell(r, html);
  if (view.after) view.after(...params);
  NX.motion.apply(changed);
  NX.peek.render(false);   // 열려 있는 미리보기도 최신 데이터로 갱신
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
  NX.ui.push('이서연 · #nexus-frontend', m.text, '#/chat/c2');
  const viewing = NX.state.route === 'chat' && NX.state.chat.channel === 'c2';
  if (viewing) { NX.render(); return; }
  NX.data.channels.find((c) => c.id === 'c2').unread += 1;
  NX.ui.refreshBell();
};
setTimeout(NX.simIncoming, 15000);

if (!location.hash) location.hash = '#/login'; else NX.render();
