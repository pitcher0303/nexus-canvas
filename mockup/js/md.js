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
// 미리보기·인용용: 마크다운 기호를 지운 한 줄 텍스트
NX.mdPlain = (src, n = 60) => {
  const t = src.replace(/```[\s\S]*?```/g, '[코드]').replace(/^\s*[-*] |^\s*\d+\. /gm, '').replace(/[*~`>]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n)}…` : t;
};
