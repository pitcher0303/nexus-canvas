// 공통 UI 조각: 아바타, 배지, 노드 칩, 리치 텍스트, Todo 행
NX.ui = {};
NX.ui.notiIcon = (type) => {
  const m = { mention: ['at', '#4f46e5'], ticket: ['ticket', '#0891b2'], assign: ['user', '#d97706'], due: ['clock', '#dc2626'], thread: ['thread', '#9333ea'] }[type] || ['bell', '#64748b'];
  return `<span class="noti-ic" style="--c:${m[1]}">${NX.icon(m[0], 15)}</span>`;
};
NX.ui.empty = (icon, text) => `<div class="empty">${NX.icon(icon, 22)}<span>${text}</span></div>`;
NX.ui.palette = ['#64748b', '#2563eb', '#9333ea', '#ea580c', '#0891b2', '#be185d'];
NX.ui.stColor = (t) => {
  const p = NX.project(t.project), i = p.statuses.findIndex((s) => s.id === t.status);
  return p.statuses[i] && p.statuses[i].done ? '#16a34a' : NX.ui.palette[Math.max(i, 0) % NX.ui.palette.length];
};
NX.ui.avatar = (uid, size = 24) => {
  const u = NX.user(uid);
  return `<span class="avatar" style="background:${u.color};width:${size}px;height:${size}px;font-size:${Math.round(size * 0.45)}px" title="${NX.esc(u.name)}">${NX.esc(u.name[0])}</span>`;
};
NX.ui.statusBadge = (t) => `<span class="badge" style="--c:${NX.ui.stColor(t)}">${NX.esc(NX.status(t).name)}</span>`;
NX.ui.prio = (p) => `<span class="prio prio-${{ 높음: 'h', 보통: 'm', 낮음: 'l' }[p]}">${p}</span>`;
NX.ui.ticketChip = (id) => {
  const t = NX.ticket(id);
  if (!t) return `#${NX.esc(id)}`;
  return `<a class="tchip" href="#/ticket/${t.id}" data-node="${t.id}" style="--c:${NX.ui.stColor(t)}"><b>${t.id}</b>${NX.esc(t.title)}<span class="badge" style="--c:${NX.ui.stColor(t)}">${NX.esc(NX.status(t).name)}</span></a>`;
};
// 마감일 표시: 지남(빨강) / 2일 이내(주황) / 여유(회색)
NX.ui.due = (t) => {
  if (!t.due) return '<span class="due muted">일정 없음</span>';
  const left = NX.diffDays(NX.d(0), t.due), done = NX.isDone(t);
  const cls = done ? '' : left < 0 ? 'late' : left <= 2 ? 'soon' : '';
  return `<span class="due ${cls}" title="마감 ${t.due}">${NX.icon('calendar', 12)}${NX.fmt(t.due)}${!done && left < 0 ? ` · ${-left}일 지남` : ''}</span>`;
};
NX.ui.progressBar = (pct) => (pct === null ? '' : `<span class="pbar"><i style="width:${pct}%"></i></span><span class="pct">${pct}%</span>`);
// #NX-123 → 노드 카드, @이름 → 멘션 (plain=true면 링크 없이 강조만)
NX.ui.richText = (text, plain) => (plain ? NX.md(NX.mdPlain(text, 200), { plain: true }) : NX.md(text));
// Todo 행: 체크박스는 완료 토글, 나머지 영역 클릭은 상세 미리보기
// Todo 행: [체크] [제목 / 아래 줄: 날짜 · 연결 노드]. 좁은 곳(노드 상세 옆 등)에서도 제목이 세로로 찌그러지지 않게 두 줄 구조
NX.ui.todoRow = (t) => {
  const links = NX.todoLinks(t);
  return `<div class="todo-row ${t.done ? 'done' : ''}" data-flash="${t.id}" data-act="peek-todo" data-id="${t.id}" data-todo="${t.id}">
  <input type="checkbox" class="cb" data-act="todo-toggle" data-id="${t.id}" ${t.done ? 'checked' : ''}>
  <div class="todo-body"><span class="todo-title">${NX.esc(t.title)}</span>
    <span class="todo-meta"><span class="${NX.isRange(t) ? 'todo-range' : ''}">${NX.icon('calendar', 11)}${NX.isRange(t) ? `${NX.fmt(t.date)}~${NX.fmt(t.end)}` : NX.fmt(t.date)}</span>
    ${links.slice(0, 3).map((x) => `<a class="tid" href="#/ticket/${x}" data-node="${x}">${x}</a>`).join('')}${links.length > 3 ? `<span class="tag">+${links.length - 3}</span>` : ''}</span></div></div>`;
};
// 노드 여러 개 고르기 (Todo 연결용): 검색 + 누르면 켜고 끄는 목록
NX.ui.nodePicker = (name, sel = []) => `<div class="npick" data-name="${name}">
  <div class="npick-top">${NX.icon('search', 13)}<input placeholder="노드 번호·제목 검색" data-act="npick-q"><span class="npick-n muted small">${sel.length}개 선택</span></div>
  <div class="npick-list">${NX.treeOrder().map((t) => `<button type="button" class="npick-i ${sel.includes(t.id) ? 'on' : ''}" data-act="npick" data-id="${t.id}" style="padding-left:${10 + NX.ancestors(t.id).length * 16}px">
    <span class="npick-box">${NX.icon('check', 11)}</span><b class="tid">${t.id}</b><span class="ellipsis grow">${NX.esc(t.title)}</span>${NX.ui.statusBadge(t)}</button>`).join('')}</div></div>`;
