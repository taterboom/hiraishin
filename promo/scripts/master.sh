#!/bin/bash
# Final film: full-size render, then loudness to -16 LUFS / -1.5 dBTP (web video), video stream copied.
# Usage: scripts/master.sh [locale]   → out/hiraishin-promo-<locale>.mp4
set -e
cd "$(dirname "$0")/.."
LOCALE=${1:-en}
RAW=out/raw-$LOCALE.mp4; OUT=out/hiraishin-promo-$LOCALE.mp4
npx remotion render src/index.ts "Promo-$LOCALE" "$RAW" --log=error
M=$(ffmpeg -nostats -i "$RAW" -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$M" | grep "\"$1\"" | sed -E 's/.*: "([^"]+)".*/\1/'; }
ffmpeg -v error -y -i "$RAW" -c:v copy -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=48000" -c:a aac -b:a 192k -movflags +faststart "$OUT"
rm -f "$RAW"
ffmpeg -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"
echo "→ $OUT"
