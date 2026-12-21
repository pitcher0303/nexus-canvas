// Nexus 목업 core: 네임스페이스, 날짜 헬퍼, 이벤트 위임
window.NX = { views: {}, state: {} };

NX.today = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
NX.iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
NX.d = (offset) => { const d = new Date(NX.today); d.setDate(d.getDate() + offset); return NX.iso(d); };
NX.parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
NX.diffDays = (a, b) => Math.round((NX.parse(b) - NX.parse(a)) / 86400000);
NX.addDays = (s, n) => { const d = NX.parse(s); d.setDate(d.getDate() + n); return NX.iso(d); };
NX.fmt = (s) => { const d = NX.parse(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
NX.now = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
NX.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
NX.uid = (p) => p + Math.random().toString(36).slice(2, 8);
NX.$ = (sel, root = document) => root.querySelector(sel);
NX.$$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// 이벤트 위임: 뷰를 다시 그려도 핸들러는 한 번만 등록된다
NX.handlers = [];
NX.on = (type, sel, fn) => NX.handlers.push({ type, sel, fn });
['click', 'change', 'input', 'keydown', 'submit', 'dragstart', 'dragover', 'drop', 'dragend', 'mousedown', 'contextmenu', 'mouseover', 'mouseout'].forEach((type) => {
  document.addEventListener(type, (e) => {
    if (!e.target.closest) return;
    for (const h of NX.handlers) {
      if (h.type !== type) continue;
      const el = e.target.closest(h.sel);
      if (el) h.fn(e, el);
    }
  });
});
