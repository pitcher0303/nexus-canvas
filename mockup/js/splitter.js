// 공용 좌우 크기 조절 손잡이 (React 전환 시 <Splitter> 컴포넌트)
// 사용: NX.ui.splitter('thW', { def: 380, min: 300, max: 760 }) 를 두 영역 사이에 넣고,
//       오른쪽 영역은 width: var(--thW) 로 그린다. 감싸는 요소에 data-split 을 붙인다
NX.state.split = NX.state.split || {};
NX.splitW = (key, def) => NX.state.split[key] || def;
NX.ui.splitter = (key, { def, min, max }) => `<div class="vgrip"><button class="vgrip-btn" data-act="vgrip" data-key="${key}" data-def="${def}" data-min="${min}" data-max="${max}"
  title="끌어서 너비 조절 · 두 번 누르면 기본 너비">${NX.icon('grip', 13)}</button></div>`;
NX.on('mousedown', '[data-act=vgrip]', (e, el) => {
  e.preventDefault();
  const wrap = el.closest('[data-split]'), right = wrap.getBoundingClientRect().right, k = el.dataset.key;
  el.classList.add('active'); document.body.classList.add('is-resizing');
  const move = (ev) => {
    NX.state.split[k] = Math.round(Math.min(+el.dataset.max, Math.max(+el.dataset.min, right - ev.clientX)));
    wrap.style.setProperty(`--${k}`, `${NX.state.split[k]}px`);
  };
  const up = () => { el.classList.remove('active'); document.body.classList.remove('is-resizing'); document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
  document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
});
document.addEventListener('dblclick', (e) => {
  const g = e.target.closest && e.target.closest('[data-act=vgrip]');
  if (g) { delete NX.state.split[g.dataset.key]; NX.render(); }
});
