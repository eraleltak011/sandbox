#!/bin/sh
# sh A/kit/view.sh <works の JSON> <出力の接頭辞>
# 接頭辞_all.png  1枚に全部(全コマの明暗2背景、顔の拡大、等倍に近い並び)。まずこれだけ見る
# 接頭辞_light.png / _dark.png  コマ一覧(4倍)   接頭辞_x2.png  2倍
set -e
K="$(cd "$(dirname "$0")" && pwd)"; S="$K/../../.."
[ -n "$2" ] || { echo "使い方: sh view.sh 絵.json 出力の接頭辞"; exit 1; }
node "$K/check.mjs" "$1" || true
node "$K/view.mjs" "$1" "$2_all.png"
node "$S/tools/sheet.mjs" "$1" "$2_light.png" --zoom 4 --bg c7d8cc > /dev/null
node "$S/tools/sheet.mjs" "$1" "$2_dark.png" --zoom 4 --bg 1e3a3c > /dev/null
node "$S/tools/sheet.mjs" "$1" "$2_x2.png" --zoom 2 --bg a88b60 > /dev/null
