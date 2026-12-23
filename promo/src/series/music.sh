#!/bin/bash
# bash promo/src/series/music.sh → public/music-long.wav, the soundtrack of the all-in-one film.
# music.wav repeats itself exactly 667826 samples later around frame 770, so it is spliced there twice.
set -euo pipefail
cd "$(dirname "$0")/../../public"
end=$((770 * 1600)); start=$((end - 667826)); half=480
ffmpeg -v error -y -i music.wav -filter_complex "asplit=3[a][b][c];
[a]atrim=end_sample=$((end + half))[a1];
[b]atrim=start_sample=$((start - half)):end_sample=$((end + half)),asetpts=PTS-STARTPTS[b1];
[c]atrim=start_sample=$((start - half)),asetpts=PTS-STARTPTS[c1];
[a1][b1]acrossfade=ns=$((half * 2))[ab];[ab][c1]acrossfade=ns=$((half * 2))" music-long.wav
