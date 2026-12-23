// Shared stage for the feature shorts, 9:16 and 16:9. Each one introduces a single feature: its name stays on
// screen, the line below it says what to do, the window shows it happening. No story. Everything is a pure function of the frame number.
import {createContext, useContext, type ReactNode} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Wheel, HINT_DELAY, sectorAt} from '../../../ui/overlay/Wheel';
import {Confirmation} from '../../../ui/overlay/Confirmation';
import {t} from '../../../src/i18n.js';
import {ease, prog, track} from '../anim';
import {COMPASS, actionInfo} from '../actions';
import {Mark, blue, ink, lemon, paper} from '../cn/shared';
import type {Copy} from './copy';
import levels from './levels.json';

export const FPS = 30;
export const WIN = {left: 48, top: 553, width: 874, height: 792};
export const STRIP = {height: 88, pad: 12, tab: 77};
export const DIAL = 1.74;

/** The window and everything that happens in it keep one coordinate system, the 9:16 frame. The wide
 *  layout moves and scales that whole group to the right and sets the words in a column on the left. */
export type Layout = 'tall' | 'wide';
export const LayoutContext = createContext<Layout>('tall');
export const useLayout = () => useContext(LayoutContext);
const under = {position: 'absolute', top: 1400, left: 48, width: 874, textAlign: 'center'} as const;
const side = {position: 'absolute', top: 742, left: 84, width: 740} as const;
export const LAYOUT = {
  tall: {width: 1080, height: 1920, stage: undefined, text: {top: 178, left: 70}, type: 1, under, trail: {top: 412, left: 74}, brand: {top: 1392, left: 82},
    progress: {top: 140, left: 74, width: 760}, list: {top: 484, left: 70, width: 852, step: 162}},
  wide: {width: 1920, height: 1080, stage: 'translate(818px,-518px) scale(1.1)', text: {top: 206, left: 80}, type: 0.84, under: side, trail: {top: 566, left: 84}, brand: {top: 742, left: 84},
    progress: {top: 150, left: 84, width: 640}, list: {top: 143, left: 930, width: 900, step: 166}},
} as const;

/** Centre of tab `slot` in the strip, in frame pixels: where the pointer has to go. */
export const tabX = (slot: number) => WIN.left + 5 + STRIP.pad + STRIP.tab * (slot + 0.5);
export const TAB_Y = WIN.top + 54;

/** What to do from this frame on; `\n` breaks the line. */
export type Step = [frame: number, text: string];
/** `over` is how many dB the cue sits above the music under it. */
export type Sound = [frame: number, file: keyof typeof levels.sfx, over?: number];
export interface TabView {
  key: string; color: string; glyph: ReactNode;
  /** Position in tab widths; fractional while the strip closes up. */
  slot: number;
  /** 0 gone, 1 there. */
  shown: number;
  active?: boolean; preview?: boolean; glow?: number;
}

export function BrowserWindow({tabs, path, sample, children}: {tabs: TabView[]; path: string; sample: string; children: ReactNode}) {
  return <div style={{position: 'absolute', ...WIN, borderRadius: 34, border: '5px solid ' + ink, background: paper, overflow: 'hidden', boxShadow: '12px 16px 0 ' + ink, boxSizing: 'content-box'}}>
    <div style={{position: 'relative', overflow: 'hidden', height: STRIP.height, background: '#c5ccc8', borderBottom: '3px solid ' + ink}}>
      {tabs.map((tab) => tab.shown > 0 && <div key={tab.key} style={{
        position: 'absolute', bottom: 0, left: STRIP.pad + tab.slot * STRIP.tab, width: STRIP.tab, height: 73, display: 'grid', placeItems: 'center',
        borderRadius: '15px 15px 0 0', background: tab.active ? paper : tab.preview ? '#e4efef' : 'transparent',
        transformOrigin: 'bottom', transform: `translateY(${(1 - tab.shown) * 60}px) scale(${0.6 + 0.4 * tab.shown})`, opacity: Math.min(1, tab.shown * 1.5),
      }}>
        {(tab.active || tab.preview) && <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 8, background: tab.active ? blue : '#7588b1'}}/>}
        <svg width={41} height={41} viewBox="0 0 42 42" style={{transform: `scale(${1 + (tab.glow ?? 0) * 0.32})`}}>
          <rect x={1} y={1} width={40} height={40} rx={12} fill={tab.color}/>{tab.glyph}
        </svg>
      </div>)}
    </div>
    <div style={{display: 'flex', alignItems: 'center', height: 76, fontSize: 30, padding: '0 36px', color: '#52615d', gap: 32, background: '#eef1ed', letterSpacing: 1}}>
      <span style={{fontSize: 38}}>←　→</span><span style={{flex: 1}}>{path}</span><span style={{fontSize: 26}}>{sample}</span>
    </div>
    <div style={{position: 'relative', padding: '40px 52px 0', color: ink}}>{children}</div>
  </div>;
}

