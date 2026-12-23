import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Wheel, sectorAt } from '../../../ui/overlay/Wheel';
import { DEFAULT_SLOTS } from '../../../src/settings.js';
import { setLocale, t } from '../../../src/i18n.js';
import '../../../ui/shared/action-mark.css';
import '../../../ui/overlay/styles.css';
import '../overrides.css';
import { actionInfo } from '../actions';
import { ease, prog, pulse, track } from '../anim';
import { FONTS } from '../copy';
import { Bar, Diary, Market, Poll, Specs, box, markAt, selectFrom, selectTo } from './pages';

export const frames = { en: 313, ja: 365 };
type Props = { locale: Market; cover?: boolean };
type Move = [frame: number, x: number, y: number];
type Stroke = { down: number; move: number; up: number; x: number; y: number };
const first: Stroke = { down: 69, move: 79, up: 134, x: 458, y: 514 };
const again: Stroke = { down: 210, move: 218, up: 252, x: 445, y: 510 };
const path = (ja: boolean): Move[] => [
  ...((ja
    ? [
        [0, 374, 575],
        [36, 512, 695],
      ]
    : [
        [0, 475, 665],
        [39, 701, 774],
      ]) as Move[]),
  ...[first, ...(ja ? [again] : [])].flatMap(({ down, move, up, x, y }): Move[] => [
    [down - 4, x, y],
    [move, x, y],
    [move + 10, x + 163, y + 163],
    [up + 10, x + 163, y + 163],
  ]),
  ...(ja
    ? ([
        [markAt - 5, 831, 722],
        [markAt + 23, 831, 722],
        [markAt + 44, 889, 787],
      ] as Move[])
    : ([
        [selectFrom - 4, 472, 342],
        [selectFrom, 472, 342],
        [selectTo, 799, 342],
        [244, 799, 342],
        [278, 846, 403],
      ] as Move[])),
];

function Pointer({ x, y, pressed, ibeam }: { x: number; y: number; pressed: number; ibeam: boolean }) {
  const shadow = 'drop-shadow(0 3px 3px #0004)';
  return ibeam ? (
    <svg viewBox="0 0 32 60" style={{ ...box(x - 16, y - 30, 32, 60), filter: shadow }}>
      {[9, 4.5].map((w) => (
        <path
          key={w}
          d="M5 5 Q16 6 16 13 Q16 6 27 5M16 13V47Q16 54 5 55M16 47Q16 54 27 55"
          strokeLinecap="round"
          strokeWidth={w}
          stroke={w > 5 ? 'white' : '#192332'}
          fill="none"
        />
      ))}
    </svg>
  ) : (
    <svg
      viewBox="0 0 56 76"
      style={{
        ...box(x - 4, y - 4, 52, 71),
        transformOrigin: 'top left',
        transform: 'scale(' + (1 - pressed * 0.13) + ')',
        filter: shadow,
      }}
    >
      <path
        d="M4 4L5 61L20 46L31 70L43 64L31 41L51 41Z"
        fill="#18212c"
        stroke="white"
        strokeLinejoin="round"
        strokeWidth="4.5"
      />
    </svg>
  );
}

