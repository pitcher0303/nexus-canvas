// 개발용 검색: node mockup/tools/grep.js <정규식>  → js 파일에서 일치하는 줄 출력
const fs = require('fs'), path = require('path');
const re = new RegExp(process.argv[2]), root = path.join(__dirname, '..', 'js');
const walk = (d) => fs.readdirSync(d).flatMap((f) => { const p = path.join(d, f); return fs.statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
walk(root).forEach((f) => fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
  if (re.test(l)) console.log(`${path.relative(root, f)}:${i + 1}: ${l.trim().slice(0, 170)}`);
}));
