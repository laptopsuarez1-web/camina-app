// Línea de tiempo de «¿Y si cada paso contara?» v2 para la banda sonora: cuadro de cada letra que se escribe.
// Uso: npx esbuild scripts/ysi2_linea.ts --bundle --platform=node --outfile=/tmp/ysi2_linea.js && node /tmp/ysi2_linea.js > public/audio/ysi2-linea.json
import { bordes, FRASES, INTRO, MONTAJE } from '../src/ysi2Datos';
const letras: number[] = [];
for (const f of FRASES) for (const l of f.lineas) for (const w of l) for (let k = 0; k < w.t.length; k++) if (w.t[k] !== ' ') letras.push(bordes[w.toma] + (w.en ?? 0) + k);
const T0 = INTRO + MONTAJE;
const tarjeta: number[] = [];
const l1 = 'Cada paso que das';
for (let k = 0; k < l1.length; k++) if (l1[k] !== ' ') tarjeta.push(T0 + k);
const l2 = 'mueve a tu ciudad';
for (let k = 0; k < l2.length; k++) if (l2[k] !== ' ') tarjeta.push(T0 + 26 + k);
const logos = Array.from({ length: 20 }, (_, i) => T0 + 12 + Math.round(i * 5.5));
console.log(JSON.stringify({ letras, tarjeta, logos, camina: T0 + 126, cierre: T0 + 152 }));
