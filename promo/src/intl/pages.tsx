import { CSSProperties } from 'react';
import { prog, pulse } from '../anim';

export type Market = 'en' | 'ja';
export const box = (x: number, y: number, w?: number, h?: number): CSSProperties => ({
  position: 'absolute',
  left: x,
  top: y,
  width: w,
  height: h,
  boxSizing: 'border-box',
});
const navy = '#172337',
  slate = '#50617a',
  green = '#147563',
  coral = '#d04c3f';
const middle: CSSProperties = { display: 'flex', alignItems: 'center' };
const center: CSSProperties = { ...middle, justifyContent: 'center' };

// A compact browser crop. The two tabs never move, even on preview.
export function Bar({ ja, second, preview }: { ja: boolean; second: boolean; preview: boolean }) {
  const icons = ja
    ? ['M', '○', 'P', '☷', 'S', '✳', '15', 'A', 'B']
    : ['M', '▣', '✳', 'P', '☷', 'A', '▣', 'S', 'B'];
  const palette = [
    '#c74539',
    '#1869ad',
    '#2d9180',
    '#f07146',
    '#398756',
    '#655bd2',
    '#1869ad',
    '#af6d3f',
    '#706f6c',
  ];
  const active = second ? 6 : 1;
  return (
    <div style={{ ...box(0, 0, 960, 147), background: 'white' }}>
      <div
        style={{
          ...box(0, 0, 960, 78),
          background: ja ? '#dde1e3' : '#d6ddeb',
          display: 'flex',
          alignItems: 'end',
          gap: 4,
          padding: '0 16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', height: 68, gap: 9, marginRight: 12 }}>
          {['#f57e76', '#efb64c', '#52b778'].map((color) => (
            <i key={color} style={{ width: 18, height: 18, background: color, borderRadius: '50%' }} />
          ))}
        </div>
        {icons.map((value, i) => {
          const target = i === (second ? 1 : 6) && preview;
          return (
            <div
              key={i}
              style={{
                ...center,
                width: 86,
                height: 66,
                borderRadius: '17px 17px 0 0',
                background: i === active ? 'white' : target ? '#eaf1ff' : 'transparent',
                boxShadow: target ? 'inset 0 0 0 4px #6284c8' : 'none',
              }}
            >
              <div
                style={{
                  ...center,
                  color: '#fff',
                  fontSize: 21,
                  fontWeight: 700,
                  width: 35,
                  height: 35,
                  borderRadius: 8,
                  background: ja && i === 1 ? green : palette[i],
                }}
              >
                {value}
              </div>
            </div>
          );
        })}
        <span style={{ ...center, width: 47, height: 65, color: slate, fontSize: 35 }}>+</span>
      </div>
      <div
        style={{
          ...box(0, 78, 960, 69),
          ...middle,
          paddingLeft: 28,
          gap: 29,
          fontSize: 32,
          color: slate,
          borderBottom: '2px solid #e9ebf0',
        }}
      >
        <span>←</span>
        <span style={{ opacity: 0.52 }}>→</span>
        <span>↻</span>
        <div
          style={{
            ...middle,
            background: '#f3f5f8',
            width: 650,
            height: 46,
            borderRadius: 30,
            paddingLeft: 23,
            fontSize: 24,
          }}
        >
          {ja
            ? second
              ? 'calendar.example / 2027 / 01 / 15'
              : 'rsvp.example / shinnenkai'
            : 'displays.example / ' + (second ? 'u2722de' : 'u2721de')}
        </div>
        <span style={{ fontSize: 30 }}>⋮</span>
      </div>
    </div>
  );
}

