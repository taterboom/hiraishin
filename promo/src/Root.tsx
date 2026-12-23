import { Composition } from 'remotion';
import { Promo } from './Promo';
import { DURATION, FPS } from './timeline';
import type { Locale } from './copy';
import { LAYOUTS } from './layout';

const LOCALES: Locale[] = ['en', 'zh', 'ja'];

export function Root() {
  return (
    <>
      {LOCALES.map((locale) => (
        <Composition key={locale} id={`Promo-${locale}`} component={Promo} durationInFrames={DURATION * FPS} fps={FPS}
          width={LAYOUTS.wide.w} height={LAYOUTS.wide.h} defaultProps={{ locale }} />
      ))}
      {/* 9:16 for phone feeds (Xiaohongshu, Reels, Shorts): same film, caption above the window. */}
      {LOCALES.map((locale) => (
        <Composition key={`tall-${locale}`} id={`PromoTall-${locale}`} component={Promo} durationInFrames={DURATION * FPS} fps={FPS}
          width={LAYOUTS.tall.w} height={LAYOUTS.tall.h} defaultProps={{ locale, shape: 'tall' as const }} />
      ))}
    </>
  );
}
