#!/bin/bash
# Run from any directory on macOS with the dependencies installed in promo/.
set -euo pipefail
cd "$(dirname "$0")/../.."
out=../docs/launch/cn
mkdir -p "$out" out
bin=./node_modules/.bin/remotion
if [[ ${1:-all} != notes ]]; then
  "$bin" render src/cn/entry.tsx Job out/job-raw.mp4 --concurrency=4 --log=error
  "$bin" still src/cn/entry.tsx JobCover "$out/job-cover.png" --log=error
  # Match the master film's web playback levels.
  measurement=$(ffmpeg -nostats -i out/job-raw.mp4 -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
  get() { echo "$measurement" | grep "\"$1\"" | sed -E 's/.*: "([^"]+)".*/\1/'; }
  ffmpeg -v error -y -i out/job-raw.mp4 -c:v copy -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=48000" -c:a aac -b:a 192k -movflags +faststart -t 17.4 "$out/job.mp4"
fi
if [[ ${1:-all} != video ]]; then
  "$bin" render src/cn/entry.tsx Notes out/note-frames --sequence --image-format=png --log=error
  i=1
  for file in out/note-frames/*.png; do
    cp "$file" "$out/note-0$i.png"
    i=$((i+1))
  done
  test "$i" = 6
  (cd "$out" && zip -q -X notes.zip note-0{1..5}.png)
fi
