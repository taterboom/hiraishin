#!/bin/bash
# Silent wide loops for the web pages. bash promo/src/series/loops.sh [id-locale ...]   (no argument: all fifteen)
# → site/media/<id>-<locale>.mp4 and .jpg (1600×900) for the pages, .gif (800×450) for the README and forum posts
set -euo pipefail
cd "$(dirname "$0")/../.."
export media=../site/media bin=./node_modules/.bin/remotion site=out/series/bundle-loops
mkdir -p "$media" out/series
[[ $# -gt 0 ]] || set -- {history,close-right,jump,send-ai,circle}-{zh,en,ja}
"$bin" bundle src/series/entry.tsx --out-dir "$site" --log=error > /dev/null
one() {
set -euo pipefail
"$bin" render "$site" "loop-$1" "out/series/loop-$1.mp4" --muted --scale=0.83333333 --crf=16 --concurrency=4 --log=error
raw=out/series/loop-$1.mp4
ffmpeg -v error -y -i "$raw" -an -c:v libx264 -preset veryslow -tune animation -crf 24 -pix_fmt yuv420p -movflags +faststart "$media/$1.mp4"
ffmpeg -v error -y -i "$raw" -frames:v 1 -q:v 4 "$media/$1.jpg"
ffmpeg -v error -y -i "$raw" -filter_complex "fps=12.5,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 "$media/$1.gif"
rm -f "$raw"
echo "→ $1"
}
export -f one
printf '%s\n' "$@" | xargs -P2 -I{} bash -c 'one {}'
