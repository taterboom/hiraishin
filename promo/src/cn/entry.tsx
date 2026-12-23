import {registerRoot, Composition, Still} from 'remotion';
import {JobFilm,JobCover,frames} from './film';
import {Notes} from "./notes";

function Root() {
  return <>
    <Composition id="Job" component={JobFilm} durationInFrames={frames} width={1080} height={1920} fps={30}/>
    <Still id="JobCover" component={JobCover} width={1080} height={1920}/>
    <Composition id="Notes" component={Notes} durationInFrames={5} width={1080} height={1440} fps={1}/>
  </>;
}
registerRoot(Root);
