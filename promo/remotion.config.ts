import path from 'node:path';
import {Config} from '@remotion/cli/config';

// The wheel is imported from ../ui, whose own `react` import would otherwise resolve to the
// extension's node_modules: two Reacts on one page break rendering. Pin every React import here.
const here = (p: string) => path.resolve(process.cwd(), 'node_modules', p);

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.overrideWebpackConfig((config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    alias: {
      ...(config.resolve?.alias ?? {}),
      react: here('react'),
      'react-dom': here('react-dom'),
    },
  },
}));
