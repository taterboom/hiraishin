import {Composition, Still, registerRoot} from 'remotion';
import {ALL_FRAMES, AllInOne} from './all';
import {Film, episodes} from './episodes';

// The episode id is also the output file name (render.sh).
registerRoot(() => <>
  {episodes.map(({id, frames}) => <div key={id}>
    <Composition id={id} component={Film} durationInFrames={frames} width={1080} height={1920} fps={30} defaultProps={{id}}/>
    <Still id={'cover-' + id} component={Film} width={1080} height={1920} defaultProps={{id, cover: true}}/>
  </div>)}
  <Composition id="all" component={AllInOne} durationInFrames={ALL_FRAMES} width={1080} height={1920} fps={30} defaultProps={{}}/>
  <Still id="cover-all" component={AllInOne} width={1080} height={1920} defaultProps={{cover: true}}/>
</>);
