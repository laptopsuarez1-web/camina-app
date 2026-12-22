// Dibuja la ciudad 3D de la app (public/app-mapa/v1) a partir de los mosaicos de calles y edificios de OpenStreetMap
// que usa la web (public/web/mapa). Los edificios salen levantados para una cámara a 50° con el norte arriba:
// si cambia TILT en apps/mobile/src/components/map3d/camera.ts hay que volver a generarlos.
// Uso, desde esta carpeta:
//   npm i --no-save pbf @mapbox/vector-tile esbuild playwright
//   npx esbuild pagina.js --bundle --outfile=/tmp/mapa.js && node generar.mjs ../../public/app-mapa/v1 13,14,15,16,17,18
import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const OUT = process.argv[2]; const ZS = process.argv[3].split(',').map(Number); const TEST = process.argv[4];
const js = fs.readFileSync('/tmp/mapa.js');
const srv = http.createServer((q, r) => { if (q.url === '/') return r.end('<!doctype html><style>@font-face{font-family:Jakarta;src:url(/f.ttf)}</style><script src="/b.js"></script>');
  if (q.url === '/b.js') return r.end(js); if (q.url === '/f.ttf') return r.end(fs.readFileSync('../../src/fonts/PlusJakartaSans_500Medium.ttf'));
  const f = '../../public/web/mapa/' + q.url.slice(3); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.end(fs.readFileSync(f)); }).listen(9911);
const b = await chromium.launch(); const N = 3; const pages = [];
for (let i = 0; i < N; i++) { const p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message)); await p.goto('http://localhost:9911/'); console.log('edificios', await p.evaluate(() => lista())); pages.push(p); }
const lim = await pages[0].evaluate(() => [mx(LIM[0]), my(LIM[3]), mx(LIM[2]), my(LIM[1])]);
const jobs = [];
for (const z of ZS) { const n = 2 ** z, B = 4; let r = lim; if (z === 18) r = [mx(-64.752), my(-21.518), mx(-64.71), my(-21.553)];
  function mx(l) { return (l + 180) / 360; } function my(l) { const a = l * Math.PI / 180; return (1 - Math.log(Math.tan(a) + 1 / Math.cos(a)) / Math.PI) / 2; }
  for (let x = Math.floor(r[0] * n / B) * B; x <= r[2] * n; x += B) for (let y = Math.floor(r[1] * n / B) * B; y <= r[3] * n; y += B) jobs.push([z, x, y, B, r, n]); }
const lista = TEST ? jobs.filter((j) => { const [x, y] = TEST.split('/').map(Number); return x >= j[1] && x < j[1] + 4 && y >= j[2] && y < j[2] + 4; }) : jobs;
const tot = {};
await Promise.all(pages.map(async (p) => { for (let j; (j = lista.shift()); ) { const [z, x, y, B, r, n] = j; for (const [a, c, d] of await p.evaluate(([z, x, y, B, q]) => bloque(z, x, y, B, q), [z, x, y, B, z >= 17 ? 0.72 : 0.8])) {
  if (a + 1 < r[0] * n || a > r[2] * n || c + 1 < r[1] * n || c > r[3] * n) continue;
  const f = path.join(OUT, String(z), String(a)); fs.mkdirSync(f, { recursive: true }); const u = Buffer.from(d, 'base64'); fs.writeFileSync(path.join(f, c + '.webp'), u); (tot[z] ??= [0, 0])[0]++; tot[z][1] += u.length; } } }));
console.log(tot); await b.close(); srv.close();
