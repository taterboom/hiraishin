// node promo/src/series/levels.mjs — measure the music and effects (RMS dB over 120 ms) into levels.json.
import {execFileSync} from 'node:child_process';
import {readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const dir = fileURLToPath(new URL('../../public/', import.meta.url));
const RATE = 48000, SPAN = RATE * 0.12;
const load = (file) => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', dir + file, '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], {maxBuffer: 1 << 28});
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const db = (a) => +(10 * Math.log10(Math.max(1e-12, a.reduce((n, x) => n + x * x, 0) / a.length))).toFixed(1);
const perFrame = (file) => {
  const music = load(file);
  return Array.from({length: Math.floor((music.length - SPAN) * 30 / RATE)}, (_, i) => db(music.slice(i * RATE / 30, i * RATE / 30 + SPAN)));
};
writeFileSync(new URL('levels.json', import.meta.url), JSON.stringify({
  sfx: Object.fromEntries(readdirSync(dir + 'sfx').filter((f) => f.endsWith('.wav')).map((f) => [f.slice(0, -4), db(load('sfx/' + f).slice(0, SPAN))])),
  music: perFrame('music.wav'),
  'music-long': perFrame('music-long.wav'),
}) + '\n');
