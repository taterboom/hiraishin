// Full-frame beats that are not inside the browser: title, sector layouts, points, end card,
// plus the fixed caption slot and the Alt keycap.
import { Wheel } from '../../ui/overlay/Wheel';
import { t as tr } from '../../src/i18n.js';
import { actionInfo, LAYOUTS } from './actions';
import { clamp, ease, prog, track } from './anim';
import type { Copy } from './copy';
import { BEAT, BEATS } from './timeline';
import type { Show } from './show';
import type { Layout } from './layout';

/** Set per locale on the film's root (Promo.tsx), so Japanese text gets Japanese glyphs. */
export const FONT = 'var(--font)';
export const B = { bg: '#141a16', ink: '#eef2ec', muted: '#9aa49c', amber: '#f2cf73', sage: '#a6be97' };

/** The site mark, drawn here so its lightning stroke can draw itself on. */
function Mark({ size, draw = 1 }: { size: number; draw?: number }) {
  const bolt = 'M70.3 -12 L25 74 L54 70 L38.5 132 M81.5 -12 L66 50 L95 46 L49.7 132';
  return (
    <svg width={size} height={size} viewBox="0 0 120 120">
      <defs><clipPath id="tile"><rect width="120" height="120" rx="26" /></clipPath></defs>
      <g clipPath="url(#tile)">
        <path fill="#2e382b" fillRule="evenodd" d="M0 0 H120 V120 H0 Z M70.3 -12 L81.5 -12 L66 50 L95 46 L49.7 132 L38.5 132 L54 70 L25 74 Z" />
        <path d={bolt} fill="none" stroke="#8aa382" strokeWidth={2.5} strokeLinejoin="round" transform="translate(-3,3)" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        <path d={bolt} fill="none" stroke="#f2cf73" strokeWidth={3.5} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
      </g>
    </svg>
  );
}

export function Title({ t, copy }: { t: number; copy: Copy }) {
  const [a, b] = BEATS.title;
  if (t < a - 0.2 || t > b + 0.15) return null;
  const out = 1 - prog(t, b - 0.12, b + 0.08);
  const markS = track(t, [[a - 0.05, 0.6], [a + 0.16, 1.08, ease.out], [a + 0.34, 0.98, ease.inOut], [a + 0.5, 1, ease.inOut]]);
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: out, transform: `scale(${1 + (1 - out) * 0.04})` }}>
      <div style={{ transform: `scale(${markS})`, opacity: clamp(prog(t, a - 0.05, a + 0.08)), borderRadius: 52, boxShadow: '0 24px 60px rgba(0,0,0,.4)' }}>
        <Mark size={200} draw={ease.inOut(prog(t, a + 0.05, a + 0.45))} />
      </div>
      <div style={{ marginTop: 44, font: `700 104px/1 ${FONT}`, color: B.ink, letterSpacing: -2, opacity: prog(t, a + 0.2, a + 0.38), transform: `translateY(${(1 - ease.out(prog(t, a + 0.2, a + 0.5))) * 24}px)` }}>
        Hiraishin
      </div>
      <div style={{ marginTop: 30, padding: '0 60px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 22, font: `500 46px/1.2 ${FONT}`, color: B.amber }}>
        {copy.tagline.map((word, i) => {
          const at = a + BEAT * (2 + i);
          return <span key={word} style={{ opacity: prog(t, at - 0.04, at + 0.1), transform: `translateY(${(1 - ease.outOver(prog(t, at - 0.04, at + 0.22))) * 18}px)` }}>{word}</span>;
        })}
      </div>
    </div>
  );
}

export function Sectors({ t, layout }: { t: number; layout: Layout }) {
  const [a, b] = BEATS.sectors;
  if (t < a - 0.1 || t > b + 0.1) return null;
  const k = Math.min(3, Math.max(0, Math.floor((t - a) / BEAT)));
  const at = a + k * BEAT;
  const slots = LAYOUTS[k].map(actionInfo);
  const pop = track(t, [[at, 0.95], [at + 0.07, 1.035, ease.out], [at + 0.2, 1, ease.inOut]]);
  const vis = Math.min(prog(t, a - 0.1, a + 0.08), 1 - prog(t, b - 0.1, b + 0.1));
  const active = [1, 2, 3, 4][k];
  return (
    <div style={{ position: 'absolute', left: layout.sectors.x, top: layout.sectors.y, width: 0, height: 0, opacity: vis, transform: `scale(${layout.sectors.scale * pop * (0.9 + vis * 0.1)})` }}>
      <Wheel slots={slots} activeIndex={active} position={{ left: 0, top: 0 }} hint={tr('overlay.hint.release')} rightCount={8} showHint unavailable={() => ''} />
      <div style={{ position: 'absolute', left: -60, top: 205, width: 120, textAlign: 'center', font: `700 28px/1 ${FONT}`, color: B.amber }}>{slots.length}</div>
    </div>
  );
}

