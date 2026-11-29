// 焼きたて障害ミステリー：被害者役のパン屋の注文サイト（すべて架空）
// New Relic のキー（NEW_RELIC_LICENSE_KEY）があればエージェントを入れる。なければ計測なしで動く
const NR = process.env.NEW_RELIC_LICENSE_KEY ? require('newrelic') : null;
const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const log = require('pino')({ base: { app: 'yakitate-bakery' } });   // ホスト名やPIDは記録に入れない（証拠を公開するため）

const PORT = Number(process.env.PORT || 4100);
const PAY_PORT = PORT + 1;
const CASE_FILE = path.join(__dirname, 'state', 'culprit.json');   // 犯人スクリプトが書く。今かかっている細工
fs.mkdirSync(path.dirname(CASE_FILE), { recursive: true });

// ---------- 今かかっている細工（犯人スクリプトが state/culprit.json を書き換える） ----------
let culprit = {};
let lastVersion = '1.4.1';
function readCulprit() {
  try { culprit = JSON.parse(fs.readFileSync(CASE_FILE, 'utf8')); } catch { culprit = {}; }
  const v = culprit.version || '1.4.1';
  if (v !== lastVersion) {   // 版が変わったらデプロイの記録を残す（アリバイの証拠になる）
    lastVersion = v;
    markDeploy(v);
    log.info({ version: v }, 'デプロイしました');
  }
}
// New Relic の「変更の追跡（Change Tracking）」にデプロイを記録する。APMのグラフに縦線のマーカーが入り、
// NRQL では FROM Deployment で引ける。NerdGraph を呼ぶので User キー（NEW_RELIC_USER_KEY）が要る
async function markDeploy(version) {
  const key = process.env.NEW_RELIC_USER_KEY; if (!key) return;
  const gql = async (query) => (await (await fetch('https://api.newrelic.com/graphql', { method: 'POST', headers: { 'content-type': 'application/json', 'API-Key': key }, body: JSON.stringify({ query }) })).json());
  try {
    const name = process.env.NEW_RELIC_APP_NAME || 'yakitate-bakery';
    const found = await gql(`{actor{entitySearch(query:"name = '${name}' AND domain = 'APM'"){results{entities{guid}}}}}`);
    const guid = found.data?.actor?.entitySearch?.results?.entities?.[0]?.guid; if (!guid) return;
    await gql(`mutation{changeTrackingCreateDeployment(deployment:{entityGuid:"${guid}",version:"${version}",user:"pan-dev"}){deploymentId}}`);
  } catch (e) { log.warn({ err: e.message }, 'デプロイの記録に失敗しました'); }
}
readCulprit(); setInterval(readCulprit, 2000);
const on = (k) => Boolean(culprit[k]);

// ---------- 小道具 ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
// データベースのまね。時間は New Relic の区間として残す
async function db(name, ms) {
  const run = async () => { await sleep(ms); };
  if (NR) return NR.startSegment(`DB ${name}`, true, run);
  return run();
}
function attr(o) { if (NR) NR.addCustomAttributes(o); }

const PRODUCTS = [
  { id: 'anpan', name: 'あんぱん', price: 180 },
  { id: 'melonpan', name: 'メロンパン', price: 200 },
  { id: 'croissant', name: 'クロワッサン', price: 220 },
  { id: 'curry', name: 'カレーパン', price: 230 },
  { id: 'shokupan', name: '食パン', price: 380 },
];
let orderNo = 0;

// ---------- パン屋 ----------
const app = express();
app.use(express.json());

app.get('/products', async (req, res) => {
  await db('products.select', rnd(5, 20));
  res.json(PRODUCTS.map((p) => ({ ...p, name: on('emoji') && p.id === 'anpan' ? 'あんぱん🫘' : p.name })));
});

app.post('/order', async (req, res, next) => {
  try {
    const { productId, qty = 1, customer = 'guest' } = req.body || {};
    const p = PRODUCTS.find((x) => x.id === productId);
    if (!p) return res.status(404).json({ error: 'no such product' });
    const no = ++orderNo;
    attr({ productId, customer, orderNo: no, appVersion: culprit.version || '1.4.1' });

    // 在庫を見る（索引が消されていると遅い）
    await db('stock.select', (on('slowdb') ? rnd(1200, 2600) : rnd(8, 25)) + (recounting ? rnd(1500, 3000) : 0));

    // 壊れたデプロイ：クーポン欄の無い注文で落ちる
    if (on('baddeploy') && !req.body.coupon && Math.random() < 0.35) {
      const coupon = undefined;
      coupon.rate;   // TypeError: Cannot read properties of undefined (reading 'rate')
    }

    // 保存する（商品名に絵文字が入ると保存できない古い列）
    const name = on('emoji') && p.id === 'anpan' ? 'あんぱん🫘' : p.name;
    await db('orders.insert', rnd(10, 30));
    if (/[\u{10000}-\u{10FFFF}]/u.test(name)) throw Object.assign(new Error('注文を保存できません：商品名に使えない文字があります'), { productId });

    // 支払い（外部APIのまね）
    const r = await fetch(`http://127.0.0.1:${PAY_PORT}/charge`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ amount: p.price * qty }), signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) throw new Error(`支払いに失敗しました（${r.status}）`);
    log.info({ orderNo: no, productId, qty }, '注文を受け付けました');
    res.json({ ok: true, orderNo: no });
  } catch (e) { next(e); }
});

app.get('/health', (req, res) => res.json({ ok: true }));
app.use((err, req, res, next) => {
  log.error({ err: err.message, productId: err.productId }, '注文でエラー');
  if (NR) NR.noticeError(err, { productId: err.productId || req.body?.productId || '' });
  res.status(500).json({ error: err.message });
});
app.listen(PORT, () => log.info(`パン屋 http://127.0.0.1:${PORT}`));

// ---------- 支払いAPIのまね（別のポート。パン屋からは外部呼び出しに見える） ----------
const pay = express();
pay.use(express.json());
pay.post('/charge', async (req, res) => {
  await sleep(on('paytimeout') && Math.random() < 0.3 ? 3500 : rnd(40, 120));
  res.json({ ok: true });
});
pay.listen(PAY_PORT);

// ---------- 夜の集計（ゲームの中では2分ごと） ----------
setInterval(async () => {
  if (on('batchstopped')) return;   // 止められていても、エラーは出さない
  await sleep(rnd(200, 600));
  if (NR) NR.recordCustomEvent('BakeryBatch', { job: 'sales_summary', ok: true, orders: orderNo });
  log.info({ job: 'sales_summary' }, '売上の集計が終わりました');
}, 120000);

// ---------- 11分おきに動く在庫の全件チェック（ゾロ目の分にだけ重なる） ----------
// チェックしているあいだ（約1分）は在庫の表が待たされ、在庫を見る問い合わせが遅くなる
let recounting = false, lastRun = -1;
setInterval(() => {
  if (!on('elevenmin') || recounting) return;
  const m = new Date().getMinutes();
  if (m % 11 !== 0 || m === lastRun) return;   // 同じ分に2回動かない
  recounting = true; lastRun = m;
  log.warn({ job: 'stock_recount', minute: m }, '在庫の全件チェックを始めました');
  setTimeout(() => { recounting = false; log.info({ job: 'stock_recount' }, '在庫の全件チェックが終わりました'); }, 55000);
}, 5000);