function Window({ f, ja, cover }: { f: number; ja: boolean; cover: boolean }) {
  const moves = path(ja);
  const pointer = (i: 1 | 2) =>
    track(
      f,
      moves.map((p) => [p[0], p[i]]),
    );
  const x = pointer(1),
    y = pointer(2);
  const second = f >= first.up && (!ja || f < again.up);
  const stroke = [first, ...(ja ? [again] : [])].find((s) => f > s.move && f < s.up);
  const sector = stroke ? sectorAt((x - stroke.x) / 1.6, (y - stroke.y) / 1.6, 8) : null;
  const press = ja ? pulse(f, markAt, 2, 5) : pulse(f, selectFrom, 2, 5);
  return (
    <div
      style={{
        ...box(0, 0, 960, 877),
        overflow: 'hidden',
        borderRadius: 32,
        background: '#fff',
        boxShadow: ja ? '0 25px 66px #743b2426,0 1px 3px #641b0c2a' : '0 32px 94px #0007,0 0 0 2px #ffffff66',
      }}
    >
      <Bar ja={ja} second={second} preview={sector === 3} />
      {ja ? second ? <Diary /> : <Poll f={f} /> : <Specs f={f} second={second} />}
      {stroke && (
        <div
          style={{
            ...box(stroke.x - 200, stroke.y - 200, 400, 400),
            ['--cue-delay' as string]: '-' + Math.max(0, f - stroke.move - 34) / 30 + 's',
            transform: 'scale(' + 1.6 * (0.83 + 0.17 * ease.out(prog(f, stroke.move, stroke.move + 5))) + ')',
          }}
        >
          <Wheel
            position={{ left: 200, top: 200 }}
            slots={DEFAULT_SLOTS.map(actionInfo)}
            activeIndex={sector}
            hint={t('overlay.hint.release')}
            showHint={f >= stroke.move + 34}
            scrollCue={f >= stroke.move + 34}
            unavailable={(a) =>
              a.requiresSelection ? (ja ? 'テキストを選択してください' : 'Select text first') : ''
            }
          />
        </div>
      )}
      {!cover && <Pointer x={x} y={y} pressed={press} ibeam={!ja && f >= selectFrom - 5 && f <= 248} />}
    </div>
  );
}

type Sound = [frame: number, file: string, volume: number];
// Sparse keyboard, release and click cues. No voiceover or canned applause.
const cues = (ja: boolean): Sound[] => [
  [0, 'text', ja ? 0.16 : 0.22],
  [58, 'text', 0.21],
  [69, 'key', ja ? 0.24 : 0.32],
  [80, 'pop', 0.17],
  [82, 'flick', 0.13],
  [113, 'tick', ja ? 0.94 : 0.55],
  [134, 'click', ja ? 0.7 : 0.82],
  ...(ja
    ? ([
        [203, 'text', 0.45],
        [210, 'key', 0.46],
        [219, 'pop', 0.17],
        [221, 'flick', 0.13],
        [252, 'click', 1],
        [markAt, 'click', 1],
        [304, 'text', 0.08],
      ] as Sound[])
    : ([
        [selectFrom, 'click', 1],
        [selectTo, 'tick', 0.28],
        [240, 'key', 0.73],
        [258, 'text', 0.16],
      ] as Sound[])),
];

function Soundtrack({ ja, f }: { ja: boolean; f: number }) {
  const end = ja ? frames.ja : frames.en;
  return (
    <>
      <Audio
        src={staticFile('music.wav')}
        trimBefore={ja ? 625 : 677}
        volume={0.122 * (1 - prog(f, end - 41, end - 2))}
      />
      {cues(ja).map(([at, name, g]) => (
        <Sequence key={at} from={at}>
          <Audio src={staticFile('sfx/' + name + '.wav')} volume={g} />
        </Sequence>
      ))}
    </>
  );
}

function Backdrop({ ja }: { ja: boolean }) {
  return (
    <AbsoluteFill
      style={{
        background: ja
          ? 'linear-gradient(145deg,#fff9ea 20%,#ffd8c3 98%)'
          : 'linear-gradient(143deg,#0d192e 12%,#183352 88%)',
      }}
    >
      <svg viewBox="0 0 1080 1350" preserveAspectRatio="none" width="100%" height="100%">
        <defs>
          <linearGradient id="paperfold" x1="0.25" x2=".7" y1="0" y2="1">
            <stop stopColor={ja ? '#ffb691' : '#00afee'} stopOpacity=".4" />
            <stop offset="1" stopColor={ja ? '#f48b67' : '#4551a1'} stopOpacity=".05" />
          </linearGradient>
        </defs>
        {ja ? (
          <>
            <circle cx="1031" cy="214" r="252" fill="#ffb587" opacity=".54" />
            <path d="M-20 771Q378 932 575 1305L-10 1450Z" fill="url(#paperfold)" />
            <path d="M1080 823Q680 983 372 1390H1080Z" fill="#fff2db" opacity=".66" />
          </>
        ) : (
          <>
            <path d="M0 920C500 555 630 97 1080 78V1350H0Z" fill="url(#paperfold)" />
            <path d="M0 1190C330 890 610 380 1080 290V1350H0Z" fill="url(#paperfold)" opacity=".7" />
            <path d="M0 1350C710 881 635 720 1080 637V1350Z" fill="url(#paperfold)" />
          </>
        )}
      </svg>
    </AbsoluteFill>
  );
}

