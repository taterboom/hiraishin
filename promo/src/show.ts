// The whole film as one pure function of time (playbook rule 2): showAt(t) says where every
// tab, pointer, wheel, card and caption is at film second t. Nothing reads the previous frame, so
// any frame can be computed — and checked — on its own.
import { sectorAt, HINT_DELAY } from '../../ui/overlay/Wheel';
import { BEATS, BEAT } from './timeline';
import { clamp, ease, prog, track, type Key } from './anim';

// ---------------------------------------------------------------- browser geometry (window px)
export const WIN_W = 1200;
export const STRIP_H = 46;
export const TOOL_H = 42;
export const VIEW_Y = STRIP_H + TOOL_H;
export const VIEW_W = 1200;
export const VIEW_H = 612;
export const WIN_H = VIEW_Y + VIEW_H;
export const STRIP_X0 = 84;
export const STRIP_X1 = WIN_W - 44;
export const TAB_MAX = 240;
/** Where the pointer rests on the page and where the wheels open (window px). */
const REST = { x: 600, y: VIEW_Y + 300 };
/** How far a flick travels: past the ring's middle (radius 132) so the sector is unambiguous. */
const FLICK = 150;

export const TAB_COUNT = 14;
export const SITE_TAB = 9;
export const DOC_A_TAB = 2;
export const DOC_B_TAB = 5;
/** Where the text selection in DOC_B ends: the second wheel-free gesture starts here (window px). */
export const SELECT_END = { x: 556, y: VIEW_Y + 352 };
/** The overlay keeps the wheel's centre this far from every viewport edge (ui/overlay/main.tsx). */
const EDGE = 208;
const fit = (p: { x: number; y: number }) => ({
  x: Math.max(EDGE, Math.min(p.x, VIEW_W - EDGE)),
  y: VIEW_Y + Math.max(EDGE, Math.min(p.y - VIEW_Y, VIEW_H - EDGE)),
});

// ---------------------------------------------------------------- gestures
interface Gesture {
  id: string;
  /** Alt held. */
  alt: [number, number];
  /** First movement: the wheel opens where it starts (a small anticipation back, then the flick). */
  open: number;
  flickEnd: number;
  sector: number;
  release: number;
  center: { x: number; y: number };
  /** Where the pointer starts; the wheel's centre is this point kept clear of the viewport edges. */
  origin?: { x: number; y: number };
  /** The tab the strip pre-selects while this sector is chosen, and how scrolling moves it. */
  preview?: number;
  scrolls?: Array<{ t: number; offset: number; tab: number }>;
}

const dir = (sector: number) => {
  const a = (sector * 45 * Math.PI) / 180;
  return { x: Math.sin(a), y: -Math.cos(a) };
};

export const GESTURES: Gesture[] = [
  { id: 'previous', alt: [4.62, 6.525], open: 4.8, flickEnd: 5.0, sector: 3, release: 6.525, center: REST, preview: DOC_A_TAB },
  { id: 'back', alt: [8.85, 9.79], open: 9.0, flickEnd: 9.17, sector: 0, release: 9.79, center: REST, preview: SITE_TAB },
  {
    id: 'scroll', alt: [11.45, 14.79], open: 11.6, flickEnd: 11.8, sector: 6, release: 14.79, center: REST, preview: SITE_TAB - 1,
    scrolls: [
      { t: 13.05, offset: -2, tab: SITE_TAB - 2 },
      { t: 13.48, offset: -3, tab: SITE_TAB - 3 },
      { t: 13.92, offset: -4, tab: SITE_TAB - 4 },
    ],
  },
  { id: 'close', alt: [15.75, 17.4], open: 15.86, flickEnd: 16.04, sector: 5, release: 17.4, center: REST },
  { id: 'send', alt: [21.72, 22.62], open: 21.86, flickEnd: 22.05, sector: 7, release: 22.62, center: fit(SELECT_END), origin: SELECT_END },
];

const flickTip = (g: Gesture, length = FLICK) => {
  const d = dir(g.sector);
  const o = g.origin ?? g.center;
  return { x: o.x + d.x * length, y: o.y + d.y * length };
};

