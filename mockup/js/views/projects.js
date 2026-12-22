// 프로젝트: 생성, 팀원 할당 (관리자)
NX.views.projects = {
  render() {
    const cur = NX.project();
    return `<div class="page-head"><h1>프로젝트</h1><span class="muted small">카드를 누르면 해당 프로젝트로 전환됩니다</span><span class="grow"></span><button class="btn primary sm" data-act="proj-new">${NX.icon('plus', 14)}새 프로젝트</button></div>
    <div class="proj-grid">${NX.data.projects.map((p) => {
      const ts = NX.data.tickets.filter((t) => t.project === p.id), done = ts.filter(NX.isDone).length;
      return `<div class="card proj ${p.id === cur.id ? 'sel' : ''}" data-act="proj-pick" data-id="${p.id}"><div class="proj-key">${p.key}</div><h3>${NX.esc(p.name)}</h3>
        <p class="proj-desc">${NX.esc(p.desc || '설명이 없습니다')}</p>
        <div class="avatars">${p.members.map((u) => NX.ui.avatar(u, 26)).join('')}</div>
        <div class="small muted">노드 ${ts.length}건 · 완료 ${done}건 · 컬럼 ${p.statuses.length}개</div>${NX.ui.progressBar(ts.length ? Math.round((done / ts.length) * 100) : 0)}</div>`;
    }).join('')}</div>
    <div class="card"><div class="card-head"><h3><span class="pcard-key">${cur.key}</span>${NX.esc(cur.name)} 정보</h3><button class="btn sm ghost" data-act="proj-edit">${NX.icon('edit', 13)}수정</button></div>
      <div class="md-body proj-about">${cur.desc ? NX.md(cur.desc) : '<span class="muted">프로젝트 설명이 없습니다</span>'}</div></div>
    <div class="card"><div class="card-head"><h3>${NX.esc(cur.name)} 팀원 <span class="col-cnt">${cur.members.length}</span></h3>
        <button class="btn sm primary" data-act="proj-invite">${NX.icon('userPlus', 13)}멤버 초대</button></div>
      <div class="pm-list">${cur.members.map((u) => { const user = NX.user(u), open = NX.data.tickets.filter((t) => t.project === cur.id && t.assignee === u && !NX.isDone(t)).length;
        return `<div class="mem-row" data-flash="pm-${u}">${NX.ui.avatar(u, 30)}<span class="grow"><b>${user.name}</b><span class="muted small">${user.role}${u === NX.data.me ? ' · 나' : ''}</span></span>
          <span class="muted small">진행 중 노드 ${open}건</span>${u === NX.data.me ? '' : `<button class="btn sm ghost" data-act="proj-kick" data-u="${u}">${NX.icon('x', 12)}내보내기</button>`}</div>`; }).join('')}</div>
      <p class="muted small">초대하면 프로젝트 채널에도 자동으로 참여합니다. 내보내도 그 사람이 담당한 노드는 그대로 남습니다.</p></div>`;
  },
};
NX.on('click', '[data-act=proj-pin]', (e, el) => {
  const p = NX.project(el.dataset.id);
  p.pinned = !p.pinned;
  NX.ui.toast(`${p.key} ${p.pinned ? '즐겨찾기에 추가' : '즐겨찾기에서 제거'}했습니다`, 'ok');
  NX.render();
});
NX.on('input', '[data-act=home-q]', (e, el) => {
  if (e.isComposing) return;
  NX.state.home.q = el.value; NX.render();
  const q = NX.$('[data-act=home-q]'); q.focus(); q.setSelectionRange(q.value.length, q.value.length);
});
NX.on('click', '[data-act=home-view]', (e, el) => { NX.state.home.view = el.dataset.v; NX.render(); });
NX.on('click', '[data-act=home-all]', () => { NX.state.home.all = !NX.state.home.all; NX.render(); });
NX.on('click', '[data-act=proj-pick]', (e, el) => {
  if (e.target.closest('[data-act=proj-pin]') || NX.state.project === el.dataset.id) return;
  NX.state.project = el.dataset.id;
  NX.ui.toast(`${NX.project().key} · ${NX.esc(NX.project().name)} 프로젝트로 전환했습니다`, 'ok');
  NX.render();
});
NX.on('click', '[data-act=proj-edit]', () => {
  const p = NX.project();
  NX.ui.modal(`${p.key} 프로젝트 정보`, `<label>프로젝트 이름<input name="name" value="${NX.esc(p.name)}"></label>
    <label class="lbl">설명 <span class="muted small">마크다운 지원</span></label>${NX.ui.mdEditor('desc', p.desc || '', '프로젝트 목표, 범위, 일정 등', 6)}`, (m) => {
    const name = m.querySelector('[name=name]').value.trim();
    if (!name) { NX.ui.toast('이름을 입력하세요', 'warn'); return false; }
    p.name = name; p.desc = m.querySelector('[name=desc]').value.trim();
    NX.ui.toast('프로젝트 정보를 저장했습니다', 'ok');
  }, '저장');
});
// 멤버 초대: 검색해서 한 명씩 [초대]. 초대하면 프로젝트 채널에도 들어간다
NX.projSetMember = (p, u, on) => {
  p.members = on ? [...new Set([...p.members, u])] : p.members.filter((x) => x !== u);
  NX.data.channels.filter((c) => c.project === p.id).forEach((c) => { c.members = on ? [...new Set([...c.members, u])] : c.members.filter((x) => x !== u); });
};
NX.projInviteModal = (q = '') => {
  const p = NX.project(), others = NX.data.users.filter((u) => !p.members.includes(u.id) && (!q || u.name.includes(q)));
  NX.ui.modal(`${p.key} 멤버 초대`, `<div class="fsearch wide">${NX.icon('search', 13)}<input placeholder="이름으로 찾기" value="${NX.esc(q)}" data-act="pi-q"></div>
    <div class="mem-list">${others.map((u) => `<div class="mem-row">${NX.ui.avatar(u.id, 28)}<span class="grow"><b>${u.name}</b><span class="muted small">${u.role}</span></span>
      <button class="btn sm primary" data-act="pi-add" data-u="${u.id}">${NX.icon('userPlus', 12)}초대</button></div>`).join('') || NX.ui.empty('users', q ? '검색 결과가 없습니다' : '초대할 수 있는 사람이 없습니다')}</div>`, () => {}, '닫기');
};
NX.on('click', '[data-act=mem-pill]', (e, el) => { if (el.dataset.u !== NX.data.me) el.classList.toggle('on'); });
NX.on('click', '[data-act=proj-invite]', () => NX.projInviteModal());
NX.on('input', '[data-act=pi-q]', (e, el) => { if (e.isComposing) return; const v = el.value; NX.projInviteModal(v); const i = NX.$('[data-act=pi-q]'); i.focus(); i.setSelectionRange(v.length, v.length); });
NX.on('click', '[data-act=pi-add]', (e, el) => {
  const p = NX.project(), u = el.dataset.u;
  NX.projSetMember(p, u, true);
  NX.ui.toast(`${NX.user(u).name}님을 ${p.key}에 초대했습니다`, 'ok');
  NX.motion.mark(`pm-${u}`); NX.render(); NX.projInviteModal(NX.$('[data-act=pi-q]') ? NX.$('[data-act=pi-q]').value : '');
});
NX.on('click', '[data-act=proj-kick]', (e, el) => {
  const p = NX.project(), u = el.dataset.u;
  NX.projSetMember(p, u, false);
  NX.ui.toast(`${NX.user(u).name}님을 ${p.key}에서 내보냈습니다 <button class="link-btn light" data-act="proj-undo" data-u="${u}">되돌리기</button>`, 'ok');
  NX.render();
});
NX.on('click', '[data-act=proj-undo]', (e, el) => { NX.projSetMember(NX.project(), el.dataset.u, true); NX.render(); });
NX.on('click', '[data-act=proj-new]', () => NX.ui.modal('새 프로젝트', `<label>프로젝트 이름<input name="name" placeholder="예: 모바일 결재"></label>
  <label>키 (노드 번호 앞에 붙음)<input name="key" placeholder="예: PAY" maxlength="5"></label>
  <label class="lbl">설명 <span class="muted small">마크다운 지원</span></label>${NX.ui.mdEditor('desc', '', '프로젝트 목표, 범위, 일정 등', 4)}
  <label class="lbl">팀원 <span class="muted small">눌러서 추가·제외</span></label><div class="mem-pills">${NX.data.users.map((u) => `<button type="button" class="mem-pill ${u.id === NX.data.me ? 'on' : ''}" data-act="mem-pill" data-u="${u.id}">${NX.ui.avatar(u.id, 20)}${u.name}${NX.icon('check', 12, 'mp-ck')}</button>`).join('')}</div>
  <p class="muted small">기본 컬럼(할 일 / 진행 중 / 완료)과 #키-general 채널이 함께 만들어집니다.</p>`, (m) => {
  const name = m.querySelector('[name=name]').value.trim(), key = m.querySelector('[name=key]').value.trim().toUpperCase();
  if (!name || !/^[A-Z]{2,5}$/.test(key)) { NX.ui.toast('이름과 영문 2~5자 키를 입력하세요', 'warn'); return false; }
  if (NX.data.projects.some((p) => p.key === key)) { NX.ui.toast('이미 사용 중인 키입니다', 'warn'); return false; }
  const id = NX.uid('p');
  NX.data.projects.push({ id, key, name, desc: m.querySelector('[name=desc]').value.trim(), pinned: true, members: [...new Set([NX.data.me, ...NX.$$('.mem-pill.on', m).map((x) => x.dataset.u)])],
    statuses: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'done', name: '완료', done: true }] });
  NX.data.seq[id] = 1;
  NX.data.channels.push({ id: NX.uid('c'), project: id, type: 'channel', name: `${key.toLowerCase()}-general`, members: [...NX.project(id).members] });
  NX.state.project = id;
  NX.ui.toast(`${key} 프로젝트가 생성되었습니다`, 'ok');
}, '생성'));
