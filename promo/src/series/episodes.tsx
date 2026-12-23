// The five feature shorts. Tabs are plain numbered pages, so "which tab" can be read at a glance.
import type {ReactNode} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ease, prog, pulse, track} from '../anim';
import {DEAD_ZONE} from '../../../ui/overlay/Wheel';
import {setLocale} from '../../../src/i18n.js';
import {createHistory, findTarget, moveCursor, recordVisit} from '../../../src/history.js';
import {Pointer, blue, ink} from '../cn/shared';
import {COPY, type Copy, type EpisodeId, type Locale} from './copy';
import {BrowserWindow, ConfirmCard, DIAL, Frame, GestureWheel, LIT, LayoutContext, Ring, Soundtrack, Stage, TAB_Y, tabX, type Gesture, type Sound, type Step, type TabView} from './stage';

type Point = [frame: number, x: number, y: number];
interface View {tabs: TabView[]; page: number; select?: number; overlay?: ReactNode; trail?: ReactNode; keycap?: string | null; note?: string | null}
interface Episode {
  /** Frame of the music file to start on, so its last hit can land on the sign-off. */
  musicFrom?: number;
  id: EpisodeId; frames: number; stepAt: number[]; brandAt: number; coverAt: number;
  points: Point[]; clicks: number[]; sounds: Sound[];
  /** Pointer path that is not a keyframe track (the drawn circle). */
  path?: (f: number) => {x: number; y: number} | null;
  view: (f: number, px: number, py: number, copy: Copy) => View;
}

export const COLORS = ['#4a7c73', '#7a64b8', '#e37c4e', '#3f7fb5', '#b8604f', '#5d8a3c', '#a0722b', '#4b5fc4', '#8a4f7d', '#2f8c86'];
const CENTER = {x: 465, y: 990};
const REST = {x: CENTER.x + 12, y: CENTER.y + 8};
const hold = (down: number, up: number): Gesture => ({down, open: down + 14, slide: down + 42, up, ...CENTER});
/** Where the pointer stops for a sector: just under its icon, never on top of it. */
const under = (dx: number, dy: number) => ({x: CENTER.x + dx * 163 + 12, y: CENTER.y + dy * 163 + 42});
const TARGET = {left: {x: CENTER.x - 222, y: CENTER.y + 42}, upLeft: under(-1, -1), up: {x: CENTER.x + 10, y: CENTER.y - 188}, down: {x: CENTER.x + 10, y: CENTER.y + 272}, downLeft: under(-1, 1), downRight: under(1, 1)};
/** Pointer keyframes for one flick. The product opens the wheel on the first small movement; the
 *  pointer then rests, slides to the sector, and stays until after the release. */
const flickPoints = (g: Gesture, to: {x: number; y: number}, stay = 18): Point[] => [
  [g.open - 5, g.x, g.y], [g.open, REST.x, REST.y], [g.slide, REST.x, REST.y], [g.slide + 14, to.x, to.y], [g.up + stay, to.x, to.y],
];
const flickSounds = (g: Gesture): Sound[] => [[g.down, 'key', 6], [g.open, 'pop', 4], [g.slide, 'flick', 3], [g.up, 'click', 7]];

function tabs(count: number, active: number, change: (n: number) => Partial<TabView> = () => ({})): TabView[] {
  return Array.from({length: count}, (_, i) => ({
    key: String(i), color: COLORS[i], slot: i, shown: 1, active: active === i + 1,
    glyph: <text x={21} y={29.5} textAnchor="middle" fontSize={i === 9 ? 21 : 25} fontWeight={750} fill="white">{i + 1}</text>,
    ...change(i + 1),
  }));
}

