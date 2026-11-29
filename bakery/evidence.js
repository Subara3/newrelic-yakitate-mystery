// 証拠の一覧（聞き込みの種類）と、New Relic への問い合わせ（NRQL）
// どの事件でも同じ一覧を使う。どれが決め手になるかは事件によって違う
// {SINCE} {UNTIL} は事件の時間帯に置きかえる
const APP = "appName = 'yakitate-bakery'";

const EVIDENCE = [
  { id: 'resp', title: '注文の応答時間', ask: ['遅い', '重い', '応答', 'いつから', '時間'],
    nrql: `SELECT average(duration) * 1000 AS '平均(ms)', percentile(duration, 95) * 1000 AS '95%(ms)' FROM Transaction WHERE ${APP} AND name = 'WebTransaction/Expressjs/POST//order' SINCE {SINCE} UNTIL {UNTIL} TIMESERIES 2 minutes`, chart: 'line' },
  { id: 'resp1m', title: '応答時間（1分きざみの最大）', ask: ['ときどき', '周期', '何分', '1分'],
    nrql: `SELECT max(duration) * 1000 AS '最大(ms)' FROM Transaction WHERE ${APP} AND name = 'WebTransaction/Expressjs/POST//order' SINCE {SINCE} UNTIL {UNTIL} TIMESERIES 1 minute`, chart: 'line' },
  { id: 'errrate', title: '注文のエラー率', ask: ['エラー', '失敗', '落ちる'],
    nrql: `SELECT percentage(count(*), WHERE error IS true) AS 'エラー率(%)' FROM Transaction WHERE ${APP} AND name = 'WebTransaction/Expressjs/POST//order' SINCE {SINCE} UNTIL {UNTIL} TIMESERIES 2 minutes`, chart: 'line' },
  { id: 'errmsg', title: 'エラーの中身', ask: ['エラーの中身', 'メッセージ', '何のエラー'],
    nrql: `SELECT count(*) FROM TransactionError WHERE ${APP} FACET error.message SINCE {SINCE} UNTIL {UNTIL} LIMIT 5`, chart: 'bar' },
  { id: 'errbyproduct', title: 'エラーを商品ごとに', ask: ['商品', 'パンごと', 'どのパン'],
    nrql: `SELECT count(*) FROM TransactionError WHERE ${APP} FACET productId SINCE {SINCE} UNTIL {UNTIL} LIMIT 10`, chart: 'bar' },
  { id: 'errbyversion', title: 'エラーを版ごとに', ask: ['版', 'バージョン', 'リリース'],
    nrql: `SELECT count(*) FROM TransactionError WHERE ${APP} FACET appVersion SINCE {SINCE} UNTIL {UNTIL} LIMIT 5`, chart: 'bar' },
  { id: 'spans', title: '注文の中で時間がかかっているところ', ask: ['どこが', '内訳', 'ボトルネック', '区間'],
    nrql: `SELECT average(duration) * 1000 AS '平均(ms)' FROM Span WHERE ${APP} AND (name LIKE 'DB %' OR name LIKE 'External/%') FACET name SINCE {SINCE} UNTIL {UNTIL} LIMIT 10`, chart: 'bar' },
  { id: 'db', title: 'データベースの時間の推移', ask: ['データベース', 'DB', '在庫', 'クエリ'],
    nrql: `SELECT average(duration) * 1000 AS '平均(ms)' FROM Span WHERE ${APP} AND name LIKE 'DB %' FACET name SINCE {SINCE} UNTIL {UNTIL} TIMESERIES 2 minutes LIMIT 5`, chart: 'line' },
  { id: 'external', title: '支払いAPIの時間の推移', ask: ['支払い', '外部', 'API', '決済'],
    nrql: `SELECT average(duration) * 1000 AS '平均(ms)', max(duration) * 1000 AS '最大(ms)' FROM Span WHERE ${APP} AND name LIKE 'External/%' SINCE {SINCE} UNTIL {UNTIL} TIMESERIES 2 minutes`, chart: 'line' },
  { id: 'deploy', title: 'デプロイの記録（変更の追跡）', ask: ['デプロイ', 'リリース', '変更', '更新'],
    nrql: `SELECT timestamp, version, description FROM Deployment WHERE entity.name = 'yakitate-bakery' SINCE {SINCE} UNTIL {UNTIL} LIMIT 10`, chart: 'table' },
  { id: 'batch', title: '売上の集計の記録', ask: ['集計', '夜', 'バッチ', '売上'],
    nrql: `SELECT count(*) AS '集計の回数' FROM BakeryBatch SINCE {SINCE} UNTIL {UNTIL} TIMESERIES 4 minutes`, chart: 'line' },
  { id: 'logwarn', title: '警告とエラーのログ', ask: ['ログ', '警告'],
    nrql: `SELECT count(*) FROM Log WHERE app = 'yakitate-bakery' AND level IN ('warn', 'error') FACET message SINCE {SINCE} UNTIL {UNTIL} LIMIT 10`, chart: 'bar' },
  { id: 'orders', title: '注文の数の推移', ask: ['注文数', '件数', 'お客'],
    nrql: `SELECT count(*) AS '注文' FROM Transaction WHERE ${APP} AND name = 'WebTransaction/Expressjs/POST//order' SINCE {SINCE} UNTIL {UNTIL} TIMESERIES 2 minutes`, chart: 'line' },
  { id: 'byproduct', title: '商品ごとの注文と失敗', ask: ['売れ行き', '商品ごと'],
    nrql: `SELECT count(*) AS '注文', filter(count(*), WHERE error IS true) AS '失敗' FROM Transaction WHERE ${APP} AND name = 'WebTransaction/Expressjs/POST//order' FACET productId SINCE {SINCE} UNTIL {UNTIL} LIMIT 10`, chart: 'bar' },
];

module.exports = { EVIDENCE };
