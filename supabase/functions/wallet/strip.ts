// Franja del pase (la imagen de 375 x 144 puntos del medio), dibujada para cada persona con la letra de la app.
// Diseño "A" que eligió Marcos (1 dic 2026), con la tarjeta de fidelidad de "A1":
//   - Banda gris: pasos de hoy grandes (Plus Jakarta Sans ExtraBold, como los números de la app) y Puntos a la derecha;
//     debajo "TARJETA DE FIDELIDAD  6 de 10" y la barra de 10 canjes (menta los hechos).
//   - Abajo, sobre el negro de la tarjeta: META y RACHA.
// El iPhone no escribe nada encima (su letra es fina): todos los números van en la imagen. Sin dorado y sin círculo.
// Sin dependencias: devuelve un SVG que index.ts convierte a PNG (resvg).
import { fmt, type WalletSnapshot } from './passjson.ts';

export const STRIP_W = 375;
export const STRIP_H = 144;
export const BG = '#0B0B0C'; // = backgroundColor del pase (COLORS en passjson.ts)
const BAND = '#151517';
const MINT = '#62F0B6';
const OFF = 'rgba(255,255,255,0.13)';
const FONT = 'Plus Jakarta Sans';
const X0 = 19;
const X1 = STRIP_W - 19;

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function plural(n: number, uno: string, varios: string) {
  return n === 1 ? uno : varios;
}

// El número de pasos se achica según las cifras para no chocar con los Puntos.
export function stepsFontSize(text: string) {
  const n = text.replace(/\D/g, '').length;
  return n <= 5 ? 38 : n === 6 ? 33 : 28;
}

// Cuántos segmentos de la barra van en menta (0 a 10), aunque la tarjeta del local sea de 5 u 8 canjes.
export function barOn(stamps: number, goal: number) {
  const g = Math.max(1, goal);
  return Math.min(10, Math.max(0, Math.round((stamps / g) * 10)));
}

const label = (x: number, y: number, text: string, anchor = 'start', fill = MINT) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${FONT}" font-weight="700" font-size="9.5" letter-spacing="1.2" fill="${fill}">${esc(text)}</text>`;
const value = (x: number, y: number, text: string, size: number, anchor = 'start', fill = '#FFFFFF') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${FONT}" font-weight="800" font-size="${size}" letter-spacing="${(-size * (size >= 20 ? 0.03 : 0.005)).toFixed(2)}" fill="${fill}">${esc(text)}</text>`;

export function stripSvg(snap: WalletSnapshot) {
  const steps = fmt(snap.steps);
  const full = snap.stamps >= snap.goal && snap.goal > 0;
  const on = barOn(snap.stamps, snap.goal);

  // Barra de 10 canjes (como A1): segmentos redondeados de 8 de alto.
  const gap = 3.5;
  const segW = (X1 - X0 - gap * 9) / 10;
  const bar = Array.from({ length: 10 }, (_, i) =>
    `<rect x="${(X0 + i * (segW + gap)).toFixed(2)}" y="90" width="${segW.toFixed(2)}" height="8" rx="4" fill="${i < on ? MINT : OFF}"/>`,
  ).join('');

  const racha = `${snap.streak} ${plural(snap.streak, 'día', 'días')}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${STRIP_W}" height="${STRIP_H}" viewBox="0 0 ${STRIP_W} ${STRIP_H}">
  <rect width="${STRIP_W}" height="${STRIP_H}" fill="${BG}"/>
  <rect width="${STRIP_W}" height="108" fill="${BAND}"/>
  ${value(X0 - 1, 43, steps, stepsFontSize(steps))}
  ${label(X0, 58, 'PASOS DE HOY')}
  ${label(X1, 20, 'PUNTOS', 'end')}
  ${value(X1, 42, fmt(snap.points), 20, 'end')}
  ${label(X0, 82, full ? 'TARJETA LLENA · ELIGE TU PREMIO' : 'TARJETA DE FIDELIDAD')}
  ${value(X1, 82.5, `${Math.min(snap.stamps, snap.goal)} de ${snap.goal}`, 12.5, 'end')}
  ${bar}
  ${label(X0, 123, 'META')}
  ${value(X0, 139.5, fmt(snap.daily_goal), 15)}
  ${label(X1, 123, 'RACHA', 'end')}
  ${value(X1, 139.5, racha, 15, 'end')}
</svg>`;
}