function Page({n, select = 0, page}: {n: number; select?: number; page: Copy['page']}) {
  const bar = (width: number, top: number) => <div style={{height: 22, width, borderRadius: 11, background: '#dfe2d6', marginTop: top}}/>;
  return <>
    <div style={{fontSize: 34, fontWeight: 600, color: COLORS[n - 1], letterSpacing: 3}}>{page.tab(n)}</div>
    <div style={{fontSize: 66, fontWeight: 750, margin: '4px 0 26px', letterSpacing: -1}}>{page.name(n)}</div>
    <div style={{fontSize: 38, fontWeight: 550, lineHeight: '64px'}}>
      {page.text.map((line, i) => <div key={line}>
        <span style={{background: `linear-gradient(#99c6ff,#99c6ff) 0 50%/${prog(select * 3, i, i + 1) * 100}% 52px no-repeat`, padding: '6px 0'}}>{line}</span>
      </div>)}
    </div>
    {bar(700, 40)}{bar(620, 26)}{bar(660, 26)}
  </>;
}

const HOLD = 'Option / Alt';
const held = (f: number, g: Gesture) => f >= g.down && f < g.up ? HOLD : null;

// 1 · Close tabs to the right
const g1 = hold(52, 162);
const CONFIRM = 224;
const closeRight: Episode = {
  id: 'close-right', frames: 326, brandAt: 264, coverAt: 148,
  stepAt: [0, 44, g1.slide - 2, g1.up, CONFIRM + 8],
  points: [[0, 560, 1100], [44, CENTER.x, CENTER.y], ...flickPoints(g1, TARGET.downLeft), [CONFIRM - 18, 688, 1144], [CONFIRM + 14, 688, 1144], [264, 720, 1230]],
  clicks: [CONFIRM], sounds: [...flickSounds(g1), [CONFIRM + 4, 'swoosh', 4]],
  view: (f, px, py, copy) => ({
    tabs: tabs(10, 3, (n) => n > 3 ? {shown: 1 - ease.in(prog(f, CONFIRM + 4 + (10 - n) * 1.5, CONFIRM + 9 + (10 - n) * 1.5))} : {glow: pulse(f, CONFIRM + 18, 5, 12)}),
    page: 3, keycap: held(f, g1),
    overlay: <><GestureWheel f={f} g={g1} px={px} py={py} selectFirst={copy.selectFirst} rightCount={7}/><ConfirmCard f={f} from={g1.up} to={CONFIRM + 4} x={CENTER.x} y={CENTER.y} count={7}/></>,
  }),
};

// 2 · Jump several tabs
const g2 = hold(52, 290);
const ROLL = 158;
const SCROLLS = [170, 190, 210, 230];
const jump: Episode = {
  id: 'jump', frames: 366, brandAt: 306, coverAt: 270,
  stepAt: [0, 44, g2.slide - 2, ROLL, 244],
  points: [[0, 560, 1100], [44, CENTER.x, CENTER.y], ...flickPoints(g2, TARGET.left), [330, 330, 1080]],
  clicks: [], sounds: [...flickSounds(g2), ...SCROLLS.map((at): Sound => [at, 'tick', 7])],
  view: (f, px, py, copy) => {
    const scrolled = SCROLLS.filter((at) => f >= at).length;
    const target = 8 - 1 - scrolled, selecting = f >= g2.slide + LIT && f < g2.up;
    const roll = Math.max(0, ...SCROLLS.map((at) => f >= at ? 1 - prog(f, at, at + 10) : 0));
    return {
      tabs: tabs(10, f >= g2.up ? 3 : 8, (n) => ({preview: selecting && n === target, glow: f >= g2.up && n === 3 ? pulse(f, g2.up, 5, 12) : 0})),
      page: f >= g2.up ? 3 : 8, keycap: held(f, g2) && (f >= ROLL ? HOLD + '  +  ' + copy.scroll : HOLD),
      overlay: <>
        <GestureWheel f={f} g={g2} px={px} py={py} selectFirst={copy.selectFirst} offset={scrolled ? -1 - scrolled : null} scrollCue/>
        {f >= ROLL && f < g2.up && <svg width={64} height={96} viewBox="0 0 64 96" style={{position: 'absolute', left: px + 46, top: py + 34}}>
          <rect x={5} y={5} width={54} height={86} rx={27} fill="#fffdf4" stroke={ink} strokeWidth={6}/>
          <rect x={27} y={20 + (1 - roll) * 8} width={10} height={24} rx={5} fill={blue}/>
        </svg>}
      </>,
    };
  },
};

