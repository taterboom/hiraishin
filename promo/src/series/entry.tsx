import {Composition, Still, registerRoot} from 'remotion';
import {ALL_FRAMES, AllInOne} from './all';
import type {Locale} from './copy';
import {Film, Loop, episodes, loopFrames} from './episodes';
import {LAYOUT} from './stage';

const {tall, wide} = LAYOUT;
const locales: Locale[] = ['zh', 'en', 'ja'];
const suffix = (locale: Locale) => locale === 'zh' ? '' : '-' + locale;

// Ids are also the output file names (render.sh, loops.sh).
registerRoot(() => <>
  {episodes.map((e) => <div key={e.id}>
    <Composition id={e.id} component={Film} durationInFrames={e.frames} width={tall.width} height={tall.height} fps={30} defaultProps={{id: e.id}}/>
    <Still id={'cover-' + e.id} component={Film} width={tall.width} height={tall.height} defaultProps={{id: e.id, cover: true}}/>
    {locales.map((locale) => <Composition key={locale} id={`loop-${e.id}-${locale}`} component={Loop} durationInFrames={loopFrames(e)} width={wide.width} height={wide.height} fps={30} defaultProps={{id: e.id, locale}}/>)}
  </div>)}
  {(['tall', 'wide'] as const).flatMap((layout) => locales.map((locale) => {
    const id = (layout === 'wide' ? 'all-wide' : 'all') + suffix(locale), {width, height} = LAYOUT[layout];
    return <div key={id}>
      <Composition id={id} component={AllInOne} durationInFrames={ALL_FRAMES} width={width} height={height} fps={30} defaultProps={{locale, layout}}/>
      <Still id={'cover-' + id} component={AllInOne} width={width} height={height} defaultProps={{locale, layout, cover: true}}/>
    </div>;
  }))}
</>);
