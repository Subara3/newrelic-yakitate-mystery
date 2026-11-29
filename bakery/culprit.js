// 犯人スクリプト：事件ごとの細工をパン屋に仕込み、答えを封筒（cases/封筒_<番号>.json）に書く
//   node culprit.js <事件番号> [分]   … 細工を仕込み、指定の分数（既定30分）たったら外す
//   node culprit.js clear            … 細工を全部外す
const fs = require('node:fs');
const path = require('node:path');
const STATE = path.join(__dirname, 'state', 'culprit.json');
const CASES = path.join(__dirname, 'cases');
fs.mkdirSync(path.dirname(STATE), { recursive: true }); fs.mkdirSync(CASES, { recursive: true });

const BOOK = {
  1: { flags: { slowdb: true }, report: '注文の画面が遅い、とお客さんから電話が来ています', culprit: 'DB', answer: '在庫の表の索引が消されていて、在庫を見る問い合わせ（DB stock.select）だけが遅くなっていた' },
  3: { flags: { baddeploy: true, version: '1.4.2' }, report: '昼すぎから、注文でエラーが出るようになりました', culprit: 'デプロイ', answer: '1.4.2を出した直後から、クーポン欄の無い注文で TypeError が出ていた', deploy: '1.4.2' },
  5: { flags: { batchstopped: true }, report: '朝の売上の集計が、今日は届いていません', culprit: '夜の処理', answer: '売上の集計（BakeryBatch）が、ある時刻から1件も記録されていない。エラーは出ていない' },
  6: { flags: { emoji: true }, report: '朝から、あんぱんだけ買えないと電話が来ています', culprit: 'データ', answer: '商品名を「あんぱん🫘」に変えたら、絵文字を保存できない古い列のせいで、あんぱんの注文だけ保存に失敗していた' },
  7: { flags: { elevenmin: true }, report: 'ときどき、注文の画面がやけに遅いことがあるそうです', culprit: 'そのほか', answer: '11分おきに動く在庫の全件チェックが同期で重く、毎時ゾロ目の分（11分、22分…）だけ応答が遅れていた' },
};

const arg = process.argv[2];
if (arg === 'clear') { fs.writeFileSync(STATE, '{}'); console.log('細工を外しました'); process.exit(0); }
const c = BOOK[arg];
if (!c) { console.log('事件番号は', Object.keys(BOOK).join(', ')); process.exit(1); }
const minutes = Number(process.argv[3] || 30);
const startedAt = new Date().toISOString();
fs.writeFileSync(STATE, JSON.stringify(c.flags));
fs.writeFileSync(path.join(CASES, `封筒_${arg}.json`), JSON.stringify({ case: Number(arg), report: c.report, culprit: c.culprit, answer: c.answer, startedAt, minutes, deploy: c.deploy || null }, null, 2));
console.log(`事件${arg}を仕込みました（${minutes}分）：${c.report}`);
setTimeout(() => {
  fs.writeFileSync(STATE, '{}');
  const f = path.join(CASES, `封筒_${arg}.json`);
  const env = JSON.parse(fs.readFileSync(f, 'utf8')); env.endedAt = new Date().toISOString();
  fs.writeFileSync(f, JSON.stringify(env, null, 2));
  console.log('細工を外しました');
}, minutes * 60000);
