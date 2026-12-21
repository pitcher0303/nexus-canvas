// 프로젝트: 생성, 팀원 할당 (관리자)
NX.views.projects = {
  render() {
    const cur = NX.project();
    return `<div class="page-head"><h1>프로젝트</h1><span class="muted small">카드를 누르면 해당 프로젝트로 전환됩니다</span><span class="grow"></span><button class="btn primary sm" data-act="proj-new">${NX.icon('plus', 14)}새 프로젝트</button></div>
    <div class="proj-grid">${NX.data.projects.map((p) => {
      const ts = NX.data.tickets.filter((t) => t.project === p.id), done = ts.filter(NX.isDone).length;
      return `<div class="card proj ${p.id === cur.id ? 'sel' : ''}" data-act="proj-pick" data-id="${p.id}"><div class="proj-key">${p.key}</div><h3>${NX.esc(p.name)}</h3>
        <div class="avatars">${p.members.map((u) => NX.ui.avatar(u, 26)).join('')}</div>
        <div class="small muted">티켓 ${ts.length}건 · 완료 ${done}건 · 컬럼 ${p.statuses.length}개</div>${NX.ui.progressBar(ts.length ? Math.round((done / ts.length) * 100) : 0)}</div>`;
    }).join('')}</div>
    <div class="card"><div class="card-head"><h3>${NX.esc(cur.name)} 팀원</h3><span class="muted small">체크하면 팀원으로 할당되고 프로젝트 채널에 참여합니다</span></div>
      <table class="tbl"><thead><tr><th style="width:40px"></th><th>이름</th><th>권한</th><th>진행 중인 담당 티켓</th></tr></thead><tbody>
      ${NX.data.users.map((u) => `<tr><td><input type="checkbox" class="cb" data-act="proj-member" data-u="${u.id}" ${cur.members.includes(u.id) ? 'checked' : ''}></td>
        <td>${NX.ui.avatar(u.id, 22)} ${u.name}</td><td>${u.role}</td>
        <td>${NX.data.tickets.filter((t) => t.project === cur.id && t.assignee === u.id && !NX.isDone(t)).length}건</td></tr>`).join('')}</tbody></table></div>`;
  },
};
NX.on('click', '[data-act=proj-pick]', (e, el) => {
  if (NX.state.project === el.dataset.id) return;
  NX.state.project = el.dataset.id;
  NX.ui.toast(`${NX.project().key} · ${NX.esc(NX.project().name)} 프로젝트로 전환했습니다`, 'ok');
  NX.render();
});
NX.on('change', '[data-act=proj-member]', (e, el) => {
  const p = NX.project(), u = el.dataset.u;
  p.members = el.checked ? [...p.members, u] : p.members.filter((x) => x !== u);
  NX.ui.toast(`${NX.user(u).name}님이 ${p.key}에 ${el.checked ? '할당' : '해제'}되었습니다`, 'ok');
  NX.render();
});
NX.on('click', '[data-act=proj-new]', () => NX.ui.modal('새 프로젝트', `<label>프로젝트 이름<input name="name" placeholder="예: 모바일 결재"></label>
  <label>키 (티켓 번호 앞에 붙음)<input name="key" placeholder="예: PAY" maxlength="5"></label>
  <label>팀원</label><div class="chk-list">${NX.data.users.map((u) => `<label class="chk"><input type="checkbox" name="m" value="${u.id}" ${u.id === NX.data.me ? 'checked' : ''}>${u.name}</label>`).join('')}</div>
  <p class="muted small">기본 컬럼(할 일 / 진행 중 / 완료)과 #키-general 채널이 함께 만들어집니다.</p>`, (m) => {
  const name = m.querySelector('[name=name]').value.trim(), key = m.querySelector('[name=key]').value.trim().toUpperCase();
  if (!name || !/^[A-Z]{2,5}$/.test(key)) { NX.ui.toast('이름과 영문 2~5자 키를 입력하세요', 'warn'); return false; }
  if (NX.data.projects.some((p) => p.key === key)) { NX.ui.toast('이미 사용 중인 키입니다', 'warn'); return false; }
  const id = NX.uid('p');
  NX.data.projects.push({ id, key, name, members: NX.$$('[name=m]:checked', m).map((x) => x.value),
    statuses: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'done', name: '완료', done: true }] });
  NX.data.seq[id] = 1;
  NX.data.channels.push({ id: NX.uid('c'), project: id, type: 'channel', name: `${key.toLowerCase()}-general` });
  NX.state.project = id;
  NX.ui.toast(`${key} 프로젝트가 생성되었습니다`, 'ok');
}, '생성'));
