import { Composition } from 'remotion';
import { Promo } from './Promo';
import { DURATION, FPS } from './timeline';
import type { Locale } from './copy';

const LOCALES: Locale[] = ['en', 'zh', 'ja'];

export function Root() {
  return (
    <>
      {LOCALES.map((locale) => (
        <Composition key={locale} id={`Promo-${locale}`} component={Promo} durationInFrames={DURATION * FPS} fps={FPS}
          width={1920} height={1080} defaultProps={{ locale }} />
      ))}
    </>
  );
}
