#!/bin/bash
# 事件を順に起こして、終わるたびに証拠を缶詰にする（事件1は先に仕込み済み）
cd "$(dirname "$0")"
wait_end() { until grep -q endedAt "cases/封筒_$1.json" 2>/dev/null; do sleep 20; done; }
cap() { sleep 360; node --env-file=.env capture.js "$1" > "capture_$1.log" 2>&1; }   # 終わってから6分待つ（取り込みの遅れの分）
wait_end 1; cap 1
for c in 3 5 6 7; do
  sleep 240                              # 事件と事件のあいだは、ふだんの状態に戻す
  node culprit.js "$c" 30 > "culprit_$c.log" 2>&1
  cap "$c"
done
echo all done