/** Key down, wheel open, pointer leaves the centre, release. The wheel is on screen by itself between
 *  `open` and `slide`, so the buttons can be read before anything moves. */
export interface Gesture {down: number; open: number; slide: number; up: number; x: number; y: number}
/** Frames after `slide` until the pointer has left the dead zone and a sector is lit. */
export const LIT = 6;

/** The product's wheel. Which sector lights up comes from the pointer, through the product's own
 *  hit test, so a badly placed keyframe shows up as the wrong sector instead of being papered over. */
export function GestureWheel({f, g, px, py, hint = 'release', selected = false, rightCount, offset = null, scrollCue = false, selectFirst = ''}: {
  hint?: 'release' | 'click'; selected?: boolean;
  f: number; g: Gesture; px: number; py: number; rightCount?: number; offset?: number | null; scrollCue?: boolean; selectFirst?: string;
}) {
  if (f < g.open || f >= g.up) return null;
  const hintAt = g.slide + LIT + (HINT_DELAY / 1000) * FPS;
  return <div style={{position: 'absolute', width: 400, height: 400, left: g.x - 200, top: g.y - 200,
    ['--cue-delay' as string]: `${-Math.max(0, f - hintAt) / FPS}s`,
    transform: `scale(${DIAL * track(f, [[g.open, 0.66], [g.open + 6, 1, ease.outOver]])})`}}>
    <Wheel position={{left: 200, top: 200}} slots={COMPASS.map(actionInfo)}
      activeIndex={sectorAt((px - g.x) / DIAL, (py - g.y) / DIAL, 8)} hint={t('overlay.hint.' + hint)} rightCount={rightCount}
      offset={offset} showHint={f >= hintAt} scrollCue={scrollCue && f >= hintAt}
      unavailable={(a) => a.requiresSelection && !selected ? selectFirst : ''}/>
  </div>;
}

/** The product's confirmation card. It normally places itself from getBoundingClientRect, which
 *  includes the film's scale, so its place is pinned here (304 px wide). */
export function ConfirmCard({f, from, to, x, y, count}: {f: number; from: number; to: number; x: number; y: number; count: number}) {
  if (f < from || f >= to) return null;
  return <div style={{position: 'absolute', width: 400, height: 260, left: x - 200, top: y - 130, transform: `scale(${2.05 * track(f, [[from, 0.88], [from + 6, 1, ease.outOver]])})`}}>
    <style>{'.confirmation-card{left:48px!important;top:20px!important}'}</style>
    <Confirmation state={{count, token: 'film', busy: false, error: '', center: {x: 200, y: 130}}} onCancel={() => {}} onConfirm={() => {}}/>
  </div>;
}

export function Ring({x, y, power}: {x: number; y: number; power: number}) {
  return power > 0 ? <div style={{position: 'absolute', left: x - 52, top: y - 52, width: 104, height: 104, boxSizing: 'border-box', border: '6px solid ' + blue, borderRadius: '50%', opacity: power, transform: `scale(${1.45 - power * 0.5})`}}/> : null;
}