/** Pointer keys for one gesture: anticipation (pull back 8 px), flick with overshoot, settle. */
function gestureKeys(g: Gesture): { x: Key[]; y: Key[] } {
  const d = dir(g.sector);
  const o = g.origin ?? g.center;
  const back = { x: o.x - d.x * 8, y: o.y - d.y * 8 };
  const over = flickTip(g, FLICK * 1.06);
  const tip = flickTip(g);
  const a = g.open + (g.flickEnd - g.open) * 0.25;
  return {
    // The hand holds still on the sector until the release; only then does it drift home.
    x: [[g.open, o.x], [a, back.x, ease.out], [g.flickEnd, over.x, ease.out], [g.flickEnd + 0.12, tip.x, ease.inOut], [g.release + 0.15, tip.x]],
    y: [[g.open, o.y], [a, back.y, ease.out], [g.flickEnd, over.y, ease.out], [g.flickEnd + 0.12, tip.y, ease.inOut], [g.release + 0.15, tip.y]],
  };
}

// ---------------------------------------------------------------- tab strip
export const tabX = (index: number, widths: number[]) => STRIP_X0 + widths.slice(0, index).reduce((s, w) => s + w, 0);

/** 0..1 presence of each tab (closing tabs shrink away, the AI tab grows in). */
const CLOSE_AT = 18.3;
const AI_AT = 22.7;
function presence(t: number) {
  const list: Array<{ key: string; index: number; p: number }> = [];
  for (let i = 0; i < TAB_COUNT; i++) {
    const p = i > DOC_B_TAB ? 1 - ease.in(prog(t, CLOSE_AT + (i - DOC_B_TAB - 1) * 0.035, CLOSE_AT + (i - DOC_B_TAB - 1) * 0.035 + 0.2)) : 1;
    list.push({ key: `t${i}`, index: i, p });
    if (i === DOC_B_TAB) list.push({ key: 'ai', index: -1, p: ease.outOver(prog(t, AI_AT, AI_AT + 0.28)) });
  }
  return list.filter((tab) => tab.p > 0.001);
}

export function stripLayout(t: number) {
  const tabs = presence(t);
  const total = tabs.reduce((s, tab) => s + tab.p, 0);
  const unit = Math.min(TAB_MAX, (STRIP_X1 - STRIP_X0) / Math.max(1, total));
  let x = STRIP_X0;
  return tabs.map((tab) => {
    const w = unit * tab.p;
    const out = { ...tab, x, w };
    x += w;
    return out;
  });
}
const tabCenter = (t: number, index: number) => {
  const tab = stripLayout(t).find((item) => item.index === index)!;
  return { x: tab.x + tab.w / 2, y: STRIP_H / 2 + 2 };
};

const ACTIVE: Array<[number, number]> = [[0, DOC_A_TAB], [1.32, SITE_TAB], [6.525, DOC_A_TAB], [9.79, SITE_TAB], [14.79, DOC_B_TAB]];
const activeTab = (t: number) => ACTIVE.filter(([at]) => t >= at).at(-1)![1];

// ---------------------------------------------------------------- pointer
const HOOK_CLICK = 1.32;
const CONFIRM_CLICK = 18.27;
/** Confirmation card's "Close 8" button, relative to the wheel centre (measured from a frame). */
const CLOSE_BUTTON = { x: 90, y: 66 };
const SELECT = [21.0, 21.55] as const;
const SELECT_START = { x: 252, y: VIEW_Y + 284 };

