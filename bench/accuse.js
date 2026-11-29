// 告発する：node accuse.js <記録名> <事件番号> <容疑者> "<決め手の理由>"
const fs = require('node:fs'); const { log } = require('./common');
const [run, no, suspect, why] = process.argv.slice(2);
// 計測のときは、探偵役が答えを読まないよう、答えを別のファイル（.k）に符号化して置いた。公開版は cases.json から読む
const c = JSON.parse(fs.readFileSync(__dirname + '/../docs/data/cases.json', 'utf8')).cases.find((x) => String(x.no) === String(no));
const ans = c && { culprit: c.culprit };
const ok = ans && ans.culprit === suspect;
log(run, { kind: 'accuse', case: Number(no), suspect, why, ok });
console.log(ok ? '正解です。事件解決。' : '外れです（誤認逮捕）。調べを続けてください。');
