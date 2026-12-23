#!/bin/bash
# bash promo/src/intl/render.sh [en|ja] [Feed|Short]
set -euo pipefail
cd "$(dirname "$0")/../.."
out=../docs/launch/intl
mkdir -p "$out" out/intl
bin=./node_modules/.bin/remotion
entry=src/intl/entry.tsx
for locale in ${1:-en ja}; do
  for shape in ${2:-Feed Short}; do
    case "$shape" in
      Feed) aspect=4x5 ;;
      Short) aspect=9x16 ;;
      *) echo 'Use Feed or Short' >&2; exit 1 ;;
    esac
    file="$out/$locale-$aspect"
    raw="out/intl/$locale-$aspect.mp4"
    if [[ ${MASTER_ONLY:-0} != 1 ]]; then
      "$bin" render "$entry" "$shape-$locale" "$raw" --concurrency=4 --log=error
      "$bin" still "$entry" "Cover-$shape-$locale" "$file.png" --log=error
    fi
    duration=$(ffprobe -v error -select_streams v:0 -show_entries stream=duration -of default=nw=1:nk=1 "$raw")
    levels=$(ffmpeg -nostats -i "$raw" -af loudnorm=I=-16:TP=-2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
    get_level() { echo "$levels" | grep "\"$1\"" | sed -E 's/.*: "([^"]+)".*/\1/'; }
    ffmpeg -loglevel error -y -i "$raw" -c:v copy -af "loudnorm=I=-16:TP=-2:LRA=11:measured_I=$(get_level input_i):measured_TP=$(get_level input_tp):measured_LRA=$(get_level input_lra):measured_thresh=$(get_level input_thresh):offset=$(get_level target_offset):linear=true,aresample=48000" -c:a aac -b:a 192k -t "$duration" -movflags +faststart "$file.mp4"
    echo "Rendered $file.mp4"
    ffmpeg -nostats -i "$file.mp4" -af ebur128=peak=true -f null - 2>&1 | grep -E '^ +[[:space:]]*(I|Peak):'
  done
done