function pointerKeys(): { x: Key[]; y: Key[] } {
  const siteTab = tabCenter(0, SITE_TAB);
  const x: Key[] = [[0, 420], [0.38, 190, ease.inOut], [0.7, 390, ease.inOut], [0.9, 450, ease.inOut], [1.22, siteTab.x, ease.inOut], [4.3, REST.x, ease.inOut]];
  const y: Key[] = [[0, 300], [0.38, 24, ease.inOut], [0.7, 26, ease.inOut], [0.9, 22, ease.inOut], [1.22, 24, ease.inOut], [4.3, REST.y, ease.inOut]];
  const after: Record<string, { x: Key[]; y: Key[] }> = {
    previous: { x: [[7.4, REST.x, ease.inOut]], y: [[7.4, REST.y, ease.inOut]] },
    back: { x: [[10.6, REST.x, ease.inOut]], y: [[10.6, REST.y, ease.inOut]] },
    scroll: { x: [[15.5, REST.x, ease.inOut]], y: [[15.5, REST.y, ease.inOut]] },
    close: {
      x: [[17.5, flickTip(GESTURES[3]).x], [18.05, REST.x + CLOSE_BUTTON.x, ease.inOut], [20.6, SELECT_START.x, ease.inOut], [SELECT[0], SELECT_START.x], [SELECT[1], SELECT_END.x, ease.inOut]],
      y: [[17.5, flickTip(GESTURES[3]).y], [18.05, REST.y + CLOSE_BUTTON.y, ease.inOut], [20.6, SELECT_START.y, ease.inOut], [SELECT[0], SELECT_START.y], [SELECT[1], SELECT_END.y, ease.inOut]],
    },
    send: { x: [[24.0, SELECT_END.x + 60, ease.inOut]], y: [[24.0, SELECT_END.y + 120, ease.inOut]] },
  };
  for (const g of GESTURES) {
    const k = gestureKeys(g);
    x.push(...k.x, ...after[g.id].x);
    y.push(...k.y, ...after[g.id].y);
  }
  x.sort((a, b) => a[0] - b[0]);
  y.sort((a, b) => a[0] - b[0]);
  return { x, y };
}
const POINTER = pointerKeys();
const pointerAt = (t: number) => ({ x: track(t, POINTER.x), y: track(t, POINTER.y) });

/** First moment the pointer is inside the gesture's sector: the real hint timer starts there. */
const selectedAt = (g: Gesture) => {
  for (let t = g.open; t < g.release; t += 1 / 240) {
    const p = pointerAt(t);
    if (sectorAt(p.x - g.center.x, p.y - g.center.y, 8) === g.sector) return t;
  }
  return g.release;
};
const SELECTED = GESTURES.map(selectedAt);

// ---------------------------------------------------------------- camera
/** Camera scale (1 = whole window) and the window point kept at the centre of the frame. */
const WIDE = WIN_H / 2;
/** Pushed in on a wheel while keeping the tab strip in frame (its preview is part of the point). */
const NEAR = 330;
const CAM_S: Key[] = [
  [0, 1.55], [0.9, 1.5, ease.soft], [1.55, 1.15, ease.inOut], [4.35, 1], [4.7, 1], [5.25, 1.2, ease.inOut], [6.6, 1.2], [7.3, 1, ease.inOut],
  [8.9, 1], [9.35, 1.2, ease.inOut], [10.3, 1.2], [10.9, 1, ease.inOut], [11.5, 1], [12.0, 1.2, ease.inOut], [14.9, 1.2], [15.5, 1, ease.inOut],
  [15.8, 1], [16.3, 1.3, ease.inOut], [18.15, 1.3], [18.6, 1, ease.inOut], [20.9, 1], [21.45, 1.15, ease.inOut], [22.62, 1.15], [23.0, 1, ease.inOut],
];
const CAM_Y: Key[] = [
  [0, 210], [0.9, 215, ease.soft], [1.55, WIDE, ease.inOut], [4.7, WIDE], [5.25, NEAR, ease.inOut], [6.6, NEAR], [7.3, WIDE, ease.inOut],
  [8.9, WIDE], [9.35, NEAR, ease.inOut], [10.3, NEAR], [10.9, WIDE, ease.inOut],
  [11.5, WIDE], [12.0, NEAR, ease.inOut], [14.9, NEAR], [15.5, WIDE, ease.inOut],
  [15.8, WIDE], [16.3, REST.y - 10, ease.inOut], [18.15, REST.y - 10], [18.6, WIDE, ease.inOut],
  [20.9, WIDE], [21.45, 380, ease.inOut], [22.62, 380], [23.0, WIDE, ease.inOut],
];
const CAM_X: Key[] = [[0, 520], [0.9, 600, ease.soft], [1.55, WIN_W / 2, ease.inOut]];

