// 探偵役の記録をとる共通部分
const fs = require('node:fs');
const path = require('node:path');
const LOG = (run) => path.join(__dirname, 'logs', `${run}.jsonl`);
function log(run, rec) { fs.appendFileSync(LOG(run), JSON.stringify({ t: new Date().toISOString(), ...rec }) + '\n'); }
const hm = (sec) => new Date(sec * 1000).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tokyo' });
const DROP = /^(host|hostname|entityGuid|entity\.guid|guid|accountId|account|appId|realAgentId|traceId|parentId|id|span\.id|trace\.id|endTimeSeconds)$/i;
function compact(rows) {
  return rows.map((r) => { const o = {}; for (const [k, v] of Object.entries(r)) { if (DROP.test(k)) continue;
    if (k === 'beginTimeSeconds') o['時刻(JST)'] = hm(v); else if (k === 'timestamp') o['時刻(JST)'] = hm(v / 1000);
    else o[k] = typeof v === 'number' ? Math.round(v * 10) / 10 : v; } return o; });
}
module.exports = { log, compact, hm };
