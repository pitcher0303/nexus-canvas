// 경량 마크다운 렌더러 (채팅용). 먼저 이스케이프한 뒤 허용된 문법만 태그로 바꾼다 → XSS 안전
// 지원: ```코드블록```, `코드`, **굵게**, *기울임*, ~~취소선~~, [링크](http..), > 인용, - 목록, 1. 목록
NX.md = (src, opts = {}) => {
  const slots = [];
  const keep = (html) => `\u0000${slots.push(html) - 1}\u0000`;
  let s = NX.esc(src)
    .replace(/```(\w*)\n?([\s\S]*?)```/g, (m, lang, code) => keep(`<pre class="md-pre"${lang ? ` data-lang="${lang}"` : ''}><code>${code.replace(/\n$/, '')}</code></pre>`))
    .replace(/`([^`\n]+)`/g, (m, c) => keep(`<code class="md-code">${c}</code>`))
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (m, t, u) => keep(`<a class="md-link" href="${u}" target="_blank" rel="noopener">${t}</a>`));
  // 줄 단위: 인용, 목록
  const lines = s.split('\n'), out = [];
  let list = null;
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  lines.forEach((ln) => {
    let m;
    if ((m = ln.match(/^\s*[-*] (.*)/))) { if (list !== 'ul') { close(); out.push('<ul class="md-list">'); list = 'ul'; } out.push(`<li>${m[1]}</li>`); return; }
    if ((m = ln.match(/^\s*\d+\. (.*)/))) { if (list !== 'ol') { close(); out.push('<ol class="md-list">'); list = 'ol'; } out.push(`<li>${m[1]}</li>`); return; }
    close();
    if ((m = ln.match(/^&gt; ?(.*)/))) { out.push(`<blockquote class="md-quote">${m[1]}</blockquote>`); return; }
    if ((m = ln.match(/^(#{1,3}) (.+)/))) { out.push(`<div class="md-h md-h${m[1].length}">${m[2]}</div>`); return; }
    if (/^-{3,}$/.test(ln.trim())) { out.push('<hr class="md-hr">'); return; }
    out.push(`${ln}<br>`);
  });
  close();
  s = out.join('').replace(/(<br>)+$/, '')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s>(])\*([^\s*][^*]*?)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/#([A-Z]+-\d+)/g, (m, id) => (opts.plain ? `<b class="tid">${id}</b>` : NX.ui.ticketChip(id)))
    .replace(/@([가-힣A-Za-z]+)/g, (m, n) => `<span class="mention ${n === NX.me().name ? 'me' : ''}">@${n}</span>`);
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => slots[+i]);
};
// 텍스트 영역에 마크다운 기호 넣기: 줄 앞 기호(목록·인용·제목)는 줄 머리에, 나머지는 선택 영역을 감싼다
NX.mdLinePrefix = ['- ', '1. ', '> ', '## '];
NX.mdInsert = (ta, mark) => {
  const a = ta.selectionStart, b = ta.selectionEnd, v = ta.value;
  if (NX.mdLinePrefix.includes(mark)) {
    const ls = v.lastIndexOf('\n', a - 1) + 1;
    ta.value = v.slice(0, ls) + mark + v.slice(ls);
    ta.setSelectionRange(b + mark.length, b + mark.length);
  } else if (mark === '```') {
    const sel = v.slice(a, b) || '코드';
    ta.value = `${v.slice(0, a)}\n\`\`\`\n${sel}\n\`\`\`\n${v.slice(b)}`;
    ta.setSelectionRange(a + 5, a + 5 + sel.length);
  } else {
    const sel = v.slice(a, b) || '텍스트';
    ta.value = v.slice(0, a) + mark + sel + mark + v.slice(b);
    ta.setSelectionRange(a + mark.length, a + mark.length + sel.length);
  }
  ta.focus();
  ta.dispatchEvent(new Event('input', { bubbles: true }));
};
NX.mdTools = [['**', 'bold', '굵게'], ['*', 'italic', '기울임'], ['~~', 'strike', '취소선'], ['## ', 'heading', '제목'], ['- ', 'list', '목록'], ['1. ', 'olist', '번호 목록'], ['> ', 'quote', '인용'], ['`', 'code', '코드'], ['```', 'codeblock', '코드 블록']];
// 미리보기·인용용: 마크다운 기호를 지운 한 줄 텍스트
NX.mdPlain = (src, n = 60) => {
  const t = src.replace(/```[\s\S]*?```/g, '[코드]').replace(/^\s*[-*] |^\s*\d+\. |^#{1,3} /gm, '').replace(/[*~`>]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n)}…` : t;
};