// Original vector product illustration, no store screenshot or manufacturer imagery.
function Display({ pro }: { pro: boolean }) {
  const shades = pro
    ? ['#192b58', '#2277d4', '#6ddbe6', '#d1ffdb']
    : ['#242559', '#6f57c8', '#d994ca', '#ffdcad'];
  return (
    <svg viewBox="0 0 400 312" style={box(54, 205, 376, 294)}>
      <defs>
        <linearGradient id="metal">
          <stop stopColor="#929aa9" />
          <stop offset=".35" stopColor="#f3f6fb" />
          <stop offset="1" stopColor="#a6acb8" />
        </linearGradient>
        <linearGradient id="wall" x1="0" x2="0.9" y2="1">
          <stop stopColor={shades[0]} />
          <stop offset=".48" stopColor={shades[1]} />
          <stop offset="1" stopColor={shades[2]} />
        </linearGradient>
        <linearGradient id="edge" x1="0" x2=".2" y2="1">
          <stop stopColor={shades[3]} />
          <stop offset=".35" stopColor={shades[2]} />
          <stop offset="1" stopColor={shades[1]} />
        </linearGradient>
        <radialGradient id="shadow">
          <stop stopColor="#192b4f" stopOpacity=".31" />
          <stop offset="1" stopColor="#192b4f" stopOpacity="0" />
        </radialGradient>
        <clipPath id="panel">
          <rect x="19" y="13" width="362" height="204" />
        </clipPath>
      </defs>
      <ellipse cx="200" cy="291" rx="188" ry="19" fill="url(#shadow)" />
      <rect x="178" y="207" width="44" height="80" rx="3" fill="url(#metal)" />
      <path d="M134 270h132l23 19v4H111v-4Z" fill="url(#metal)" />
      <path d="M111 289h178v4H111Z" fill="#8d94a0" />
      <rect x="12" y="6" width="376" height="222" rx="8" fill="#202431" stroke="#0d101b" strokeWidth="2" />
      <g clipPath="url(#panel)">
        <rect width="400" height="224" fill="url(#wall)" />
        <path d="M-20 216C82 265 114 19 251 51S326 138 420 43V225H-20Z" fill="url(#edge)" />
        <path d="M0 215C102 274 176 47 268 93S388 164 428 5V231H0Z" fill="url(#wall)" />
        <path d="M10 246C170 260 213 93 312 140Q393 176 436 53V238Z" fill="url(#edge)" />
        <path d="M51 241C167 241 243 185 330 170Q396 162 410 110V238Z" fill="url(#wall)" />
      </g>
      <circle cx="367" cy="222" r="1.5" fill="white" />
    </svg>
  );
}

export const selectFrom = 205,
  selectTo = 226;
export function Specs({ second, f }: { second: boolean; f: number }) {
  const name = second ? 'U2722DE' : 'U2721DE';
  const rows = [
    ['Resolution', '2560 × 1440'],
    ['Refresh rate', '60 Hz'],
    ['USB-C power delivery', second ? '90 W' : '65 W'],
  ];
  return (
    <>
      <div style={{ ...box(0, 147, 960, 363), background: 'linear-gradient(140deg,#f8fafc,#ebeff6)' }} />
      <Display pro={second} />
      <div style={{ ...box(475, 250), fontSize: 32, color: slate, fontWeight: 530 }}>Dell UltraSharp</div>
      <div
        style={{
          ...box(472, 296),
          fontSize: 74,
          fontWeight: 690,
          letterSpacing: -2,
          color: navy,
          lineHeight: '95px',
        }}
      >
        <span
          style={{
            ...box(0, 5),
            height: 86,
            width: prog(f, selectFrom, selectTo) * 100 + '%',
            background: '#a8cdff',
          }}
        />
        <span style={{ position: 'relative' }}>{name}</span>
      </div>
      <div style={{ ...box(475, 410), fontSize: 32, color: slate }}>27″ USB-C monitor</div>
      {rows.map(([label, value], i) => (
        <div
          key={label}
          style={{
            ...box(50, 510 + i * 109, 860, 109),
            ...middle,
            justifyContent: 'space-between',
            color: navy,
            fontSize: 39,
            borderBottom: i !== 2 ? '2px solid #e7eaf0' : undefined,
          }}
        >
          <span style={{ color: i === 2 ? navy : slate, fontWeight: i === 2 ? 590 : 440 }}>{label}</span>
          <span style={{ fontWeight: 650, fontSize: i === 2 ? 54 : 42, fontVariantNumeric: 'tabular-nums' }}>
            {value}
          </span>
        </div>
      ))}
    </>
  );
}

