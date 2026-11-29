// トレースに聞く：ゲームと同じ聞き込みの仕組み（docs/index.html の askClaude）で、助手ロボに聞く
//   node --env-file=<Anthropicのキー> ask.js <記録名> <事件番号> "<質問>"
// 貼られた証拠は、ゲームの画面でグラフとして見えるのと同じ中身を表示する
const fs = require('node:fs'); const path = require('node:path'); const vm = require('node:vm');
const { log, compact, hm } = require('./common');
const [run, no, q] = process.argv.slice(2);
const html = fs.readFileSync(path.join(__dirname, '..', 'docs', 'index.html'), 'utf8');
const code = html.slice(html.indexOf('const MODEL = '), html.indexOf('// ============================================================ 証拠カード'));
const stateFile = path.join(__dirname, 'logs', `${run}.state.json`);
const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : { history: [] };
const CAN = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'data', `case${no}.json`), 'utf8'));
const usage = { calls: 0, input: 0, output: 0 };
const realFetch = fetch;
const ctx = { CAN, S, JSON, Object, Math, hm, console,
  $: () => ({ value: process.env.ANTHROPIC_API_KEY }),
  fetch: async (u, o) => { const r = await realFetch(u, o); const j = await r.json(); if (j.usage) { usage.calls++; usage.input += j.usage.input_tokens; usage.output += j.usage.output_tokens; } return { ok: r.ok, status: r.status, json: async () => j }; } };
vm.createContext(ctx); vm.runInContext(code + '\nthis.askClaude = askClaude;', ctx);
(async () => {
  const r = await ctx.askClaude(q);
  fs.writeFileSync(stateFile, JSON.stringify(S));
  log(run, { kind: 'ask', q, ids: r.ids, usage });
  console.log(`トレース：${r.text}`);
  for (const id of r.ids) { const e = CAN.evidence.find((x) => x.id === id); console.log(`\n[証拠] ${e.title}\n${JSON.stringify(compact(e.results)).slice(0, 3000)}`); }
})();
