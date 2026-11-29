// 画面（docs/index.html）の聞き込みの部分をそのまま取り出して、Node から試す
//   node --env-file=<ANTHROPIC_API_KEY の入った .env> try_trace.js <事件番号> "質問1" "質問2" ...
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'docs', 'index.html'), 'utf8');
const a = html.indexOf("const MODEL = "), b = html.indexOf('// ============================================================ 証拠カード');
const code = html.slice(a, b);
const no = process.argv[2];
const usage = { calls: 0, input: 0, output: 0 };
const realFetch = fetch;
const ctx = {
  CAN: JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'data', `case${no}.json`), 'utf8')),
  S: { history: [] },
  $: () => ({ value: process.env.ANTHROPIC_API_KEY }),
  fetch: async (u, o) => { const r = await realFetch(u, o); const j = await r.json(); if (process.env.DEBUG) console.log('   >', j.stop_reason, JSON.stringify((j.content||[]).map(c=>c.type+':'+(c.text||c.thinking||JSON.stringify(c.input)||'').length)), JSON.stringify(j.usage||j.error)); if (j.usage) { usage.calls++; usage.input += j.usage.input_tokens; usage.output += j.usage.output_tokens; } return { ok: r.ok, status: r.status, json: async () => j }; },
  JSON, console, Object, Math,
  hm: (sec) => new Date(sec * 1000).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tokyo' }),
};
vm.createContext(ctx);
vm.runInContext(code + '\nthis.askClaude = askClaude; this.MODEL = MODEL;', ctx);
(async () => {
  for (const q of process.argv.slice(3)) {
    const t0 = Date.now();
    try { const r = await ctx.askClaude(q); console.log(`Q: ${q}\n  証拠: ${r.ids.join(', ')}\n  トレース: ${r.text}\n  (${((Date.now() - t0) / 1000).toFixed(1)}秒)`); }
    catch (e) { console.log(`Q: ${q}\n  エラー: ${e.message}`); break; }
  }
  console.log(`モデル ${ctx.MODEL} / 呼び出し ${usage.calls}回 / 入力 ${usage.input} / 出力 ${usage.output} トークン`);
})();
