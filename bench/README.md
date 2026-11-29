# 探偵役のClaudeで比べた記録

答えを知らないClaude（Sonnet）を探偵役にして、同じ事件を2通りで解かせた記録です。

- 手で調べる（A）：通報の一文と時間帯だけを渡し、`nrql.js` で New Relic に NRQL を自分で書いて投げる
- トレースに聞く（B）：`ask.js` で、ゲームと同じ聞き込みの仕組み（`docs/index.html` の askClaude、モデルは Haiku）に日本語で聞く

`logs/round1` は最初の回、`logs/round2` は容疑者の分け方（「夜の処理」→「定期処理」）を直したあとに事件7だけ解き直した回です。1行が1回の問い合わせ（nrql / ask）か告発（accuse）です。
