import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import '../../ui/shared/action-mark.css';
import '../../ui/overlay/styles.css';
import './overrides.css';
import { setLocale } from '../../src/i18n.js';
import { Browser } from './Browser';
import { copyFor, FONTS, type Locale } from './copy';
import { B, Caption, End, Keycap, Points, Sectors, Title } from './Scenes';
import { showAt, soundCues, WIN_W, WIN_H } from './show';
import { FPS, MUSIC_IN } from './timeline';
import { LAYOUTS, type Shape } from './layout';

const CUES = soundCues();

/** `stem` renders one layer of the sound alone, for measuring the balance (scripts/levels.sh). */
export function Promo({ locale, stem, shape = 'wide' }: { locale: Locale; stem?: 'music' | 'sfx'; shape?: Shape }) {
  const L = LAYOUTS[shape];
  setLocale(locale, { labelDocument: false });
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const show = showAt(t);
  const copy = copyFor(locale);
  const k = L.base * Math.min(1 + (show.camera.s - 1) * L.zoom, L.maxScale) * show.browser.scale;
  return (
    <AbsoluteFill lang={locale} style={{ ['--font' as string]: FONTS[locale], background: `radial-gradient(ellipse at 50% 40%, #1f2822 0%, ${B.bg} 70%)`, overflow: 'hidden' }}>
      {show.browser.opacity > 0 && (
        <div style={{
          position: 'absolute', left: 0, top: 0, width: WIN_W, height: WIN_H, transformOrigin: '0 0', opacity: show.browser.opacity,
          transform: `translate(${L.stage.x - show.camera.x * k}px, ${L.stage.y - show.camera.y * k}px) scale(${k})`,
          filter: show.browser.dim > 0 ? `blur(${show.browser.dim * 6}px) brightness(${1 - show.browser.dim * 0.65})` : undefined,
        }}>
          <Browser show={show} copy={copy} locale={locale} />
        </div>
      )}
      {/* Keeps the caption legible when the camera pushes the window under it. */}
      {L.captionFade === 'bottom'
        ? <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 260, background: `linear-gradient(to bottom, rgba(20,26,22,0), ${B.bg} 42%)`, opacity: show.browser.opacity }} />
        : <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 640, background: `linear-gradient(to top, rgba(20,26,22,0), ${B.bg} 22%)`, opacity: show.browser.opacity }} />}
      <Title t={t} copy={copy} />
      <Sectors t={t} layout={L} />
      <Points t={t} copy={copy} />
      <End t={t} copy={copy} />
      <Caption show={show} copy={copy} layout={L} />
      <Keycap show={show} copy={copy} layout={L} />
      {stem !== 'sfx' && <Audio src={staticFile('music.wav')} trimBefore={Math.round(MUSIC_IN * FPS)} volume={0.6} />}
      {stem !== 'music' && CUES.map(([at, file, gain], i) => (
        <Sequence key={i} from={Math.round(at * FPS)} layout="none">
          <Audio src={staticFile(`sfx/${file}.wav`)} volume={gain} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