/** Holds the window and what happens in it, where this layout wants it. */
export function Stage({children}: {children: ReactNode}) {
  const {stage} = LAYOUT[useLayout()];
  return stage ? <div style={{position: 'absolute', inset: 0, transformOrigin: '0 0', transform: stage}}>{children}</div> : children;
}

/** Feature name, current step, key cap or note, and the sign-off around the window. */
export function Frame({copy, f, title, steps, keycap, note, trail, brandAt, cover, children}: {
  trail?: ReactNode; copy: Copy; f: number; title: string; steps: Step[]; keycap?: string | null; note?: string | null; brandAt: number; cover: string | null; children: ReactNode;
}) {
  const [start, text] = cover ? [0, cover] : steps.filter(([at]) => at <= f).at(-1)!;
  const brand = cover !== null || f >= brandAt;
  const at = LAYOUT[useLayout()], [titleSize, stepSize] = copy.size.map((size) => Math.round(size * at.type));
  return <AbsoluteFill lang={copy.lang} style={{fontFamily: copy.font, background: '#f6f1df', color: ink, overflow: 'hidden'}}>
    <AbsoluteFill style={{background: 'radial-gradient(#3c393523 1.8px, transparent 2px)', backgroundSize: '26px 26px'}}/>
    {children}
    {trail && <div style={{position: 'absolute', ...at.trail}}>{trail}</div>}
    <div style={{position: 'absolute', ...at.text, fontWeight: copy.bold[0], whiteSpace: 'pre', letterSpacing: -2, WebkitTextStroke: copy.bold[1] + 'px'}}>
      <div style={{fontSize: titleSize, lineHeight: 110 / copy.size[0]}}>{title}</div>
      <div style={{fontSize: stepSize, lineHeight: 1.22, color: blue, marginTop: 10, transformOrigin: 'left top', opacity: cover ? 1 : prog(f, start - 1, start + 3), transform: `translateY(${cover ? 0 : (1 - ease.out(prog(f, start, start + 7))) * 14}px)`}}>{text}</div>
    </div>
    {!brand && keycap && <div style={{...at.under, fontSize: 53 * at.type, whiteSpace: 'nowrap'}}>
      <span style={{display: 'inline-block', fontWeight: 700, border: '4px solid ' + ink, padding: '9px 32px', borderRadius: 18, background: lemon, boxShadow: '0 8px 0 ' + ink}}>{keycap}</span>
    </div>}
    {!brand && !keycap && note && <div style={{...at.under, fontSize: 36 * at.type, fontWeight: 550, color: '#44504a', paddingTop: 16}}>{note}</div>}
    {brand && <div style={{position: 'absolute', ...at.brand, display: 'flex', alignItems: 'center', gap: 23, opacity: cover ? 1 : prog(f, brandAt, brandAt + 5)}}>
      <Mark size={102}/><div style={{fontSize: 46, fontWeight: 670}}>{copy.brand[0]}<div style={{fontSize: 32, fontWeight: 500}}>{copy.brand[1]}</div></div>
    </div>}
  </AbsoluteFill>;
}

const MUSIC = 0.28;
/** Gains come from measured loudness (levels.mjs), so every cue is audible over its own bar of music. */
type Music = 'music' | 'music-long';
const gain = ([at, file, over = 7]: Sound, from: number, music: Music) => Math.min(2.2, MUSIC * 10 ** ((over + Math.max(-36, levels[music][from + at] ?? -36) - levels.sfx[file]) / 20));

/** `from` is the frame of the music file the episode starts on. */
export function Soundtrack({frames, sounds, from = 471, music = 'music'}: {frames: number; sounds: Sound[]; from?: number; music?: Music}) {
  return <>
    <Audio src={staticFile(music + '.wav')} trimBefore={from} volume={(at) => MUSIC * (1 - prog(at, frames - 29, frames))}/>
    {sounds.map((sound, i) => <Sequence key={i} from={sound[0]}><Audio src={staticFile('sfx/' + sound[1] + '.wav')} volume={gain(sound, from, music)}/></Sequence>)}
  </>;
}
