// Franja del pase (la imagen de 375 x 144 puntos del medio), dibujada para cada persona con la letra de la app.
// El iPhone escribe los campos del pase con su propia letra; para que los números se vean como en el círculo de Inicio
// (Plus Jakarta Sans ExtraBold, blancos) los dibujamos nosotros en la imagen: pasos dentro del aro, Puntos y la tarjeta
// de premios con monedas chicas. Sin dependencias: devuelve un SVG que index.ts convierte a PNG (resvg).
import { fmt, type WalletSnapshot } from './passjson.ts';

export const STRIP_W = 375;
export const STRIP_H = 144;
export const BG = '#1C1030'; // = backgroundColor del pase (COLORS en passjson.ts)
const MINT = '#62F0B6';
const FONT = 'Plus Jakarta Sans';

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function plural(n: number, uno: string, varios: string) {
  return n === 1 ? uno : varios;
}

// El número se achica según las cifras para no tocar el aro (con 5 cifras, "10.342", queda con aire a los lados).
export function stepsFontSize(text: string) {
  const n = text.replace(/\D/g, '').length;
  return n <= 4 ? 29 : n === 5 ? 23 : n === 6 ? 20 : 17;
}

export function stripSvg(snap: WalletSnapshot, coinHref: string) {
  const steps = fmt(snap.steps);
  const goal = Math.max(1, snap.daily_goal);
  const pct = Math.min(1, Math.max(0, snap.steps / goal));

  // Aro de la meta del día (como el de Inicio), a la izquierda.
  const cx = 78;
  const cy = 72;
  const r = 52;
  const sw = 10;
  const circ = 2 * Math.PI * r;
  const arc = pct * circ;
  const ring = `
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="${sw}"/>
  ${pct > 0 ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${MINT}" stroke-width="${sw}" stroke-linecap="round"
    stroke-dasharray="${arc.toFixed(2)} ${circ.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>` : ''}
  <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="${stepsFontSize(steps)}" letter-spacing="-0.6" fill="#FFFFFF">${esc(steps)}</text>
  <text x="${cx}" y="${cy + 21}" text-anchor="middle" font-family="${FONT}" font-weight="500" font-size="11" fill="rgba(255,255,255,0.62)">pasos hoy</text>`;

  // Derecha: Puntos grandes y, debajo, la tarjeta de premios con 10 monedas chicas.
  const x0 = 156;
  const x1 = STRIP_W - 19;
  const points = `
  <text x="${x0}" y="34" font-family="${FONT}" font-weight="700" font-size="10" letter-spacing="1.3" fill="${MINT}">PUNTOS</text>
  <image href="${coinHref}" x="${x0}" y="43" width="24" height="24"/>
  <text x="${x0 + 31}" y="64" font-family="${FONT}" font-weight="800" font-size="27" letter-spacing="-0.5" fill="#FFFFFF">${esc(fmt(snap.points))}</text>`;

  const g = Math.max(1, snap.goal);
  const on = Math.min(10, Math.max(0, Math.round((snap.stamps / g) * 10)));
  const size = 15;
  const pitch = (x1 - x0 - size) / 9;
  const coinsY = 88;
  const coins = Array.from({ length: 10 }, (_, i) => {
    const x = x0 + i * pitch;
    return i < on
      ? `<image href="${coinHref}" x="${x.toFixed(2)}" y="${coinsY}" width="${size}" height="${size}"/>`
      : `<circle cx="${(x + size / 2).toFixed(2)}" cy="${coinsY + size / 2}" r="${size / 2 - 0.6}" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.1"/>`;
  }).join('');
  const left = Math.max(0, snap.goal - snap.stamps);
  const caption =
    left === 0 ? '¡Premio listo! Elígelo en la app' : `${plural(left, 'Falta', 'Faltan')} ${left} ${plural(left, 'canje', 'canjes')} para tu premio`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${STRIP_W}" height="${STRIP_H}" viewBox="0 0 ${STRIP_W} ${STRIP_H}">
  <rect width="${STRIP_W}" height="${STRIP_H}" fill="${BG}"/>
  ${ring}
  ${points}
  ${coins}
  <text x="${x0}" y="${coinsY + size + 17}" font-family="${FONT}" font-weight="600" font-size="11" fill="${left === 0 ? MINT : 'rgba(255,255,255,0.62)'}">${esc(caption)}</text>
</svg>`;
}