// ---------------------------------------------------------------- captions
export type CaptionId = 'hook' | 'previous' | 'back' | 'scroll' | 'close' | 'sectors' | 'send';
const CAPTIONS: Array<[CaptionId, number, number]> = [
  ['hook', 0.12, 1.62], ['previous', 4.5, 8.6], ['back', 8.78, 11.22], ['scroll', 11.4, 15.58],
  ['close', 15.74, 19.06], ['sectors', 19.2, 20.82], ['send', 20.96, 24.28],
];
const FADE_OUT = 0.1;
const FADE_IN = 0.18;

// ---------------------------------------------------------------- the function
export interface WheelState {
  gesture: string;
  center: { x: number; y: number };
  activeIndex: number | null;
  showHint: boolean;
  offset: number | null;
  scrollCue: boolean;
  /** Seconds since the scroll cue appeared, to pin its CSS roll animation to this frame. */
  cueAge: number;
  opacity: number;
  scale: number;
}

export interface Show {
  t: number;
  activeTab: number;
  previewTab: number | null;
  strip: ReturnType<typeof stripLayout>;
  pointer: { x: number; y: number; visible: boolean };
  click: number;
  scrollPulse: number;
  altDown: boolean;
  wheel: WheelState | null;
  confirm: { opacity: number; scale: number; pressed: boolean } | null;
  selectWords: number;
  toast: number;
  camera: { s: number; x: number; y: number };
  browser: { opacity: number; scale: number; dim: number };
  caption: { id: CaptionId; opacity: number; rise: number } | null;
}

export function showAt(t: number): Show {
  // Gesture in progress (open … release, plus a short fade).
  let wheel: WheelState | null = null;
  let previewTab: number | null = null;
  let altDown = false;
  let scrollPulse = 0;
  GESTURES.forEach((g, i) => {
    if (t >= g.alt[0] && t < g.alt[1]) altDown = true;
    const scrolled = (g.scrolls ?? []).filter((s) => t >= s.t);
    for (const s of g.scrolls ?? []) if (t >= s.t) scrollPulse = Math.max(scrollPulse, 1 - prog(t, s.t, s.t + 0.25));
    if (t < g.open || t >= g.release + 0.12) return;
    const p = pointerAt(Math.min(t, g.release));
    const activeIndex = sectorAt(p.x - g.center.x, p.y - g.center.y, 8);
    const selected = SELECTED[i];
    const hintAt = selected + HINT_DELAY / 1000;
    const steppable = g.id === 'scroll' || g.id === 'back' || g.id === 'previous';
    const scrollable = g.id === 'scroll' || g.id === 'back';
    wheel = {
      gesture: g.id,
      center: { x: g.center.x, y: g.center.y - VIEW_Y },
      activeIndex,
      showHint: t >= hintAt || scrolled.length > 0,
      offset: scrolled.length ? scrolled.at(-1)!.offset : null,
      scrollCue: scrollable && steppable && t >= hintAt,
      cueAge: Math.max(0, t - hintAt),
      opacity: t < g.release ? clamp(prog(t, g.open, g.open + 0.06)) : 1 - prog(t, g.release, g.release + 0.1),
      scale: track(t, [[g.open, 0.9], [g.open + 0.08, 1.02, ease.out], [g.open + 0.16, 1, ease.inOut]]),
    };
    if (g.preview !== undefined && t >= selected && t < g.release) previewTab = scrolled.length ? scrolled.at(-1)!.tab : g.preview;
  });

  const confirmIn = GESTURES[3].release;
  const confirm = t >= confirmIn && t < CONFIRM_CLICK + 0.12
    ? {
      opacity: t < CONFIRM_CLICK ? prog(t, confirmIn, confirmIn + 0.08) : 1 - prog(t, CONFIRM_CLICK, CONFIRM_CLICK + 0.12),
      scale: track(t, [[confirmIn, 0.94], [confirmIn + 0.1, 1.02, ease.out], [confirmIn + 0.18, 1, ease.inOut]]),
      pressed: t >= CONFIRM_CLICK - 0.05,
    }
    : null;

  const click = Math.max(1 - prog(t, HOOK_CLICK, HOOK_CLICK + 0.3), t >= CONFIRM_CLICK ? 1 - prog(t, CONFIRM_CLICK, CONFIRM_CLICK + 0.3) : 0) * (t >= HOOK_CLICK ? 1 : 0);

  // Browser presence: hidden under the title, dimmed behind the sector demo, gone for the close.
  const [titleIn, titleOut] = BEATS.title;
  const [secIn, secOut] = BEATS.sectors;
  const pointsIn = BEATS.points[0];
  const hidden = Math.max(
    track(t, [[titleIn - 0.14, 0], [titleIn, 1, ease.in], [titleOut - 0.1, 1], [titleOut + 0.12, 0, ease.out]]),
    track(t, [[pointsIn - 0.12, 0], [pointsIn + 0.06, 1, ease.in]]),
  );
  const dim = track(t, [[secIn - 0.1, 0], [secIn + 0.08, 1, ease.out], [secOut - 0.1, 1], [secOut + 0.1, 0, ease.inOut]]);

  // Caption slot: fixed position, fade old out (0.1 s) before the new fades in (0.18 s).
  let caption: Show['caption'] = null;
  for (const [id, a, b] of CAPTIONS) {
    if (t < a || t >= b) continue;
    const opacity = Math.min(prog(t, a, a + FADE_IN), 1 - prog(t, b - FADE_OUT, b));
    caption = { id, opacity, rise: (1 - ease.out(prog(t, a, a + 0.3))) * 14 };
  }

  const pointer = pointerAt(t);
  return {
    t,
    activeTab: activeTab(t),
    previewTab,
    strip: stripLayout(t),
    pointer: { ...pointer, visible: t < titleIn - 0.05 || (t > titleOut && t < pointsIn) },
    click,
    scrollPulse,
    altDown,
    wheel,
    confirm,
    selectWords: ease.inOut(prog(t, SELECT[0], SELECT[1])),
    toast: track(t, [[AI_AT, 0], [AI_AT + 0.25, 1, ease.outOver], [24.1, 1], [24.3, 0]]),
    camera: { s: track(t, CAM_S), x: track(t, CAM_X), y: track(t, CAM_Y) },
    browser: { opacity: 1 - hidden, scale: 1 - hidden * 0.06, dim },
    caption,
  };
}

