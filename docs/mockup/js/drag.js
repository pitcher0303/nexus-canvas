// 마우스 기반 드래그 (HTML5 DnD 대신, 간트 막대와 같은 방식)
// 대상: 칸반·스프린트 카드와 하위 행 [data-drag], 간트 왼쪽 행 [data-grow]
NX.pd = null;
NX.on('mousedown', '[data-drag], [data-grow]', (e, el) => {
  if (e.button !== 0 || e.target.closest('button, a, input, select, textarea')) return;
  NX.pd = { kind: el.dataset.grow ? 'row' : 'card', id: el.dataset.grow || el.dataset.drag, el, x0: e.clientX, y0: e.clientY, on: false };
});
NX.dragClear = () => NX.$$('.over, .drop-before, .drop-after, .drop-bad').forEach((x) => x.classList.remove('over', 'drop-before', 'drop-after', 'drop-bad'));
document.addEventListener('mousemove', (e) => {
  const d = NX.pd;
  if (!d) return;
  if (!d.on) {
    if (Math.abs(e.clientX - d.x0) + Math.abs(e.clientY - d.y0) < 6) return;
    const r = d.el.getBoundingClientRect();
    Object.assign(d, { on: true, dx: d.x0 - r.left, dy: d.y0 - r.top, ghost: d.el.cloneNode(true) });
    d.ghost.classList.add('drag-ghost'); d.ghost.style.width = `${r.width}px`;
    document.body.appendChild(d.ghost); document.body.classList.add('is-dragging'); d.el.classList.add('dragging');
  }
  e.preventDefault();
  d.ghost.style.transform = `translate(${e.clientX - d.dx}px, ${e.clientY - d.dy}px) rotate(${d.kind === 'card' ? 2 : 0}deg)`;
  d.ghost.style.display = 'none';
  const under = document.elementFromPoint(e.clientX, e.clientY);
  d.ghost.style.display = '';
  NX.dragClear(); d.target = null;
  if (!under) return;
  if (d.kind === 'card') {
    d.target = under.closest('[data-drop], [data-sdrop]');
    if (d.target) d.target.classList.add('over');
  } else {
    const row = under.closest('[data-grow]');
    if (!row) return;
    const rr = row.getBoundingClientRect(), bad = row.dataset.grow === d.id || NX.descendants(d.id).some((x) => x.id === row.dataset.grow);
    d.target = bad ? null : row; d.after = e.clientY > rr.top + rr.height / 2;
    row.classList.add(bad ? 'drop-bad' : d.after ? 'drop-after' : 'drop-before');
  }
  // 가장자리 자동 스크롤
  const sc = under.closest('.board-wrap, .g-left, .content');
  if (sc) { const s = sc.getBoundingClientRect(); if (e.clientX > s.right - 50) sc.scrollLeft += 14; if (e.clientX < s.left + 50) sc.scrollLeft -= 14; if (e.clientY > s.bottom - 40) sc.scrollTop += 12; }
});
document.addEventListener('mouseup', () => {
  const d = NX.pd; NX.pd = null;
  if (!d || !d.on) return;
  d.ghost.remove(); d.el.classList.remove('dragging'); document.body.classList.remove('is-dragging');
  NX.dragClear(); NX.dragEnded = true; setTimeout(() => { NX.dragEnded = false; }, 0);
  if (!d.target) return;
  if (d.kind === 'row') NX.gRowDrop(d.id, d.target.dataset.grow, d.after);
  else if (d.target.dataset.drop !== undefined) NX.kbDrop(NX.ticket(d.id), d.target);
  else NX.spDrop(NX.ticket(d.id), d.target);
});
// 드래그 직후의 클릭(미리보기 열림)을 막는다
document.addEventListener('click', (e) => { if (NX.dragEnded) { e.stopImmediatePropagation(); e.preventDefault(); NX.dragEnded = false; } }, true);
