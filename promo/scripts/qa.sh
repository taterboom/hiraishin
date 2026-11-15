#!/bin/bash
# Self-check (playbook rule 5): render the whole film at half size, then a contact sheet and the
# frames named on the command line, in seconds.  Usage: scripts/qa.sh [locale] [sec ...]
set -e
cd "$(dirname "$0")/.."
LOCALE=${1:-en}; shift || true
mkdir -p out/qa
npx remotion render src/index.ts "Promo-$LOCALE" out/qa/draft.mp4 --scale=0.5 --muted --log=error
ffmpeg -v error -y -i out/qa/draft.mp4 -vf "fps=2,scale=320:-1,tile=6x10" -frames:v 1 out/qa/contact.png
for s in "$@"; do
  ffmpeg -v error -y -ss "$s" -i out/qa/draft.mp4 -frames:v 1 "out/qa/t$s.png"
done
echo QA_DONE