/** Sound cues: [film second, file, gain]. Hits sit on the frame of the event (WAVs are trimmed
 *  to their attack, so there is no MP3 decoder delay to lead by). */
export function soundCues(): Array<[number, string, number]> {
  const cues: Array<[number, string, number]> = [
    [HOOK_CLICK, 'click', 1],
    [BEATS.title[0] - 0.393, 'riser', 0.3],
    [BEATS.title[0], 'woosh', 0.45],
    [BEATS.title[1] - 0.06, 'swoosh', 0.25],
    [BEATS.sectors[0] - 0.06, 'swoosh', 0.25],
    [BEATS.points[0] - 0.06, 'swoosh', 0.25],
    [GESTURES[3].release, 'pop', 0.3],
    [CONFIRM_CLICK, 'click', 1],
    [CLOSE_AT + 0.1, 'ding', 0.5],
    [AI_AT, 'ding', 0.5],
    [BEATS.end[0], 'woosh', 0.4],
  ];
  for (const g of GESTURES) {
    cues.push([g.alt[0], 'key', 0.6], [g.open, 'pop', 0.3], [g.open + 0.03, 'flick', 0.22], [g.release, 'click', 1]);
    for (const s of g.scrolls ?? []) cues.push([s.t, 'tick', 1]);
  }
  // Each caption arrives with a short swoosh; 'sectors' already has the scene-change swoosh.
  for (const [id, at] of CAPTIONS) if (id !== 'sectors') cues.push([at, 'swoosh', 0.8]);
  for (let k = 0; k < 4; k++) cues.push([BEATS.sectors[0] + BEAT * k, 'tick', 0.9]);
  for (let k = 0; k < 3; k++) cues.push([BEATS.points[0] + BEAT * 2 * k, 'text', 1]);
  // The three tagline words land on beats 2, 3 and 4 of the title (Scenes.tsx Title).
  for (let k = 0; k < 3; k++) cues.push([BEATS.title[0] + BEAT * (2 + k) - 0.04, 'text', 1]);
  return cues.sort((a, b) => a[0] - b[0]);
}