export function Points({ t, copy }: { t: number; copy: Copy }) {
  const [a, b] = BEATS.points;
  if (t < a - 0.1 || t > b + 0.1) return null;
  const out = 1 - prog(t, b - 0.15, b + 0.02);
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34, opacity: out }}>
      {copy.points.map((line, i) => {
        const at = a + BEAT * 2 * i;
        const p = prog(t, at - 0.04, at + 0.26);
        return (
          <div key={line} style={{ display: 'flex', alignItems: 'center', gap: 28, opacity: prog(t, at - 0.04, at + 0.1), transform: `translateY(${(1 - ease.outOver(p)) * 30}px)` }}>
            <svg width="54" height="54" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill={B.sage} /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#1b201d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ease.out(prog(t, at + 0.06, at + 0.3))} /></svg>
            <span style={{ font: `650 76px/1.1 ${FONT}`, color: B.ink, letterSpacing: -1 }}>{line}</span>
          </div>
        );
      })}
    </div>
  );
}

export function End({ t, copy }: { t: number; copy: Copy }) {
  const [a] = BEATS.end;
  if (t < a - 0.05) return null;
  const markS = track(t, [[a, 0.7], [a + 0.18, 1.06, ease.out], [a + 0.36, 1, ease.inOut]]);
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
        <div style={{ transform: `scale(${markS})`, opacity: prog(t, a, a + 0.1), borderRadius: 40, boxShadow: '0 20px 50px rgba(0,0,0,.4)' }}>
          <Mark size={150} draw={ease.inOut(prog(t, a + 0.05, a + 0.4))} />
        </div>
        <div style={{ opacity: prog(t, a + 0.15, a + 0.33), transform: `translateX(${(1 - ease.out(prog(t, a + 0.15, a + 0.5))) * -24}px)` }}>
          <div style={{ font: `700 112px/1 ${FONT}`, color: B.ink, letterSpacing: -2 }}>Hiraishin</div>
          <div style={{ marginTop: 14, font: `500 40px/1.2 ${FONT}`, color: B.amber }}>{copy.endLine}</div>
        </div>
      </div>
      <div style={{ marginTop: 70, font: `500 34px/1.2 ${FONT}`, color: B.muted, opacity: prog(t, a + 0.5, a + 0.7) }}>{copy.endStore}</div>
    </div>
  );
}

export function Caption({ show, copy, layout }: { show: Show; copy: Copy; layout: Layout }) {
  const c = layout.caption;
  if (!show.caption) return null;
  const value = copy[show.caption.id];
  const [main, sub] = Array.isArray(value) ? value : [value, ''];
  return (
    <div style={{ position: 'absolute', left: (layout.w - c.width) / 2, width: c.width, top: c.top, textAlign: 'center', textWrap: 'balance', wordBreak: 'auto-phrase' as never, opacity: show.caption.opacity, transform: `translateY(${show.caption.rise}px)` }}>
      <div style={{ font: `650 ${c.main}px/1.15 ${FONT}`, color: B.ink, letterSpacing: -0.5 }}>{main}</div>
      {sub && <div style={{ marginTop: 14, font: `450 ${c.sub}px/1.2 ${FONT}`, color: B.muted }}>{sub}</div>}
    </div>
  );
}

export function Keycap({ show, copy, layout }: { show: Show; copy: Copy; layout: Layout }) {
  const kc = layout.keycap;
  const t = show.t;
  const vis = Math.min(prog(t, BEATS.previous[0], BEATS.previous[0] + 0.2), 1 - prog(t, BEATS.points[0] - 0.15, BEATS.points[0]))
    * (1 - Math.min(prog(t, BEATS.sectors[0] - 0.1, BEATS.sectors[0] + 0.05), 1 - prog(t, BEATS.sectors[1] - 0.05, BEATS.sectors[1] + 0.1)));
  if (vis <= 0) return null;
  const down = show.altDown;
  return (
    <div style={{ position: 'absolute', left: kc.left, top: kc.top, width: 132, height: 104, opacity: vis, transform: `scale(${kc.scale})`, transformOrigin: '0 0' }}>
      <div style={{ position: 'absolute', inset: '8px 0 0 0', borderRadius: 16, background: down ? '#8a6f3f' : '#2a322d' }} />
      <div style={{
        position: 'absolute', left: 0, right: 0, top: down ? 6 : 0, height: 96, borderRadius: 16, boxSizing: 'border-box', padding: '12px 16px',
        background: down ? B.amber : '#39433d', color: down ? '#2a2112' : B.ink, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        boxShadow: down ? '0 0 0 6px rgba(242,207,115,.18)' : 'none',
      }}>
        <span style={{ font: `600 22px/1 ${FONT}`, textAlign: 'right' }}>{copy.keyTop}</span>
        <span style={{ font: `600 20px/1 ${FONT}` }}>{copy.keyBottom}</span>
      </div>
    </div>
  );
}
