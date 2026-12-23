import { registerRoot, Composition, Still } from 'remotion';
import { Film, frames } from './film';

function Root() {
  return (
    <>
      {(['en', 'ja'] as const).map((locale) =>
        (
          [
            ['Feed', 1350],
            ['Short', 1920],
          ] as const
        ).map(([format, height]) => {
          const id = format + '-' + locale;
          return (
            <div key={id}>
              <Composition
                id={id}
                component={Film}
                fps={30}
                durationInFrames={frames[locale]}
                width={1080}
                height={height}
                defaultProps={{ locale }}
              />
              <Still
                id={'Cover-' + id}
                component={Film}
                width={1080}
                height={height}
                defaultProps={{ locale, cover: true }}
              />
            </div>
          );
        }),
      )}
    </>
  );
}
registerRoot(Root);
