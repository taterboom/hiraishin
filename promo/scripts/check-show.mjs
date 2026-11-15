// Bundles check-show.ts with the extension's esbuild and runs it.
import { build } from '../../node_modules/esbuild/lib/main.js';
import { pathToFileURL } from 'node:url';
const outfile = new URL('../out/check-show.mjs', import.meta.url).pathname;
await build({ entryPoints: [new URL('./check-show.ts', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error', jsx: 'automatic' });
await import(pathToFileURL(outfile).href);
