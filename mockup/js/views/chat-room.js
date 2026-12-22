// 대화방 관리: 멤버 보기·초대·내보내기, 이름 변경, 알림 끄기, 나가기(1:1은 숨기기)
NX.curRoom = () => NX.data.channels.find((c) => c.id === NX.state.chat.channel);
NX.roomSys = (c, text) => NX.data.messages.push({ id: NX.uid('m'), channel: c.id, user: 'system', time: NX.now(), text, files: [], readBy: 0 });
// 같은 메뉴를 헤더 ⋯ 버튼과 대화 목록 우클릭에서 쓴다
NX.roomMenu = (e, c, withOpen) => {
  const dm = NX.isPersonal(c), self = c.type === 'self';
  NX.state.chat.memRoom = c.id;
  NX.ctx.open(e, [
    ...(withOpen && c.id !== NX.state.chat.channel ? [{ icon: 'arrowR', label: '대화 열기', run: () => { location.hash = `#/chat/${c.id}`; } }, '-'] : []),
    ...(c.unread ? [{ icon: 'check', label: '읽음으로 표시', run: () => { c.unread = 0; NX.render(); } }] : []),
    ...(self ? [] : [{ icon: 'users', label: `멤버 보기 (${c.members.length}명)`, run: () => NX.roomMembers(c) },
      { icon: 'userPlus', label: dm ? '사람 추가해 그룹 만들기' : '멤버 초대', run: () => NX.roomMembers(c, true) }]),
    ...(dm ? [] : [{ icon: 'edit', label: '대화방 이름 변경', run: () => NX.roomRename(c) }]),
    { icon: c.muted ? 'bell' : 'bellOff', label: c.muted ? '알림 다시 켜기' : '이 대화방 알림 끄기', run: () => { c.muted = !c.muted; NX.ui.toast(c.muted ? '이 대화방 알림을 껐습니다' : '알림을 다시 켰습니다', 'ok'); NX.render(); } },
    '-',
    dm ? { icon: 'x', label: '대화 숨기기', danger: true, run: () => NX.roomLeave(c) } : { icon: 'logout', label: '대화방 나가기', danger: true, run: () => NX.roomLeave(c) },
  ], NX.esc(NX.chName(c)));
};
NX.on('click', '[data-act=room-menu]', (e, el) => { const r = el.getBoundingClientRect(); NX.roomMenu({ preventDefault() {}, clientX: r.right - 230, clientY: r.bottom + 6 }, NX.curRoom()); });
NX.on('contextmenu', '.ch-item', (e, el) => NX.roomMenu(e, NX.data.channels.find((c) => c.id === el.getAttribute('href').split('/')[2]), true));
NX.on('click', '[data-act=room-members]', () => NX.roomMembers(NX.curRoom()));
NX.memRoom = () => NX.data.channels.find((c) => c.id === NX.state.chat.memRoom) || NX.curRoom();
NX.roomMembers = (c, focusAdd) => {
  NX.state.chat.memRoom = c.id;
  const dm = c.type === 'dm', others = NX.data.users.filter((u) => !c.members.includes(u.id));
  NX.ui.modal(`${NX.esc(NX.chName(c))} 멤버 ${c.members.length}명`, `<div class="mem-list">${c.members.map((u) => `<div class="mem-row">${NX.ui.avatar(u, 28)}<span class="grow"><b>${NX.user(u).name}</b>
      <span class="muted small">${u === NX.data.me ? '나' : NX.user(u).role}</span></span>${!dm && u !== NX.data.me ? `<button class="btn sm ghost" data-act="room-kick" data-u="${u}">내보내기</button>` : ''}</div>`).join('')}</div>
    ${others.length ? `<label class="lbl">${dm ? '사람을 추가하면 새 그룹 대화가 만들어집니다' : '멤버 초대'}</label>
    <div class="mem-add"><select name="add">${others.map((u) => `<option value="${u.id}">${u.name} · ${u.role}</option>`).join('')}</select><button class="btn sm primary" data-act="room-add">${NX.icon('userPlus', 13)}${dm ? '그룹 만들기' : '초대'}</button></div>
    ${c.type === 'channel' ? '<p class="muted small">프로젝트 팀원이 아니어도 이 채널에만 초대할 수 있습니다.</p>' : ''}` : '<p class="muted small">모든 사용자가 이미 참여 중입니다.</p>'}`, () => {}, '닫기');
  if (focusAdd) setTimeout(() => { const s = NX.$('#modal-root [name=add]'); if (s) s.focus(); }, 40);
};
NX.on('click', '[data-act=room-add]', () => {
  const c = NX.memRoom(), u = NX.$('#modal-root [name=add]').value;
  if (c.type === 'dm') {   // 1:1에 사람을 더하면 원래 1:1은 그대로 두고 새 그룹을 만든다
    const g = { id: NX.uid('g'), project: null, type: 'group', name: [...c.members, u].map((x) => NX.user(x).name).join(', '), members: [...c.members, u] };
    NX.data.channels.push(g); NX.roomSys(g, '그룹 대화가 만들어졌습니다');
    NX.ui.closeModal(); location.hash = `#/chat/${g.id}`; return;
  }
  c.members.push(u); NX.roomSys(c, `${NX.me().name}님이 ${NX.user(u).name}님을 초대했습니다`);
  NX.ui.toast(`${NX.user(u).name}님을 초대했습니다`, 'ok'); NX.render(); NX.roomMembers(c);
});
NX.on('click', '[data-act=room-kick]', (e, el) => {
  const c = NX.memRoom(), u = el.dataset.u;
  c.members = c.members.filter((x) => x !== u);
  NX.roomSys(c, `${NX.me().name}님이 ${NX.user(u).name}님을 내보냈습니다`);
  NX.render(); NX.roomMembers(c);
});
NX.roomRename = (c) => NX.ui.modal('대화방 이름 변경', `<label>이름<input name="n" value="${NX.esc(c.name)}"></label>`, (m) => {
  const n = m.querySelector('[name=n]').value.trim().replace(/^#/, '');
  if (!n) return false;
  NX.roomSys(c, `${NX.me().name}님이 이름을 '${n}'(으)로 바꿨습니다`); c.name = n;
}, '저장');
// 나가기: 그룹·채널은 멤버에서 빠지고, 1:1은 목록에서 숨긴다. 토스트의 되돌리기로 복구
NX.roomLeave = (c) => {
  const dm = NX.isPersonal(c);
  if (dm) c.hidden = true;
  else { c.members = c.members.filter((x) => x !== NX.data.me); NX.roomSys(c, `${NX.me().name}님이 나갔습니다`); }
  NX.state.chat.lastLeft = c.id;
  NX.ui.toast(`${NX.esc(NX.chName(c))} ${dm ? '대화를 숨겼습니다' : '대화방에서 나갔습니다'} <button class="link-btn light" data-act="room-undo">되돌리기</button>`, 'ok');
  if (c.id !== NX.state.chat.channel) { NX.render(); return; }   // 목록에서 다른 방을 나가면 지금 대화는 그대로
  const next = NX.myChannels()[0];
  if (next) location.hash = `#/chat/${next.id}`;
};
NX.on('click', '[data-act=room-undo]', () => {
  const c = NX.data.channels.find((x) => x.id === NX.state.chat.lastLeft);
  if (!c) return;
  c.hidden = false;
  if (!c.members.includes(NX.data.me)) { c.members.push(NX.data.me); NX.roomSys(c, `${NX.me().name}님이 다시 들어왔습니다`); }
  location.hash = `#/chat/${c.id}`; NX.render();
});