function Instructions({ ja, f }: { ja: boolean; f: number }) {
  const closed = f >= (ja ? 304 : 258);
  const brand = closed || f < 58;
  const held = f < first.up || (ja && f >= 203 && f < again.up);
  const color = ja ? '#292834' : '#ffffff';
  const key = (
    <b
      style={{
        display: 'inline-block',
        background: ja ? '#262a32' : '#f7fbff',
        color: ja ? '#fff' : '#172338',
        fontSize: 40,
        letterSpacing: -0.6,
        borderRadius: 15,
        padding: '9px 22px 12px',
        boxShadow: ja ? '0 6px #0002' : '0 7px #97aac0',
      }}
    >
      Option / Alt
    </b>
  );
  const font: React.CSSProperties = {
    fontSize: 43,
    letterSpacing: ja ? 0 : -1,
    color,
    fontWeight: 570,
    display: 'flex',
    gap: 16,
    alignItems: 'center',
    justifyContent: 'center',
    whiteSpace: 'nowrap',
    height: 100,
  };
  if (brand)
    return (
      <div style={{ ...font, fontWeight: 650 }}>
        <Img src={staticFile('mark.svg')} width={68} height={68} />
        {ja ? '飛雷神' : 'Hiraishin'}
        <span style={{ fontWeight: 450, fontSize: 34, opacity: 0.9 }}>
          {ja ? 'Chrome 拡張機能' : 'for Chrome'}
        </span>
      </div>
    );
  if (held)
    return <div style={font}>{ja ? <>{key}を押したまま、右下へ ↘</> : <>Hold {key} and flick ↘</>}</div>;
  if (ja)
    return <div style={font}>{f < 203 ? 'キーを離すと、直前のタブへ。' : '同じ操作で、出欠表へ。'}</div>;
  return <div style={font}>{f >= selectTo ? '⌘ / Ctrl + C' : 'Release the key to switch back.'}</div>;
}

export function Film({ locale, cover = false }: Props) {
  setLocale(locale, { labelDocument: false });
  const { height } = useVideoConfig();
  const frame = useCurrentFrame();
  const f = cover ? 0 : frame;
  const ja = locale === 'ja';
  const tall = height > 1400;
  const top = tall ? 390 : 221;
  const zoom = track(f, [
    [0, 1],
    [60, 1.024, ease.soft],
    [105, 1.024],
    [149, 1, ease.soft],
  ]);
  return (
    <AbsoluteFill
      lang={locale}
      style={{
        fontFamily: FONTS[locale],
        overflow: 'hidden',
        background: '#fff',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <Backdrop ja={ja} />
      <div
        style={{
          ...box(0, top - 164, 1080, 122),
          fontSize: ja ? 68 : 84,
          letterSpacing: ja ? -2 : -3.6,
          fontWeight: ja ? 710 : 670,
          whiteSpace: 'nowrap',
          color: ja ? '#2c2731' : '#f7fbff',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {ja ? (
          <>金曜の夜、空いてたっけ？</>
        ) : (
          <>
            Which one had&nbsp;<span style={{ color: '#93e3ff' }}>90W?</span>
          </>
        )}
      </div>
      <div
        style={{
          ...box(tall ? 40 : 60, top, 960, 877),
          transform: 'scale(' + zoom * (tall ? 0.949 : 1) + ')',
        }}
      >
        <Window ja={ja} cover={cover} f={f} />
      </div>
      <div style={{ ...box(0, top + (tall ? 915 : 932), 1080) }}>
        <Instructions ja={ja} f={f} />
      </div>
      {!cover && <Soundtrack ja={ja} f={f} />}
    </AbsoluteFill>
  );
}