// 3 · Send the selection to AI. The chat page itself is never drawn (docs/store-assets/README.md).
const g3 = hold(80, 190);
const send: Episode = {
  id: 'send-ai', frames: 334, brandAt: 272, coverAt: 176,
  stepAt: [0, 72, g3.slide - 2, g3.up, 252],
  points: [[0, 300, 1130], [12, 104, 906], [14, 104, 906], [28, 440, 906], [36, 440, 970], [48, 374, 1034], [54, 374, 1034], [74, CENTER.x, CENTER.y], ...flickPoints(g3, TARGET.upLeft), [234, 420, 1130]],
  clicks: [14], sounds: [...flickSounds(g3), [204, 'ding', 5]],
  view: (f, px, py, copy) => ({
    tabs: [...tabs(6, 4), {key: 'ai', color: ink, slot: 6, shown: track(f, [[200, 0], [207, 1, ease.outOver]]), glow: pulse(f, 208, 5, 12),
      glyph: <text x={21} y={28} textAnchor="middle" fontSize={19} fontWeight={750} fill="white">CG</text>}],
    page: 4, select: prog(f, 14, 48), keycap: held(f, g3), note: f >= g3.up ? copy.returns : null,
    overlay: <GestureWheel f={f} g={g3} px={px} py={py} selectFirst={copy.selectFirst} selected/>,
  }),
};

// 4 · Draw a circle to summon the wheel; it stays open and a click runs the action.
const DRAW = [48, 70] as const, RADIUS = 80, LAPS = 1.62;
const RUN = 176;
const g4: Gesture = {down: DRAW[1], open: DRAW[1], slide: DRAW[1] + 30, up: RUN, ...CENTER};
const onCircle = (k: number) => {
  // Ends at the wheel's centre. A touch over a lap and a half: exactly 1.5 falls just short of the
  // product's own detector (src/circle.js), which counts from the second sample.
  const a = (k - 1) * LAPS * 2 * Math.PI;
  return {x: CENTER.x - RADIUS + RADIUS * Math.cos(a), y: CENTER.y + RADIUS * Math.sin(a)};
};
const circle: Episode = {
  id: 'circle', frames: 306, brandAt: 246, coverAt: 156,
  stepAt: [0, 40, g4.slide - 2, 194],
  points: [[0, 560, 1130], [38, onCircle(0).x, onCircle(0).y], [DRAW[0], onCircle(0).x, onCircle(0).y], [DRAW[0] + 0.01, CENTER.x, CENTER.y], [g4.slide, CENTER.x, CENTER.y], [g4.slide + 14, TARGET.downRight.x, TARGET.downRight.y], [RUN + 14, TARGET.downRight.x, TARGET.downRight.y], [226, 690, 1240]],
  path: (f) => f >= DRAW[0] && f < DRAW[1] ? onCircle(prog(f, ...DRAW)) : null,
  clicks: [RUN], sounds: [[DRAW[0], 'flick', 2], [DRAW[1], 'pop', 4], [g4.slide, 'flick', 1]],
  view: (f, px, py, copy) => {
    const end = prog(f, ...DRAW), fade = 1 - prog(f, DRAW[1], DRAW[1] + 10);
    const trail = Array.from({length: 61}, (_, i) => onCircle(end * i / 60)).map((p) => `${p.x},${p.y}`).join(' ');
    return {
      tabs: tabs(10, f >= RUN ? 2 : 7, (n) => ({preview: n === 2 && f >= g4.slide + LIT && f < RUN, glow: n === 2 ? pulse(f, RUN, 5, 12) : 0})),
      page: f >= RUN ? 2 : 7,
      overlay: <>
        <GestureWheel f={f} g={g4} px={px} py={py} selectFirst={copy.selectFirst} hint="click"/>
        {f >= DRAW[0] && fade > 0 && <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, opacity: fade}}>
          <polyline points={trail} fill="none" stroke={blue} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round"/>
        </svg>}
      </>,
    };
  },
};

