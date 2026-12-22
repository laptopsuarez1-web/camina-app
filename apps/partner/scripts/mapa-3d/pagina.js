import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader as Pbf } from 'pbf';
const LIM = [-64.785, -21.575, -64.67, -21.5];
const mx = (lng) => (lng + 180) / 360;
const my = (lat) => { const r = (lat * Math.PI) / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2; };
const PITCH = (50 * Math.PI) / 180, ALTO = 2.4;
const MPU = 40075016.7 * Math.cos((21.535 * Math.PI) / 180); // metros por unidad de mundo
let F = null;
async function cargar() {
  const c = { landcover: [], park: [], landuse: [], water: [], waterway: [], transportation: [], building: [], transportation_name: [], place: [] };
  const n = 2 ** 14; const vistos = new Set();
  const jobs = [];
  for (let x = 5243; x <= 5248; x++) for (let y = 9194; y <= 9198; y++) jobs.push(fetch(`/t/14/${x}/${y}.pbf`).then(async (r) => {
    if (!r.ok) return;
    const vt = new VectorTile(new Pbf(new Uint8Array(await r.arrayBuffer())));
    for (const k of Object.keys(c)) {
      const l = vt.layers[k]; if (!l) continue;
      for (let i = 0; i < l.length; i++) {
        const f = l.feature(i); const g = f.loadGeometry().map((a) => a.map((p) => [(x + p.x / l.extent) / n, (y + p.y / l.extent) / n]));
        c[k].push({ p: f.properties, g, x, y });
      }
    }
  }));
  await Promise.all(jobs);
  const bb = (g) => { let a = 9, b = 9, d = 0, e = 0; for (const r of g) for (const [X, Y] of r) { a = Math.min(a, X); b = Math.min(b, Y); d = Math.max(d, X); e = Math.max(e, Y); } return [a, b, d, e]; };
  for (const k in c) for (const f of c[k]) f.b = bb(f.g);
  // Edificios: se separan en polígonos sueltos (el mosaico los junta) y se ordenan de atrás para adelante.
  const ed = [];
  const area = (r) => { let s = 0; for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return s; };
  for (const f of c.building) {
    let cur = null;
    for (const r of f.g) { if (r.length < 4) continue; if (area(r) > 0) { cur = { h: (f.p.render_height || 6), m: f.p.render_min_height || 0, r: [r] }; ed.push(cur); } else cur?.r.push(r); }
  }
  const ok = ed.filter((e) => { e.b = bb(e.r); const k = e.b.map((v) => Math.round(v * 2e8)).join(); if (vistos.has(k)) return false; vistos.add(k); return true; });
  ok.sort((a, b) => a.b[3] - b.b[3]);
  c.building = ok;
  F = c;
  return ok.length;
}
const exp = (z, a, b, c) => { const t = (z0, z1, v0, v1) => v0 + ((1.6 ** (z - z0) - 1) / (1.6 ** (z1 - z0) - 1)) * (v1 - v0); return z <= 12 ? a : z < 15 ? t(12, 15, a, b) : z < 19 ? t(15, 19, b, c) : c; };
const mezcla = (a, b, t) => { const h = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const A = h(a), B = h(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join()})`; };
const techo = (h) => (h < 20 ? mezcla('#4a319f', '#6a4ed0', h / 20) : mezcla('#6a4ed0', '#9279f0', Math.min(1, (h - 20) / 40)));
// Dibuja un rectángulo del mundo. S = píxeles por unidad de mundo.
function dibujar(cv, wx, wy, z) {
  const S = 512 * 2 ** z, W = cv.width, H = cv.height, c = cv.getContext('2d');
  const mz = z - 1, d = 2; // zoom de MapLibre y densidad
  const X = (v) => (v - wx) * S, Y = (v) => (v - wy) * S;
  const mar = 260;
  const ve = (b) => X(b[2]) > -mar && X(b[0]) < W + mar && Y(b[3]) > -mar && Y(b[1]) < H + mar;
  const trazo = (g, cierra) => { c.beginPath(); for (const r of g) { r.forEach(([a, b], i) => (i ? c.lineTo(X(a), Y(b)) : c.moveTo(X(a), Y(b)))); if (cierra) c.closePath(); } };
  c.fillStyle = '#1f1250'; c.fillRect(0, 0, W, H);
  const area = (k, cls, col, al = 1) => { c.fillStyle = col; c.globalAlpha = al; for (const f of F[k]) if ((!cls || cls.includes(f.p.class)) && ve(f.b)) { trazo(f.g, true); c.fill('evenodd'); } c.globalAlpha = 1; };
  area('landcover', ['grass', 'wood', 'farmland'], '#22205c', 0.8);
  area('park', null, '#1f4a62', 0.7);
  area('landuse', ['pitch', 'stadium', 'school', 'university', 'hospital', 'cemetery'], '#2b1a66');
  area('water', null, '#0f0729');
  c.lineCap = c.lineJoin = 'round';
  const linea = (k, cls, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w * d; c.setLineDash(dash ? dash.map((v) => v * w * d) : []); for (const f of F[k]) if ((!cls || cls.includes(f.p.class)) && ve(f.b)) { trazo(f.g); c.stroke(); } c.setLineDash([]); };
  linea('waterway', null, '#0f0729', exp(mz, 1, 3, 14));
  if (z >= 15) { c.lineCap = 'butt'; linea('transportation', ['path', 'track'], '#4a3590', exp(mz, 0.2, 1, 5), [2, 1.5]); c.lineCap = 'round'; }
  linea('transportation', ['minor', 'service'], '#3b2781', exp(mz, 0.4, 3.2, 26));
  linea('transportation', ['tertiary', 'secondary'], '#5238a8', exp(mz, 0.9, 5, 34));
  linea('transportation', ['primary', 'trunk', 'motorway'], '#6d50cc', exp(mz, 1.4, 6.5, 40));
  if (z >= 14) {
    const sube = (h) => (h * ALTO * Math.tan(PITCH) * S) / MPU * (z === 14 ? 0.8 : 1);
    // Sombra suave en el piso
    c.fillStyle = 'rgba(9,4,30,0.38)';
    if (z >= 15) for (const e of F.building) if (ve(e.b)) { const s = sube(e.h) * 0.45; c.save(); c.translate(s, s * 0.25); trazo(e.r, true); c.fill('evenodd'); c.restore(); }
    for (const e of F.building) {
      if (!ve(e.b)) continue;
      const a = sube(e.m), t = sube(e.h), col = techo(e.h);
      for (const r of e.r) for (let i = 0; i < r.length - 1; i++) {
        const x0 = X(r[i][0]), y0 = Y(r[i][1]), x1 = X(r[i + 1][0]), y1 = Y(r[i + 1][1]);
        const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < 0.4) continue;
        const nx = dy / L, ny = -dx / L; // normal hacia afuera (anillo horario en pantalla)
        if (ny <= 0.01) continue; // solo las paredes que miran a la cámara
        const luz = 0.42 + 0.3 * Math.max(0, nx * 0.7 + 0.35);
        c.fillStyle = mezcla('#160a3c', '#7c60e6', luz * (0.62 + Math.min(e.h, 40) / 130));
        c.beginPath(); c.moveTo(x0, y0 - a); c.lineTo(x1, y1 - a); c.lineTo(x1, y1 - t); c.lineTo(x0, y0 - t); c.closePath(); c.fill();
      }
      c.save(); c.translate(0, -t); trazo(e.r, true); c.fillStyle = col; c.fill('evenodd');
      if (z >= 16) { c.strokeStyle = 'rgba(190,170,255,0.35)'; c.lineWidth = z >= 17 ? 1.6 : 1; c.stroke(); }
      c.restore();
    }
  }
  // Nombres de calles: se estiran a lo alto para que, con el mapa inclinado, se lean derechos.
  const K = 1 / Math.cos(PITCH);
  const puestos = [];
  const letra = (txt, x, y, ang, tam, col) => {
    c.save(); c.translate(x, y); c.scale(1, K); c.rotate(ang); c.font = `500 ${tam}px Jakarta, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = tam * 0.28; c.lineJoin = 'round'; c.strokeStyle = 'rgba(26,15,69,0.92)'; c.strokeText(txt, 0, 0); c.fillStyle = col; c.fillText(txt, 0, 0); c.restore();
  };
  const libre = (n, x, y, r) => { for (const p of puestos) { const q = Math.hypot(p.x - x, (p.y - y) / K); if (q < r + p.r || (p.n === n && q < 620)) return false; } puestos.push({ n, x, y, r }); return true; };
  if (z >= 13 && z <= 15) for (const f of F.place) if (['suburb', 'quarter', 'neighbourhood', 'city'].includes(f.p.class)) { const [a, b] = f.g[0][0], n = f.p.name; if (n && libre(n, X(a), Y(b), n.length * 8)) letra(n, X(a), Y(b), 0, 27, '#e6defc'); }
  if (z >= 15) {
    const tam = z >= 17 ? 25 : 22; c.font = `500 ${tam}px Jakarta, sans-serif`;
    const cls = z === 15 ? ['primary', 'trunk', 'secondary'] : null;
    const cand = [];
    for (const f of NOMBRES) if (!cls || cls.includes(f.c)) for (const [a, b, u, v] of f.s) {
      // La posición sale de coordenadas del mundo: el mismo nombre cae igual en mosaicos vecinos.
      cand.push({ n: f.n, x: X((a + u) / 2), y: Y((b + v) / 2), l: Math.hypot(u - a, (v - b) / K) * S, an: Math.atan2((v - b) / K, u - a) });
    }
    for (const q of cand) {
      if (q.x < -900 || q.x > W + 900 || q.y < -900 || q.y > H + 900) continue;
      const w = c.measureText(q.n).width; if (w > q.l * 1.05) continue;
      if (!libre(q.n, q.x, q.y, w * 0.42)) continue;
      let an = q.an; if (an > Math.PI / 2) an -= Math.PI; if (an < -Math.PI / 2) an += Math.PI;
      letra(q.n, q.x, q.y, an, tam, '#cbbdf7');
    }
  }
}
let NOMBRES = [];
function nombres() {
  // Une cada calle en tramos casi rectos, para colgar el nombre del centro de cada tramo.
  const por = new Map();
  for (const f of F.transportation_name) { const n = f.p.name; if (!n) continue; const o = por.get(n) || { n, c: f.p.class, s: [] }; por.set(n, o);
    for (const r of f.g) { let i = 0; while (i < r.length - 1) { let j = i + 1; const a0 = Math.atan2(r[j][1] - r[i][1], r[j][0] - r[i][0]); while (j < r.length - 1) { const a = Math.atan2(r[j + 1][1] - r[j][1], r[j + 1][0] - r[j][0]); if (Math.abs(Math.sin(a - a0)) > 0.12 || Math.cos(a - a0) < 0) break; j++; } o.s.push([...r[i], ...r[j]]); i = j; } } }
  NOMBRES = [...por.values()]; const orden = { trunk: 0, primary: 0, secondary: 1, tertiary: 2 };
  for (const o of NOMBRES) o.s.sort((a, b) => Math.hypot(b[2] - b[0], b[3] - b[1]) - Math.hypot(a[2] - a[0], a[3] - a[1]));
  NOMBRES.sort((a, b) => (orden[a.c] ?? 3) - (orden[b.c] ?? 3) || a.n.localeCompare(b.n));
}
window.lista = async () => { await document.fonts.load('500 20px Jakarta'); const n = await cargar(); nombres(); return n; };
const b64 = async (cv, q) => { const b = await new Promise((r) => cv.toBlob(r, 'image/webp', q)); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
window.bloque = async (z, x, y, n, q) => { // n×n mosaicos desde x,y
  const cv = document.createElement('canvas'); cv.width = cv.height = 512 * n; dibujar(cv, x / 2 ** z, y / 2 ** z, z);
  const t = document.createElement('canvas'); t.width = t.height = 512; const k = t.getContext('2d'); const out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { k.drawImage(cv, -i * 512, -j * 512); out.push([x + i, y + j, await b64(t, q)]); }
  return out;
};
window.mx = mx; window.my = my; window.LIM = LIM;
