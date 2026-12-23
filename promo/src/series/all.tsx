// All five features in one film: a list, the five demos without their sign-offs, the list again.
// The music runs through; its last hit is on the closing sign-off.
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ease, prog} from '../anim';
import {ink} from '../cn/shared';
import type {Copy, Locale} from './copy';
import {COLORS, Scene, episodes, soundsOf, useCopy} from './episodes';
import {Frame, LAYOUT, LayoutContext, Soundtrack, useLayout, type Layout, type Sound} from './stage';

const ORDER = ['history', 'close-right', 'jump', 'send-ai', 'circle'] as const;

/** Frames a demo waits while it slides in, and keeps running after its own last step. */
const SLIDE = 12, WAIT = 8, TAIL = 6;
const OPEN = 56, CLOSE = 84;
let next = OPEN;
const parts = ORDER.map((id) => {
  const e = episodes.find((episode) => episode.id === id)!;
  const from = next;
  next += WAIT + e.brandAt + TAIL;
  return {e, from, to: next};
});
const END = next;
/** Where the last hit of music-long.wav falls. */
const HIT = 1776;
if (END !== HIT) throw new Error(`Sign-off at ${END}, music hit at ${HIT}`);
export const ALL_FRAMES = END + CLOSE;

const rowAt = (i: number) => 6 + i * 5;
const sounds: Sound[] = [
  [0, 'text'], ...ORDER.map((_, i): Sound => [rowAt(i), 'tick', 5]),
  ...parts.flatMap(({e, from}) => [[from, 'swoosh', 4] as Sound, ...soundsOf(e).filter(([at]) => at < e.brandAt).map(([at, file, over]): Sound => [from + WAIT + at, file, over])]),
  [END, 'swoosh', 4],
];

function List({copy, f, closing}: {copy: Copy; f: number; closing: boolean}) {
  const {list} = LAYOUT[useLayout()];
  return <Frame copy={copy} f={closing ? 99 : f} title={copy.all.title} steps={[[0, copy.all.line]]} brandAt={closing ? 0 : Infinity} cover={null}>
    {ORDER.map((id, i) => {
      const shown = closing ? 1 : ease.out(prog(f, rowAt(i), rowAt(i) + 8));
      return <div key={id} style={{position: 'absolute', left: list.left, width: list.width, top: list.top + i * list.step, height: 130, display: 'flex', alignItems: 'center', gap: 28, opacity: shown, transform: `translateY(${(1 - shown) * 18}px)`, color: ink}}>
        <span style={{width: 84, height: 84, flex: 'none', display: 'grid', placeItems: 'center', borderRadius: 22, background: COLORS[i], color: 'white', fontSize: 48, fontWeight: 750}}>{i + 1}</span>
        <div><div style={{fontSize: 62, fontWeight: 700, letterSpacing: -1, lineHeight: 1.2}}>{copy.episodes[id].title}</div>
          <div style={{fontSize: 44, fontWeight: 600, color: '#44504a', lineHeight: 1.25}}>{copy.episodes[id].gesture}</div></div>
      </div>;
    })}
  </Frame>;
}

/** Which of the five is playing. */
const Progress = ({f}: {f: number}) => <div style={{position: 'absolute', ...LAYOUT[useLayout()].progress, display: 'flex', gap: 12}}>
  {parts.map(({from, to}, i) => <div key={i} style={{flex: 1, height: 10, borderRadius: 5, background: '#3c393526', overflow: 'hidden'}}>
    <div style={{width: prog(f, from, to) * 100 + '%', height: '100%', background: ink}}/>
  </div>)}
</div>;

export function AllInOne({layout = 'tall', ...props}: {locale: Locale; cover?: boolean; layout?: Layout}) {
  return <LayoutContext.Provider value={layout}><Whole {...props}/></LayoutContext.Provider>;
}

function Whole({locale, cover = false}: {locale: Locale; cover?: boolean}) {
  const f = useCurrentFrame(), copy = useCopy(locale), {width} = LAYOUT[useLayout()];
  if (cover) return <Scene e={episodes[0]} copy={copy} f={episodes[0].coverAt} title={copy.all.title} cover={copy.all.line}/>;
  const layers = [
    {from: 0, to: OPEN, node: <List copy={copy} f={f} closing={false}/>},
    ...parts.map(({e, from, to}) => ({from, to, node: <Scene e={e} copy={copy} settled f={Math.max(0, f - from - WAIT)} brandAt={Infinity}/>})),
    {from: END, to: Infinity, node: <List copy={copy} f={f} closing/>},
  ];
  const slide = (at: number) => ease.out(prog(f, at, at + SLIDE));
  return <AbsoluteFill>
    {layers.map(({from, to, node}, i) => f >= from && f < to + SLIDE && <AbsoluteFill key={i} style={{transform: `translateX(${Math.round(((from ? 1 - slide(from) : 0) - slide(to)) * width)}px)`}}>{node}</AbsoluteFill>)}
    {f >= OPEN && f < END && <Progress f={f}/>}
    <Soundtrack frames={ALL_FRAMES} from={0} music="music-long" sounds={sounds}/>
  </AbsoluteFill>;
}
