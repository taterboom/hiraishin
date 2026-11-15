// Invariants of the performance, checked on numbers alone (no render): every gesture holds its
// sector from selection to release, the wheel never leaves the viewport, and the strip previews
// a tab that exists. Run: node scripts/check-show.mjs
import { GESTURES, showAt, VIEW_H, VIEW_W } from '../src/show';
import { FPS, DURATION } from '../src/timeline';

const problems: string[] = [];
for (let f = 0; f < DURATION * FPS; f++) {
  const t = f / FPS;
  const s = showAt(t);
  const g = GESTURES.find((x) => t >= x.open + 0.25 && t < x.release);
  if (g && s.wheel && s.wheel.activeIndex !== g.sector) problems.push(`${t.toFixed(2)}s ${g.id}: sector ${s.wheel.activeIndex} ≠ ${g.sector}`);
  if (s.wheel) {
    const { x, y } = s.wheel.center;
    if (x < 200 || x > VIEW_W - 200 || y < 200 || y > VIEW_H - 200) problems.push(`${t.toFixed(2)}s wheel centre ${x},${y} too close to the edge`);
  }
  if (s.previewTab !== null && !s.strip.some((tab) => tab.index === s.previewTab)) problems.push(`${t.toFixed(2)}s preview of a missing tab ${s.previewTab}`);
  if (!s.strip.some((tab) => tab.index === s.activeTab)) problems.push(`${t.toFixed(2)}s active tab ${s.activeTab} not in the strip`);
}
console.log(problems.length ? problems.slice(0, 30).join('\n') : 'show: all invariants hold');
process.exit(problems.length ? 1 : 0);
