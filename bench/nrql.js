// 手で調べる：New Relic に NRQL を投げる（読むだけ）
//   node --env-file=.env nrql.js <記録名> "<NRQL>"
const { log, compact } = require('./common');
const [run, q] = process.argv.slice(2);
if (!/^\s*(SELECT|FROM|SHOW)\b/i.test(q || '')) { console.log('SELECT、FROM、SHOW で始まるNRQLだけを受け付けます'); process.exit(1); }
(async () => {
  const r = await fetch('https://api.newrelic.com/graphql', { method: 'POST', headers: { 'content-type': 'application/json', 'API-Key': process.env.NEW_RELIC_USER_KEY },
    body: JSON.stringify({ query: `{actor{account(id:${process.env.NEW_RELIC_ACCOUNT_ID}){nrql(query:${JSON.stringify(q)}){results}}}}` }) });
  const j = await r.json();
  if (j.errors) { log(run, { kind: 'nrql', q, error: true }); console.log('エラー:', JSON.stringify(j.errors).slice(0, 400)); return; }
  const rows = compact(j.data.actor.account.nrql.results);
  log(run, { kind: 'nrql', q, rows: rows.length });
  console.log(JSON.stringify(rows).slice(0, 6000));
})();
