// node examples/serve.mjs, then open http://127.0.0.1:8311/examples/
import { existsSync, readFileSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TYPES = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2' };
http
  .createServer((q, r) => {
    let f = path.join(ROOT, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (existsSync(f) && statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(ROOT) || !existsSync(f)) {
      r.statusCode = 404;
      r.end();
      return;
    }
    r.setHeader('content-type', TYPES[path.extname(f)] ?? 'application/octet-stream');
    r.end(readFileSync(f));
  })
  .listen(8311, '127.0.0.1', () => console.log('http://127.0.0.1:8311/examples/'));