// 5 · Visit history (back / forward) and the last two tabs. Every landing is worked out by the
// product's own history code, starting from three ordinary clicks.
const quick = (down: number): Gesture => ({down, open: down + 10, slide: down + 30, up: down + 64, ...CENTER});
const [back, again, ahead, toggle, toggleBack] = [hold(92, 194), quick(216), quick(302), quick(390), quick(478)];
const MOVES = [
  {g: back, action: -1, to: TARGET.up}, {g: again, action: -1, to: TARGET.up}, {g: ahead, action: 1, to: TARGET.down},
  {g: toggle, action: 'previous', to: TARGET.downRight}, {g: toggleBack, action: 'previous', to: TARGET.downRight},
] as const;
const VISITS = [[0, 2], [34, 7], [62, 4]] as const;
interface Stop {at: number; tab: number; before: number; entries: number[]; cursor: number}
const stops: Stop[] = [];
for (const [at, tab] of VISITS) stops.push({at, tab, before: stops.at(-1)?.tab ?? 0, ...recordVisit(stops.at(-1) ?? createHistory(), tab)});
for (const {g, action} of MOVES) {
  const last = stops.at(-1)!;
  if (action === 'previous') stops.push({at: g.up, tab: last.before, before: last.tab, ...recordVisit(last, last.before)});
  else {
    const target = findTarget(last, action, last.tab)!;
    stops.push({at: g.up, tab: target.tabId, before: last.tab, ...moveCursor(last, target.cursor)});
  }
}
const history: Episode = {
  id: 'history', frames: 626, brandAt: 562, coverAt: 184, musicFrom: 379,
  stepAt: [0, 84, back.slide - 2, again.down - 4, ahead.down - 4, toggle.down - 4, toggleBack.down - 4],
  points: [[0, 560, 960], [VISITS[1][0] - 4, tabX(6), TAB_Y + 8], [VISITS[1][0] + 8, tabX(6), TAB_Y + 8], [VISITS[2][0] - 4, tabX(3), TAB_Y + 8], [VISITS[2][0] + 8, tabX(3), TAB_Y + 8], [88, CENTER.x, CENTER.y],
    ...MOVES.flatMap(({g, to}) => flickPoints(g, to, 6)), [590, 690, 1240]],
  clicks: [VISITS[1][0], VISITS[2][0]], sounds: MOVES.flatMap(({g}) => flickSounds(g)),
  view: (f, px, py, copy) => {
    const now = stops.filter(({at}) => f >= at).length - 1, stop = stops[now];
    const move = MOVES.find(({g}) => f >= g.open && f < g.up);
    const lit = move && Math.hypot(px - CENTER.x, py - CENTER.y) >= DEAD_ZONE * DIAL;
    const trail = 1 - prog(f, toggle.down - 12, toggle.down - 5);
    return {
      tabs: tabs(10, stop.tab, (n) => ({preview: Boolean(lit) && n === stops[now + 1].tab, glow: n === stop.tab && now > 2 ? pulse(f, stop.at, 5, 12) : 0})),
      page: stop.tab, keycap: MOVES.some(({g}) => held(f, g)) ? HOLD : null,
      trail: trail > 0 && <div style={{display: 'flex', alignItems: 'center', gap: 16, opacity: trail, fontSize: 34, fontWeight: 600, color: '#44504a'}}>
        {copy.seen}
        {stop.entries.map((n, i) => {
          const here = i === stop.cursor;
          return <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16}}>
            {i > 0 && <span style={{fontSize: 38}}>→</span>}
            <span style={{width: 76, height: 76, boxSizing: 'border-box', display: 'grid', placeItems: 'center', borderRadius: 20, fontSize: 42, fontWeight: 750, color: 'white', background: COLORS[n - 1],
              border: here ? '6px solid ' + ink : '6px solid transparent', backgroundClip: 'padding-box', opacity: here ? 1 : 0.5, transform: `scale(${here ? 1 + 0.18 * pulse(f, stop.at, 4, 8) : 0.86})`}}>{n}</span>
          </div>;
        })}
      </div>,
      overlay: <>
        {MOVES.map(({g, action}) => <GestureWheel key={g.down} f={f} g={g} px={px} py={py} selectFirst={copy.selectFirst} scrollCue={action !== 'previous'}/>)}
      </>,
    };
  },
};

