#!/bin/bash
# Feature shorts. bash promo/src/series/render.sh [id ...]   (no id: all of them; "all…" are the five in one film, "all-wide…" in 16:9)
# → docs/launch/series/<id>.mp4 and <id>-cover.png
set -euo pipefail
cd "$(dirname "$0")/../.."
export out=../docs/launch/series bin=./node_modules/.bin/remotion site=out/series/bundle
mkdir -p "$out" out/series
[[ $# -gt 0 ]] || set -- close-right jump send-ai circle history all all-en all-ja all-wide all-wide-en all-wide-ja
# Bundle once, then render two at a time from it.
"$bin" bundle src/series/entry.tsx --out-dir "$site" --log=error > /dev/null
one() {
set -euo pipefail
id=$1; raw=out/series/$id-raw.mp4
"$bin" still "$site" "cover-$id" "$out/$id-cover.png" --log=error
"$bin" render "$site" "$id" "$raw" --concurrency=4 --log=error
# Same loudness as the other films: -16 LUFS, video stream copied.
levels=$(ffmpeg -nostats -i "$raw" -af loudnorm=I=-16:TP=-2.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$levels" | grep "\"$1\"" | sed -E 's/.*: "([^"]+)".*/\1/'; }
length=$(ffprobe -v error -select_streams v:0 -show_entries stream=duration -of default=nw=1:nk=1 "$raw")
ffmpeg -v error -y -i "$raw" -c:v copy -af "loudnorm=I=-16:TP=-2.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=48000" -c:a aac -b:a 192k -movflags +faststart -t "$length" "$out/$id.mp4"
rm -f "$raw"
ffmpeg -nostats -i "$out/$id.mp4" -af ebur128=peak=true -f null - 2>&1 | grep -E '^ +(I|Peak):'
echo "→ docs/launch/series/$id.mp4 ($length s)"
}
export -f one
printf '%s\n' "$@" | xargs -P2 -I{} bash -c 'one {}'
