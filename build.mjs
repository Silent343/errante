// Empaqueta todo en un solo archivo HTML.
import { build } from 'esbuild'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const dev = process.argv.includes('--dev'), wk = await build({ entryPoints: ['src/geo.worker.js'], bundle: true, format: 'iife', minify: true, target: 'es2022', write: false, legalComments: 'none', charset: 'utf8' });
const r = await build({ define: { __WORKER__: JSON.stringify(wk.outputFiles[0].text) }, entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: !dev, target: 'es2022', write: false, legalComments: 'inline', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'); mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', readFileSync('src/index.html', 'utf8').replace('<!--APP-->', () => `<script>${js}</script>`)); console.log('dist/index.html', (js.length / 1048576).toFixed(2), 'MB', 'worker', (wk.outputFiles[0].text.length / 1024).toFixed(0), 'KB');