NX.ui.pickedNodes = (root) => NX.$$('.npick-i.on', root).map((b) => b.dataset.id);
NX.on('click', '[data-act=npick]', (e, el) => {
  el.classList.toggle('on');
  const p = el.closest('.npick'); p.querySelector('.npick-n').textContent = `${NX.ui.pickedNodes(p).length}개 선택`;
});
NX.on('input', '[data-act=npick-q]', (e, el) => {
  const q = el.value.toLowerCase();
  NX.$$('.npick-i', el.closest('.npick')).forEach((b) => { b.style.display = !q || b.textContent.toLowerCase().includes(q) ? '' : 'none'; });
});
// Todo 추가 후 공통 토스트 (중복이면 addTodo가 이미 안내함)
NX.ui.todoAdded = (r, where = '오늘 Todo') => { if (!r.dup) { NX.ui.toast(`${where}에 추가되었습니다`, 'ok', '#/calendar'); NX.motion.mark(r.todo.id); } };
NX.ui.ticketOptions = (sel) => NX.treeOrder().map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>
  ${'\u3000'.repeat(NX.ancestors(t.id).length)}${t.id} ${NX.esc(t.title)}${NX.isDone(t) ? ' (완료)' : ''}</option>`).join('');
NX.ui.seg = (items, cur, act) => `<div class="seg">${items.map(([v, l]) => `<button class="${cur === v ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;

// 모달 / 토스트 / 브라우저 알림
NX.ui.modal = (title, body, onOk, okLabel = '확인') => {
  NX.$('#modal-root').innerHTML = `<div class="modal-bg"><div class="modal"><div class="modal-head"><h3>${title}</h3><button class="icon-btn" data-act="modal-close" title="닫기">${NX.icon('x', 18)}</button></div>
    <div class="modal-body">${body}</div>
    <div class="modal-foot"><button class="btn ghost" data-act="modal-close">취소</button><button class="btn primary" data-act="modal-ok">${okLabel}</button></div></div></div>`;
  NX.ui._ok = onOk;
  const first = NX.$('#modal-root input:not([type=checkbox]):not([type=radio]), #modal-root select');
  if (first) setTimeout(() => first.focus(), 30);
};
// 닫힘 애니메이션이 끝난 뒤 제거
NX.ui.closeModal = () => {
  const bg = NX.$('#modal-root .modal-bg');
  NX.ui._ok = null;
  if (!bg) return;
  bg.classList.add('closing');
  setTimeout(() => { if (bg.parentNode) bg.parentNode.removeChild(bg); }, 160);
};
NX.on('click', '[data-act=modal-close]', NX.ui.closeModal);
NX.on('click', '.modal-bg', (e, el) => { if (e.target === el) NX.ui.closeModal(); });
NX.on('click', '[data-act=modal-ok]', () => {
  const keep = NX.ui._ok && NX.ui._ok(NX.$('#modal-root .modal')) === false;
  if (!keep) { NX.ui.closeModal(); NX.render(); }
});
NX.on('keydown', '.modal input', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); NX.$('[data-act=modal-ok]').click(); } });
NX.ui.dismiss = (el, ms) => setTimeout(() => { el.classList.add('leaving'); setTimeout(() => el.remove(), 220); }, ms);
NX.ui.toast = (text, kind = 'info', link) => {
  const el = document.createElement('div');
  const ic = { ok: 'check', warn: 'alert', info: 'zap' }[kind] || 'zap';
  el.className = `toast ${kind}`;
  el.innerHTML = `<span class="toast-ic">${NX.icon(ic, 15)}</span><span class="grow">${link ? `<a href="${link}">${text}</a>` : text}</span>`;
  NX.$('#toast-root').appendChild(el);
  NX.ui.dismiss(el, 3800);
};
NX.ui.toastReopen = (list) => (list || []).forEach((a) => NX.ui.toast(`완료된 ${a.id}이(가) 다시 열렸습니다 (Reopened)`, 'warn', `#/ticket/${a.id}`));
// 폐쇄망: WebSocket 수신 → Notification API. 목업에서는 화면 우하단에 OS 알림 모양으로 표시
// mini = { kind: 'room' | 'thread', id } 이면 누를 때 화면 이동 대신 작은 창으로 연다 (채팅 화면에서는 그 대화로 이동)
NX.ui.push = (title, body, link, mini) => {
  const el = document.createElement('div');
  el.className = 'toast push';
  const open = mini ? `data-act="push-open" data-kind="${mini.kind}" data-id="${mini.id}" data-link="${link}"` : '';
  el.innerHTML = `<a href="${mini ? 'javascript:void 0' : link}" ${open}><div class="push-app"><span class="logo-mark xs">${NX.icon('layers', 11)}</span>Nexus Canvas · 브라우저 알림<span class="grow"></span>지금</div><b>${NX.esc(title)}</b><div class="push-body">${NX.ui.richText(body, true)}</div></a>`;
  NX.$('#toast-root').appendChild(el);
  NX.ui.dismiss(el, 6500);
  NX.motion.ring();
  try {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') new Notification(title, { body });
    else if (Notification.permission === 'default') Notification.requestPermission();
  } catch (e) { /* 목업: 무시 */ }
};
NX.on('click', '[data-act=push-open]', (e, el) => {
  e.preventDefault();
  if (NX.state.route === 'chat') { location.hash = el.dataset.link; return; }
  NX.mini.open(el.dataset.kind, el.dataset.id);
  el.closest('.toast').remove();
});
NX.ui.refreshBell = () => {
  const n = NX.data.notifications.filter((x) => !x.read).length, b = NX.$('#bell-count');
  if (b) { b.textContent = n; b.style.display = n ? '' : 'none'; }
};

// 마크다운 편집기: 작성/미리보기 탭 + 서식 버튼 (노드 설명, 채팅 마크다운 모드 공용)
NX.ui.mdEditor = (name, value = '', ph = '', rows = 6) => `<div class="md-ed" data-mode="write">
  <div class="md-ed-tabs"><button type="button" class="on" data-act="md-tab" data-v="write">작성</button><button type="button" data-act="md-tab" data-v="preview">미리보기</button>
    <span class="grow"></span>${NX.mdTools.map(([v, icon, tip]) => `<button type="button" class="icon-btn sm" data-act="md-ins" data-v="${NX.esc(v)}" title="${tip}">${NX.icon(icon, 14)}</button>`).join('')}</div>
  <textarea name="${name}" rows="${rows}" placeholder="${ph}">${NX.esc(value)}</textarea>
  <div class="md-prev"></div></div>`;
NX.on('click', '[data-act=md-tab]', (e, el) => {
  const ed = el.closest('.md-ed'), ta = ed.querySelector('textarea');
  ed.dataset.mode = el.dataset.v;
  NX.$$('[data-act=md-tab]', ed).forEach((b) => b.classList.toggle('on', b === el));
  if (el.dataset.v === 'preview') ed.querySelector('.md-prev').innerHTML = ta.value.trim() ? NX.md(ta.value) : '<span class="muted">미리볼 내용이 없습니다</span>';
  else ta.focus();
});
NX.on('click', '[data-act=md-ins]', (e, el) => NX.mdInsert(el.closest('.md-ed, .composer-box').querySelector('textarea'), el.dataset.v));
// 노드 생성 모달 (상단 + 노드, 채팅 메시지, / 명령, # 메뉴가 함께 사용)
NX.ui.openCreateTicket = (title, onCreated, parent, desc) => {
  const p = NX.project();
  NX.ui.modal('새 노드', `<label>제목<input name="title" value="${NX.esc(title || '')}" placeholder="무엇을 해야 하나요?"></label>
    <div class="row-2"><label>상위 노드 (선택하면 하위 노드로 생성)<select name="parent"><option value="">없음 (대표 노드)</option>${NX.ui.ticketOptions(parent)}</select></label>
    <label>담당자<select name="assignee">${p.members.map((u) => `<option value="${u}">${NX.user(u).name}</option>`).join('')}</select></label></div>
    <label class="lbl">상세 내용 <span class="muted small">마크다운 지원</span></label>${NX.ui.mdEditor('desc', desc || '', '배경, 완료 조건, 참고 링크 등을 적어 주세요')}
    <p class="muted small">완료된 노드를 상위로 고르면 그 노드는 다시 열립니다.</p>`, (m) => {
    const v = (n) => m.querySelector(`[name=${n}]`).value.trim();
    if (!v('title')) { NX.ui.toast('제목을 입력하세요', 'warn'); return false; }
    let t;
    if (v('parent')) { const r = NX.addChild(v('parent'), v('title'), v('assignee'), v('desc')); t = r.ticket; NX.ui.toastReopen(r.reopened); }
    else t = NX.createTicket(p.id, v('title'), v('assignee'), v('desc'));
    NX.ui.toast(`${t.id} 노드가 생성되었습니다`, 'ok', `#/ticket/${t.id}`);
    if (onCreated) onCreated(t);
  }, '생성');
};
NX.ui.pickTicket = (title, body, okLabel, onPick) => NX.ui.modal(title,
  `${body}<label>노드<select name="tid">${NX.ui.ticketOptions()}</select></label>`,
  (m) => onPick(m.querySelector('[name=tid]').value), okLabel);
