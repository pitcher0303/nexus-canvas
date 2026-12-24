// 칸반: 다중 필터, 담당자·대표 노드별 스윔레인, 대표-하위 연결 표시(가족 색 + hover 강조), 카드 클릭 시 미리보기
NX.state.kanban = { mode: 'root', group: 'none', collapsed: {}, lines: true, f: { who: [], prio: '', due: '', sprint: '', root: '', q: '' } };
NX.rootOf = (t) => NX.ancestors(t.id)[0] || t;
NX.famColor = (t) => { const r = NX.rootOf(t), i = NX.roots(r.project).indexOf(r); return ['#6366f1', '#0ea5e9', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6'][Math.max(i, 0) % 6]; };
NX.kbMatch = (t) => {
  const f = NX.state.kanban.f, left = t.due ? NX.diffDays(NX.d(0), t.due) : null, sp = NX.sprintOf(t);
  if (f.who.length && !f.who.includes(t.assignee)) return false;
  if (f.prio && t.priority !== f.prio) return false;
  if (f.due === 'late' && !(left !== null && left < 0 && !NX.isDone(t))) return false;
  if (f.due === 'week' && !(left !== null && left >= 0 && left <= 7)) return false;
  if (f.due === 'none' && t.due) return false;
  if (f.sprint && (f.sprint === 'backlog' ? sp : !sp || sp.id !== f.sprint)) return false;
  if (f.root && NX.rootOf(t).id !== f.root) return false;
  if (f.q && !`${t.id} ${t.title}`.toLowerCase().includes(f.q.toLowerCase())) return false;
  return true;
};
NX.kbFilterCount = () => { const f = NX.state.kanban.f; return f.who.length + ['prio', 'due', 'sprint', 'root', 'q'].filter((k) => f[k]).length; };
NX.views.kanban = {
  render() {
    const p = NX.project(), k = NX.state.kanban, f = k.f, all = k.mode === 'all' || k.group === 'family';
    const pool = NX.data.tickets.filter((t) => t.project === p.id && (all || !t.parent));
    const vis = (t) => NX.kbMatch(t) || (!all && NX.descendants(t.id).some(NX.kbMatch));
    const opt = (list, cur) => list.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`).join('');
    const fsel = (key, label, list) => `<label class="fsel ${f[key] ? 'on' : ''}"><span>${label}</span><select data-act="kb-f" data-k="${key}">${opt([['', '전체'], ...list], f[key])}</select></label>`;
    const lanes = k.group === 'assignee' ? p.members.map((u) => ({ key: u, head: `${NX.ui.avatar(u, 24)}<b>${NX.user(u).name}</b>`, test: (t) => t.assignee === u }))
      : k.group === 'family' ? NX.roots(p.id).map((r) => ({ key: r.id, head: `<i class="fam-dot" style="--f:${NX.famColor(r)}"></i><b class="tid">${r.id}</b><b>${NX.esc(r.title)}</b>${NX.ui.progressBar(NX.progress(r.id))}`, test: (t) => NX.rootOf(t).id === r.id }))
        : [{ key: '', test: () => true }];
    return `<div class="sticky-head"><div class="page-head"><h1>${NX.esc(p.name)} 칸반</h1>
      ${NX.ui.seg([['root', '대표 노드만'], ['all', '전체 노드']], all ? 'all' : 'root', 'kb-mode')}
      <span class="seg-label">묶어 보기</span>${NX.ui.seg([['none', '상태'], ['assignee', '담당자별'], ['family', '대표 노드별']], k.group, 'kb-group')}
      <span class="grow"></span><button class="btn sm ghost" data-act="kb-cols">${NX.icon('sliders', 14)}컬럼 관리</button><button class="btn sm primary" data-act="quick-ticket">${NX.icon('plus', 14)}새 노드</button></div>
    <div class="filterbar">${NX.icon('filter', 14)}
      <div class="fsearch">${NX.icon('search', 13)}<input placeholder="번호·제목" value="${NX.esc(f.q)}" data-act="kb-q"></div>
      <div class="who" title="담당자 (여러 명 선택)">${p.members.map((u) => `<button class="who-btn ${f.who.includes(u) ? 'on' : ''}" data-act="kb-who" data-v="${u}">${NX.ui.avatar(u, 26)}</button>`).join('')}</div>
      ${fsel('prio', '우선순위', [['높음', '높음'], ['보통', '보통'], ['낮음', '낮음']])}
      ${fsel('due', '마감', [['late', '지남'], ['week', '7일 이내'], ['none', '일정 없음']])}
      ${fsel('sprint', '스프린트', [...NX.sprints(p.id).map((s) => [s.id, s.name]), ['backlog', '백로그']])}
      ${fsel('root', '대표 노드', NX.roots(p.id).map((r) => [r.id, `${r.id} ${r.title}`]))}
      ${NX.kbFilterCount() ? `<button class="btn sm ghost" data-act="kb-reset">${NX.icon('x', 13)}필터 ${NX.kbFilterCount()}개 지우기</button>` : ''}
      <span class="grow"></span>${all ? `<button class="fchip ${k.lines ? 'on' : ''}" data-act="kb-lines" style="--c:#5b5bf0" title="상위→하위 연결선">${NX.icon('link', 12)}연결선</button>` : ''}
      ${NX.ui.focusChip(all ? '카드 위쪽의 연결 표시를 누르면 같은 대표 노드가 계속 강조됩니다' : '카드의 핀을 누르면 강조가 고정되고, 전체 노드로 바꿔도 유지됩니다')}</div></div>
    ${NX.views.kanban.board(p, pool, vis, lanes, all)}`;
  },
  // 스윔레인: 담당자별 / 대표 노드별 행 × 상태 열. 그룹이 없으면 일반 칸반
  board(p, pool, vis, lanes, all) {
    const k = NX.state.kanban, grouped = !!lanes[0].key;
    const color = (s, i) => (s.done ? '#16a34a' : NX.ui.palette[i % NX.ui.palette.length]);
    const head = (s, n) => `<div class="col-head"><i class="col-dot"></i><b>${NX.esc(s.name)}</b><span class="col-cnt">${n}</span>${s.done ? `<span class="tag ok">${NX.icon('check', 11)}완료</span>` : ''}</div>`;
    const cell = (s, i, lane, withHead) => {
      const cards = pool.filter((t) => t.status === s.id && lane.test(t) && vis(t));
      return `<div class="col ${withHead ? '' : 'cell'}" data-drop="${s.id}" data-lane="${lane.key}" style="--c:${color(s, i)}">${withHead ? head(s, cards.length) : ''}
        <div class="col-body">${cards.map((t) => NX.views.kanban.card(t, !all)).join('') || '<div class="col-empty">여기로 끌어 놓기</div>'}</div></div>`;
    };
    const hl = k.focus ? 'fam-hl' : '';   // 고정 강조는 대표 노드만 / 전체 노드 어느 보기에서도 유지
    if (!grouped) return `<div class="board-wrap ${hl}"><div class="board">${p.statuses.map((s, i) => cell(s, i, lanes[0], true)).join('')}</div></div>`;
    return `<div class="board-wrap lanes ${hl}"><div class="lane-cols">${p.statuses.map((s, i) => `<div class="col-h" style="--c:${color(s, i)}">${head(s, pool.filter((t) => t.status === s.id && vis(t)).length)}</div>`).join('')}</div>
      ${lanes.map((l) => {
        const n = pool.filter((t) => l.test(t) && vis(t)).length, closed = k.collapsed[l.key];
        return `<div class="lane ${closed ? 'closed' : ''}" data-flash="lane-${l.key}"><button class="lane-h" data-act="lane-tog" data-k="${l.key}">${NX.icon('chevR', 14, 'lane-chev')}${l.head}<span class="col-cnt">${n}</span></button>
          ${closed ? '' : `<div class="lane-row">${p.statuses.map((s, i) => cell(s, i, l, false)).join('')}</div>`}</div>`;
      }).join('')}</div>`;
  },
  card(t, expandable) {
    const kids = NX.children(t.id), open = expandable && NX.state.open[t.id], root = NX.rootOf(t), fam = NX.famColor(t);
    const path = t.parent ? [...NX.ancestors(t.id).map((a) => a.id)].join(' › ') : '';
    const focus = NX.state.kanban.focus;
    return `<div class="kcard ${NX.isDone(t) ? 'is-done' : ''} ${expandable ? '' : 'fam'} ${t.parent ? '' : 'fam-root'} ${focus && focus === root.id ? 'in-fam' : ''}" data-drag="${t.id}" data-node="${t.id}" data-flash="${t.id}" data-fam="${root.id}" style="--c:${NX.ui.stColor(t)};--f:${fam}">
      ${!expandable ? `<button class="fam-tag" data-act="fam-focus" data-id="${root.id}" title="이 대표 노드의 연결을 계속 강조 (다시 누르면 해제)">${t.parent ? `${NX.icon('sub', 12)}<span class="ellipsis">${path}</span><span class="ellipsis muted">${NX.esc(NX.ticket(t.parent).title)}</span>` : `${NX.icon('layers', 12)}<b>대표 노드</b><span class="muted">하위 ${NX.descendants(t.id).length}개</span>`}${NX.icon('pin', 11, 'fam-pin')}</button>` : ''}
      <div class="kc-top"><a href="#/ticket/${t.id}" class="tid">${t.id}</a><span class="grow"></span>${NX.ui.prio(t.priority)}
        ${expandable ? `<button class="pin-mini ${focus === root.id ? 'on' : ''}" data-act="fam-focus" data-id="${root.id}" title="${focus === root.id ? '강조 해제' : '이 대표 노드 강조 고정'}">${NX.icon('pin', 12)}</button>` : ''}</div>
      <div class="kc-title">${NX.esc(t.title)}</div>
      ${kids.length ? `<div class="kc-prog">${NX.ui.progressBar(NX.progress(t.id))}</div>` : ''}
      <div class="kc-foot">${NX.ui.avatar(t.assignee, 22)}${NX.ui.due(t)}<span class="grow"></span>
        ${kids.length && expandable ? `<button class="tog-btn ${open ? 'open' : ''}" data-act="toggle" data-id="${t.id}">${NX.icon('chevR', 12)}${NX.icon('layers', 12)}${NX.descendants(t.id).length}</button>` : ''}</div>
      ${open ? `<div class="kc-sub" data-flash="sub-${t.id}">${NX.views.kanban.sub(t.id, 0)}</div>` : ''}</div>`;
  },
  sub: (id, depth) => NX.children(id).map((c) => `<div class="sub-row" data-drag="${c.id}" data-node="${c.id}" style="padding-left:${depth * 14 + 2}px">
      ${NX.children(c.id).length ? NX.ui.tog(c.id, NX.state.open[c.id]) : '<span class="tog"></span>'}
      <a href="#/ticket/${c.id}" class="tid">${c.id}</a><span class="grow ellipsis">${NX.esc(c.title)}</span>${NX.ui.statusBadge(c)}</div>
      ${NX.state.open[c.id] ? `<div data-flash="sub-${c.id}">${NX.views.kanban.sub(c.id, depth + 1)}</div>` : ''}`).join(''),
};
NX.on('click', '[data-act=toggle]', (e, el) => {
  const id = el.dataset.id;
  NX.state.open[id] = !NX.state.open[id];
  if (NX.state.open[id]) NX.motion.mark(`sub-${id}`, 'slide');
  NX.render();
});
NX.on('click', '[data-act=kb-mode]', (e, el) => {
  const k = NX.state.kanban;
  k.mode = el.dataset.v;
  if (k.mode === 'root' && k.group === 'family') k.group = 'none';
  NX.render();
});
NX.on('click', '[data-act=kb-group]', (e, el) => { NX.state.kanban.group = el.dataset.v; NX.state.viewKey = ''; NX.render(); });
NX.on('click', '[data-act=kb-who]', (e, el) => {
  const f = NX.state.kanban.f, u = el.dataset.v;
  f.who = f.who.includes(u) ? f.who.filter((x) => x !== u) : [...f.who, u];
  NX.render();
});
NX.on('change', '[data-act=kb-f]', (e, el) => { NX.state.kanban.f[el.dataset.k] = el.value; NX.render(); });
NX.on('input', '[data-act=kb-q]', (e, el) => {
  if (e.isComposing) return;   // 한글 조합 중에는 다시 그리지 않는다
  NX.state.kanban.f.q = el.value; NX.render();
  const q = NX.$('[data-act=kb-q]'); q.focus(); q.setSelectionRange(q.value.length, q.value.length);
});
NX.on('click', '[data-act=kb-reset]', () => { NX.state.kanban.f = { who: [], prio: '', due: '', sprint: '', root: '', q: '' }; NX.render(); });
NX.on('click', '[data-act=lane-tog]', (e, el) => {
  const c = NX.state.kanban.collapsed, key = el.dataset.k;
  c[key] = !c[key];
  if (!c[key]) NX.motion.mark(`lane-${key}`, 'slide');
  NX.render();
});
// 카드 본문 클릭 → 미리보기 (버튼·링크·드래그는 제외)
NX.on('click', '.kcard, .sub-row', (e, el) => {
  if (e.target.closest('button, a, input, select')) return;
  e.stopPropagation();
  NX.peek.open(el.dataset.drag);
});
// 같은 대표 노드(가족) 강조: hover = 진하게, 고정(focus)된 가족은 다른 카드를 hover해도 희미하게 남는다
NX.famHl = (hover, board) => {
  if (!board) return;
  const focus = NX.state.kanban.focus, main = hover || focus;
  board.classList.toggle('fam-hl', !!main);
  NX.$$('.kcard', board).forEach((c) => {
    c.classList.toggle('in-fam', !!main && c.dataset.fam === main);
    c.classList.toggle('in-focus', !!focus && hover && hover !== focus && c.dataset.fam === focus);
  });
  NX.$$('.kb-lines path', board).forEach((p) => {
    p.classList.toggle('on', !!main && p.dataset.fam === main);
    p.classList.toggle('focus', !!focus && hover && hover !== focus && p.dataset.fam === focus);
  });
};
NX.on('mouseover', '.kcard.fam', (e, el) => { if (NX.pd && NX.pd.on) return; if (NX.state.kanban.hl !== el.dataset.fam) { NX.state.kanban.hl = el.dataset.fam; NX.famHl(el.dataset.fam, el.closest('.board-wrap')); } });
NX.on('mouseout', '.kcard.fam', (e, el) => {
  if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.kcard') === el) return;
  NX.state.kanban.hl = null; NX.famHl(null, el.closest('.board-wrap'));   // 고정된 강조로 복귀
});
// 상위 → 하위 연결선 (전체 노드 보기). 카드 위를 지나지 않도록 컬럼 사이 틈과 보드 위쪽 통로로만 꺾어서 잇는다.
// 상위 쪽은 점, 하위 쪽은 화살표. 점선이 상위→하위 방향으로 흐르고, 완료된 하위로 가는 선은 회색
NX.orthoPath = (pts, r = 6) => pts.map((p, i) => {
  if (i === 0) return `M${p[0]},${p[1]}`;
  const n = pts[i + 1];
  if (!n) return `L${p[0]},${p[1]}`;
  const q = pts[i - 1], d1 = Math.min(r, Math.hypot(p[0] - q[0], p[1] - q[1]) / 2), d2 = Math.min(r, Math.hypot(n[0] - p[0], n[1] - p[1]) / 2);
  const u = (a, b, d) => [b[0] + Math.sign(a[0] - b[0]) * d, b[1] + Math.sign(a[1] - b[1]) * d];
  const s = u(q, p, d1), e = u(n, p, d2);
  return `L${s[0]},${s[1]} Q${p[0]},${p[1]} ${e[0]},${e[1]}`;
}).join(' ');
NX.kbLines = () => {
  const wrap = NX.$('.board-wrap'), k = NX.state.kanban;
  if (!wrap || !wrap.getBoundingClientRect) return;
  const old = wrap.querySelector('.kb-lines'); if (old) old.remove();
  const cards = NX.$$('.kcard.fam', wrap), on = k.lines && cards.length;
  wrap.classList.toggle('with-lines', !!on);
  if (!on) return;
  const wr = wrap.getBoundingClientRect(), loc = (r) => ({ l: r.left - wr.left + wrap.scrollLeft, r: r.right - wr.left + wrap.scrollLeft, t: r.top - wr.top + wrap.scrollTop });
  const pos = {};
  cards.forEach((c) => { pos[c.dataset.drag] = { ...loc(c.getBoundingClientRect()), col: loc(c.closest('.col').getBoundingClientRect()), colEl: c.closest('.col') }; });
  const colors = new Set(['#b8bccb']);
  const paths = cards.map((c) => {
    const t = NX.ticket(c.dataset.drag), a = t.parent && pos[t.parent], b = pos[t.id];
    if (!a) return '';
    const root = NX.rootOf(t), fi = NX.roots(root.project).indexOf(root), off = (fi % 4) * 3;
    const ay = a.t + 16 + off / 2, by = b.t + 16;
    let pts;
    if (a.colEl === b.colEl) { const g = Math.max(a.col.l - 7 + off / 3, 3); pts = [[a.l, ay], [g, ay], [g, by], [b.l - 1, by]]; }
    else {
      const right = b.col.l > a.col.l, g1 = right ? a.col.r + 7 + off / 3 - 1 : a.col.l - 7 - off / 3 + 1, g2 = right ? b.col.l - 7 + off / 3 - 1 : b.col.r + 7 - off / 3 + 1;
      const x0 = right ? a.r : a.l, x1 = right ? b.l - 1 : b.r + 1;
      if (Math.abs(g2 - g1) < 20) pts = [[x0, ay], [g1, ay], [g1, by], [x1, by]];
      else { const bus = Math.min(a.col.t, b.col.t) - 10 - off * 1.6; pts = [[x0, ay], [g1, ay], [g1, bus], [g2, bus], [g2, by], [x1, by]]; }
    }
    const done = NX.isDone(t), col = done ? '#b8bccb' : NX.famColor(t), id = col.slice(1);
    colors.add(col);
    return `<path d="${NX.orthoPath(pts)}" data-fam="${root.id}" class="${k.focus === root.id ? 'on' : ''} ${done ? 'done' : ''}" style="--f:${col}" marker-start="url(#kd-${id})" marker-end="url(#ka-${id})"/>`;
  }).join('');
  const defs = [...colors].map((c) => { const id = c.slice(1);
    return `<marker id="ka-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>
      <marker id="kd-${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6"><circle cx="5" cy="5" r="4" fill="#fff" stroke="${c}" stroke-width="2.5"/></marker>`; }).join('');
  wrap.insertAdjacentHTML('afterbegin', `<svg class="kb-lines" width="${wrap.scrollWidth}" height="${wrap.scrollHeight}"><defs>${defs}</defs>${paths}</svg>`);
};
NX.views.kanban.after = () => NX.kbLines();
window.addEventListener('resize', () => { if (['kanban', 'schedule'].includes(NX.state.route)) NX.kbLines(); });
NX.on('click', '[data-act=kb-lines]', () => { NX.state.kanban.lines = !NX.state.kanban.lines; NX.render(); });
// 강조 고정 칩: 어떤 대표 노드를 고정했는지 + [대표 노드로 이동] + 해제
NX.ui.focusChip = (hint) => {
  const f = NX.state.kanban.focus && NX.ticket(NX.state.kanban.focus);
  if (!f) return `<span class="muted small">${NX.icon('pin', 12)} ${hint}</span>`;
  return `<span class="focus-chip" style="--f:${NX.famColor(f)}">${NX.icon('pin', 12)}<b>${f.id}</b> ${NX.esc(f.title)} 강조 중
    <button class="link-btn" data-act="fam-goto" data-id="${f.id}" title="대표 노드 카드로 이동">${NX.icon('layers', 12)}대표 노드로 이동</button>
    <button class="icon-btn sm" data-act="fam-focus" data-id="${f.id}" title="강조 해제">${NX.icon('x', 12)}</button></span>`;
};
NX.on('click', '[data-act=fam-goto]', (e, el) => {
  const card = NX.$(`.kcard[data-drag="${el.dataset.id}"]`);
  if (!card) { NX.ui.toast('대표 노드가 현재 필터·화면에 보이지 않습니다', 'warn'); return; }
  if (card.scrollIntoView) card.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
  NX.motion.restart(card, 'root-ping');
});
NX.on('click', '[data-act=fam-focus]', (e, el) => {
  e.stopPropagation();
  const k = NX.state.kanban;
  k.focus = k.focus === el.dataset.id ? null : el.dataset.id;
  NX.render();
});
// 칸반 컬럼에 놓기 (드래그 자체는 js/drag.js)
NX.kbDrop = (t, el) => {
  if (!t) return;
  const re = NX.setStatus(t, el.dataset.drop), lane = el.dataset.lane;
  NX.motion.mark(t.id, 'drop');
  // 담당자 스윔레인으로 옮기면 담당자도 바뀐다
  if (NX.state.kanban.group === 'assignee' && lane && lane !== t.assignee) {
    t.assignee = lane; NX.log(t, `담당자를 ${NX.user(lane).name}(으)로 변경했습니다`);
    NX.ui.toast(`${t.id} 담당자 → ${NX.user(lane).name}`, 'ok');
  }
  NX.ui.toast(`${t.id} → ${NX.status(t).name}`, 'ok');
  NX.ui.toastReopen(re);
  NX.render();
};
// 컬럼 관리: 이름 변경, 추가, 삭제(이름 비우기), 완료 컬럼 지정
NX.on('click', '[data-act=kb-cols]', () => {
  const p = NX.project();
  NX.ui.modal('컬럼 관리', `<p class="muted small">이름을 비우면 컬럼이 삭제되고 그 컬럼의 노드는 첫 컬럼으로 옮겨집니다. 완료 컬럼은 진행률 계산과 재오픈 판단에 쓰입니다.</p>
    ${p.statuses.map((s) => `<div class="col-edit"><input class="grow" value="${NX.esc(s.name)}" data-id="${s.id}"><label class="inline"><input type="radio" name="done" value="${s.id}" ${s.done ? 'checked' : ''}>완료</label></div>`).join('')}
    <div class="col-edit"><input class="grow" name="new" placeholder="+ 새 컬럼 이름 (완료 컬럼 앞에 추가)"></div>`, (m) => {
    const next = NX.$$('input[data-id]', m).filter((x) => x.value.trim()).map((x) => ({ id: x.dataset.id, name: x.value.trim() }));
    const doneId = (m.querySelector('[name=done]:checked') || {}).value;
    const nn = m.querySelector('[name=new]').value.trim();
    if (nn) { const at = next.findIndex((s) => s.id === doneId); next.splice(at < 0 ? next.length : at, 0, { id: NX.uid('s'), name: nn }); }
    if (!next.length) { NX.ui.toast('컬럼이 하나 이상 있어야 합니다', 'warn'); return false; }
    next.forEach((s) => { s.done = s.id === doneId; });
    NX.data.tickets.filter((t) => t.project === p.id && !next.some((s) => s.id === t.status)).forEach((t) => { t.status = next[0].id; });
    p.statuses = next;
    NX.ui.toast('컬럼 구성이 저장되었습니다', 'ok');
  }, '저장');
});
