// 証拠の缶詰を作る：事件の時間帯に、証拠の一覧のNRQLを New Relic に流し、結果を保存する
//   node --env-file=.env capture.js <事件番号>
// 結果からホスト名やアカウントIDなどは消してから保存する（公開するため）
const fs = require('node:fs');
const path = require('node:path');
const { EVIDENCE } = require('./evidence');

const KEY = process.env.NEW_RELIC_USER_KEY;
const ACCOUNT = Number(process.env.NEW_RELIC_ACCOUNT_ID);
const DROP = /^(host|hostname|entityGuid|entity\.guid|guid|accountId|account|appId|realAgentId|traceId|parentId|id|span\.id|trace\.id)$/i;

async function nrql(q) {
  const r = await fetch('https://api.newrelic.com/graphql', {
    method: 'POST', headers: { 'content-type': 'application/json', 'API-Key': KEY },
    body: JSON.stringify({ query: `{actor{account(id:${ACCOUNT}){nrql(query:${JSON.stringify(q)}){results}}}}` }),
  });
  const j = await r.json();
  if (j.errors) throw new Error(JSON.stringify(j.errors).slice(0, 300));
  return j.data.actor.account.nrql.results;
}
const clean = (rows) => rows.map((o) => Object.fromEntries(Object.entries(o).filter(([k]) => !DROP.test(k))));

(async () => {
  const no = process.argv[2];
  const env = JSON.parse(fs.readFileSync(path.join(__dirname, 'cases', `封筒_${no}.json`), 'utf8'));
  // 事件の時間帯：仕込む15分前から、外したあと5分まで
  const since = new Date(new Date(env.startedAt).getTime() - 15 * 60000);
  const until = new Date(env.endedAt ? new Date(env.endedAt).getTime() + 5 * 60000 : Date.now());
  const fmt = (d) => `'${d.toISOString().replace('T', ' ').slice(0, 19)}' WITH TIMEZONE 'UTC'`;
  const out = { case: env.case, report: env.report, since: since.toISOString(), until: until.toISOString(), evidence: [] };
  // 3つめの引数に証拠のidを書くと、その証拠だけを取り直して、今の缶詰に差し込む（例：node capture.js 3 deploy）
  const only = process.argv[3] ? process.argv[3].split(',') : null;
  const file = path.join(__dirname, '..', 'docs', 'data', `case${no}.json`);
  if (only) { const old = JSON.parse(fs.readFileSync(file, 'utf8')); out.since = old.since; out.until = old.until; out.evidence = old.evidence; }
  const sinceD = new Date(out.since), untilD = new Date(out.until);
  for (const e of EVIDENCE.filter((x) => !only || only.includes(x.id))) {
    const q = e.nrql.replace('{SINCE}', `'${sinceD.toISOString().replace('T', ' ').slice(0, 19)}'`).replace('{UNTIL}', `'${untilD.toISOString().replace('T', ' ').slice(0, 19)}'`) + " WITH TIMEZONE 'UTC'";
    try {
      const rows = clean(await nrql(q));
      const card = { id: e.id, title: e.title, chart: e.chart, nrql: q, results: rows };
      const at = out.evidence.findIndex((x) => x.id === e.id);
      if (at >= 0) out.evidence[at] = card; else out.evidence.push(card);
      console.log('ok ', e.id, rows.length);
    } catch (err) { console.log('NG ', e.id, err.message); }
  }
  const dir = path.join(__dirname, '..', 'docs', 'data'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `case${no}.json`), JSON.stringify(out));
  console.log('saved', path.join(dir, `case${no}.json`), `${(JSON.stringify(out).length / 1024).toFixed(1)}KB`);
})();