export const markAt = 292;
export function Poll({ f }: { f: number }) {
  const chosen = f >= markAt;
  const entries = [
    ['14', '木'],
    ['15', '金'],
  ];
  return (
    <>
      <div style={{ ...box(58, 198), ...middle, gap: 16, color: green, fontSize: 30, fontWeight: 620 }}>
        <svg
          viewBox="0 0 36 36"
          width={38}
          height={38}
          stroke={green}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        >
          <rect x="3" y="6" width="30" height="27" rx="5" />
          <path d="M10 3v7m16-7v7M3 15h30M12 23l4 4 8-8" />
        </svg>
        日程調整
      </div>
      <div style={{ ...box(54, 257), fontSize: 67, fontWeight: 720, color: navy }}>新年会の出欠</div>
      <div style={{ ...box(58, 375), fontSize: 33, color: slate }}>参加できる日を選んでください。</div>
      {entries.map(([day, dow], i) => (
        <div
          key={day}
          style={{
            ...box(48, 475 + i * 162, 864, 162),
            ...middle,
            borderTop: '2px solid #e4e9ed',
            color: navy,
          }}
        >
          <div style={{ width: 416, paddingLeft: 9, lineHeight: 1.35 }}>
            <div style={{ fontSize: 46, fontWeight: 670 }}>
              1月{day}日（{dow}）
            </div>
            <div style={{ fontSize: 36, color: slate }}>19:00〜</div>
          </div>
          <div style={{ ...middle, gap: 24 }}>
            {['○', '△', '×'].map((sign, j) => {
              const active = i === 0 ? j === 0 : j === 2 && chosen;
              const color = [green, '#aa7225', coral][j];
              return (
                <div
                  key={sign}
                  style={{
                    ...center,
                    width: 128,
                    height: 100,
                    boxSizing: 'border-box',
                    borderRadius: 18,
                    background: active ? color : '#fff',
                    border: '3px solid ' + (active ? color : '#d6dce3'),
                    fontSize: 62,
                    fontWeight: 600,
                    color: active ? 'white' : color,
                    transform:
                      i === 1 && j === 2 ? 'scale(' + (1 - pulse(f, markAt, 2, 5) * 0.08) + ')' : undefined,
                  }}
                >
                  {sign}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}

export function Diary() {
  return (
    <>
      <div style={{ ...box(54, 191), color: slate, fontSize: 31 }}>マイカレンダー　/　2027年1月</div>
      <div style={{ ...box(52, 250), fontSize: 60, fontWeight: 660, color: navy }}>1月15日（金）</div>
      {[18, 19, 20, 21].map((hour, i) => (
        <div
          key={hour}
          style={{
            ...box(54, 349 + 130 * i, 840),
            ...middle,
            gap: 30,
            fontSize: 32,
            color: '#67788d',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {hour}:00
          <i style={{ height: 2, flex: 1, background: '#dfe5ee' }} />
        </div>
      ))}
      <div
        style={{
          ...box(208, 503, 659, 250),
          borderLeft: '12px solid #6551bd',
          borderRadius: 16,
          background: '#ebe7fe',
          color: '#412c8a',
          padding: '36px 42px',
        }}
      >
        <div style={{ fontSize: 38, fontWeight: 560 }}>19:00〜21:00</div>
        <div style={{ fontSize: 59, fontWeight: 670, marginTop: 9 }}>ライブ</div>
        <svg style={box(524, 69, 92, 103)} viewBox="0 0 80 90" fill="#8068dc">
          <path d="M20 63V18L68 6V57h-7V24L27 32V63Z" />
          <ellipse cx={14} cy={65} rx={13} ry={10} transform="rotate(-15 14 65)" />
          <ellipse cx={55} cy={58} rx={13} ry={10} transform="rotate(-15 55 58)" />
        </svg>
      </div>
    </>
  );
}
