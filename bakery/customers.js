// お客ボット：パン屋に注文を出し続けて、ふだんの波を作る（すべて架空）
const BASE = process.env.BAKERY || 'http://127.0.0.1:4100';
const IDS = ['anpan', 'melonpan', 'croissant', 'curry', 'shokupan'];
const NAMES = ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function once() {
  try {
    await fetch(`${BASE}/products`);
    const body = { productId: pick(IDS), qty: 1 + Math.floor(Math.random() * 3), customer: pick(NAMES) };
    if (Math.random() < 0.3) body.coupon = 'WINTER10';
    const r = await fetch(`${BASE}/order`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    process.stdout.write(r.ok ? '.' : 'x');
  } catch { process.stdout.write('!'); }
}

(async () => {
  for (;;) {
    // 昼は多く、夜は少なく（ゲームの時間は実時間のまま）
    const h = new Date().getHours();
    const per = h >= 7 && h < 20 ? 2 : 1;
    for (let i = 0; i < per; i++) once();
    await sleep(3000 + Math.random() * 2000);
  }
})();
