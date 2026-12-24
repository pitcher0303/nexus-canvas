// 우클릭 컨텍스트 메뉴 (공용). items: [{ icon, label, kbd, run, danger }] 또는 '-'(구분선)
NX.ctx = {
  items: [],
  open(e, items, title) {
    e.preventDefault();
    NX.ctx.items = items;
    const root = NX.$('#ctx-root');
    root.innerHTML = `<div class="cmenu">${title ? `<div class="cmenu-h">${title}</div>` : ''}${items.map((it, i) => (it === '-' ? '<div class="cmenu-sep"></div>'
      : `<button class="cmenu-i ${it.danger ? 'danger' : ''}" data-act="cmenu" data-i="${i}">${NX.icon(it.icon, 15)}<span class="grow">${it.label}</span>${it.kbd ? `<kbd>${it.kbd}</kbd>` : ''}</button>`)).join('')}</div>`;
    const m = root.firstChild, w = 230, h = m.offsetHeight || 260;
    m.style.left = `${Math.min(e.clientX, window.innerWidth - w - 8)}px`;
    m.style.top = `${Math.min(e.clientY, window.innerHeight - h - 8)}px`;
    NX.motion.pop(m);
  },
  close() { const r = NX.$('#ctx-root'); if (r) r.innerHTML = ''; },
};
NX.on('click', '[data-act=cmenu]', (e, el) => { const it = NX.ctx.items[+el.dataset.i]; NX.ctx.close(); if (it && it.run) it.run(); });
document.addEventListener('mousedown', (e) => { if (!e.target.closest || !e.target.closest('.cmenu')) NX.ctx.close(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { NX.ctx.close(); if (NX.peek && NX.peek.id) NX.peek.close(); } });
window.addEventListener('blur', () => NX.ctx.close());
