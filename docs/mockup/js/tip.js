// 호버 안내 (React 전환 시 <ActionHint>): 마우스를 올리면 0.35초 뒤 "무엇을 할 수 있는지"를 보여 준다.
// 1) 노드·Todo·대화방·스프린트처럼 여러 동작이 있는 대상 → [클릭] 상세 · [우클릭] 메뉴 · [끌기] 이동 식으로 안내
// 2) 버튼의 title="제목|설명" → 브라우저 기본 툴팁 대신 같은 모양으로 즉시 표시
NX.tip = {};
const H = {
  open: ['클릭', '상세'], menu: ['우클릭', '메뉴'],
};
NX.tip.hintFor = (el) => {
  const has = (c) => el.classList && el.classList.contains(c), d = el.dataset || {};
  if (d.node && NX.ticket(d.node)) {
    const t = NX.ticket(d.node), title = `${t.id} ${t.title}`;
    if (has('kcard') || has('sub-row')) return { title, keys: [H.open, ['끌기', '다른 컬럼·스프린트로 이동'], H.menu] };
    if (has('g-bar')) return { title, keys: [H.open, ['끌기', '일정 이동 (하위 함께)'], ['오른쪽 끝 끌기', '마감 변경'], ['더블클릭', '기간 편집'], H.menu] };
    if (has('g-lrow')) return { title, keys: [['끌기', '순서·상위 노드 변경'], H.menu] };
    if (has('cbar')) return { title, keys: [H.open, ['끌기', '날짜 이동'], H.menu] };
    return { title, keys: [H.open, H.menu] };
  }
  if (d.todo) return { title: 'Todo', keys: [H.open, ['체크', '완료'], ['끌기', '날짜 이동'], ['우클릭', '오늘로 옮기기 · 연결 노드 · 삭제']] };
  if (has('ch-item')) return { title: null, keys: [['클릭', '대화 열기'], ['우클릭', '읽음 · 알림 끄기 · 멤버 · 나가기']] };
  if (d.sprint) return { title: null, keys: [['우클릭', '스프린트 이름·기간 편집 · 삭제']] };
  if (has('msg')) return null;   // 메시지는 hover 버튼 줄이 이미 보인다
  const raw = d.tip || '';
  if (!raw) return null;
  const [title, desc] = raw.split('|');
  return { title, desc };
};
NX.tip.html = (h) => `${h.title ? `<b>${NX.esc(h.title)}</b>` : ''}${h.desc ? `<span>${NX.esc(h.desc)}</span>` : ''}
  ${h.keys ? `<div class="tip-keys">${h.keys.map(([k, v]) => `<span><kbd>${k}</kbd>${v}</span>`).join('')}</div>` : ''}`;
NX.tip.hide = () => { clearTimeout(NX.tip.timer); NX.tip.el = null; const r = NX.$('#tip-root'); if (r) r.innerHTML = ''; };
NX.on('mouseover', '[title], [data-tip], [data-node], [data-todo], [data-sprint], .ch-item', (e, el) => {
  if (el.hasAttribute && el.hasAttribute('title')) { el.dataset.tip = el.getAttribute('title'); el.removeAttribute('title'); }   // 기본 툴팁 끄기
  if (NX.tip.el === el || (NX.pd && NX.pd.on) || document.body.classList.contains('is-resizing')) return;
  NX.tip.hide(); NX.tip.el = el;
  const x = e.clientX, y = e.clientY;
  NX.tip.timer = setTimeout(() => {
    const h = NX.tip.hintFor(el);
    if (!h || NX.tip.el !== el) return;
    const r = NX.$('#tip-root'); r.innerHTML = `<div class="tip">${NX.tip.html(h)}</div>`;
    const t = r.firstChild, w = t.offsetWidth, hh = t.offsetHeight;
    t.style.left = `${Math.max(8, Math.min(x + 14, window.innerWidth - w - 8))}px`;
    t.style.top = `${y + 18 + hh > window.innerHeight ? y - hh - 12 : y + 18}px`;
  }, 350);
});
NX.on('mouseout', '[data-tip], [data-node], [data-todo], [data-sprint], .ch-item', (e, el) => {
  if (e.relatedTarget && el.contains && el.contains(e.relatedTarget)) return;
  if (NX.tip.el === el) NX.tip.hide();
});
['mousedown', 'scroll', 'contextmenu', 'keydown'].forEach((ev) => document.addEventListener(ev, NX.tip.hide, true));