export const episodes = [closeRight, jump, send, circle, history];

export const soundsOf = (e: Episode): Sound[] => [...e.stepAt.map((at): Sound => [at, 'text']), ...e.clicks.map((at): Sound => [at, 'click']), ...e.sounds];

/** The words for a locale; also points the product's own dictionaries at it. */
export const useCopy = (locale: Locale) => {
  setLocale(locale, {labelDocument: false});
  return COPY[locale];
};
const stepsOf = (e: Episode, copy: Copy): Step[] => e.stepAt.map((at, i) => [at, copy.episodes[e.id].steps[i]]);

/** One frame of an episode. `cover` shows its key frame under that text; `title` overrides the name;
 *  `settled` has the first line already there instead of fading up. */
export function Scene({e, copy, f, brandAt = e.brandAt, title = copy.episodes[e.id].title, cover = null, settled = false}: {
  e: Episode; copy: Copy; f: number; brandAt?: number; title?: string; cover?: string | null; settled?: boolean;
}) {
  const {x, y} = e.path?.(f) ?? {x: track(f, e.points.map(([at, px]) => [at, px])), y: track(f, e.points.map(([at, , py]) => [at, py]))};
  const click = Math.max(0, ...e.clicks.map((at) => pulse(f, at, 2, 5)));
  const view = e.view(f, x, y, copy);
  const steps = stepsOf(e, copy).map(([at, text], i): Step => [settled && !i ? -99 : at, text]);
  return <Frame copy={copy} f={f} title={title} steps={steps} keycap={view.keycap} note={view.note} trail={view.trail} brandAt={brandAt} cover={cover}>
    <Stage>
      <BrowserWindow tabs={view.tabs} path={copy.page.path(view.page)} sample={copy.page.sample}><Page n={view.page} select={view.select} page={copy.page}/></BrowserWindow>
      {view.overlay}
      <Ring x={x} y={y} power={click}/>
      <Pointer x={x} y={y} press={click}/>
    </Stage>
  </Frame>;
}

/** A silent loop for the web page: no sign-off, and the end melts back into the first frame. */
const REST_FRAMES = 30, MELT = 10;
export const loopFrames = (e: Episode) => e.brandAt + REST_FRAMES + MELT;
export function Loop({id, locale}: {id: EpisodeId; locale: Locale}) {
  const f = useCurrentFrame(), copy = useCopy(locale);
  const e = episodes.find((episode) => episode.id === id)!;
  const melt = prog(f, loopFrames(e) - MELT, loopFrames(e));
  const scene = (at: number) => <Scene e={e} copy={copy} f={at} settled brandAt={Infinity}/>;
  return <LayoutContext.Provider value="wide">
    {scene(f)}
    {melt > 0 && <AbsoluteFill style={{opacity: melt}}>{scene(0)}</AbsoluteFill>}
  </LayoutContext.Provider>;
}

export function Film({id, cover = false}: {id: EpisodeId; cover?: boolean}) {
  const now = useCurrentFrame(), copy = useCopy('zh');
  const e = episodes.find((episode) => episode.id === id)!;
  if (cover) return <Scene e={e} copy={copy} f={e.coverAt} cover={copy.episodes[id].cover ?? copy.episodes[id].steps[0]}/>;
  return <>
    <Scene e={e} copy={copy} f={now}/>
    <Soundtrack frames={e.frames} from={e.musicFrom} sounds={soundsOf(e)}/>
  </>;
}
