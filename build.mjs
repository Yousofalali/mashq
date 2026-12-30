// node build.mjs: two small files in dist/, and their size
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const all = { bundle: true, minify: true, target: ['es2021', 'safari15'], charset: 'utf8', legalComments: 'inline' };
await build({ ...all, entryPoints: ['src/mashq.js'], format: 'esm', outfile: 'dist/mashq.min.js' });
await build({ ...all, entryPoints: ['src/auto.js'], format: 'iife', outfile: 'dist/mashq.auto.js' });
for (const f of ['dist/mashq.min.js', 'dist/mashq.auto.js']) {
  const b = readFileSync(f);
  console.log(f, `${(b.length / 1024).toFixed(1)} kB, ${(gzipSync(b, { level: 9 }).length / 1024).toFixed(1)} kB over the wire`);
}
