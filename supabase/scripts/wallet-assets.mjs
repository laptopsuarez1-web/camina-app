// Genera las imágenes del pase de Apple Wallet en apps/partner/public/wallet/ (la función wallet las baja de caminaapp.com/wallet/...):
// el logo (ícono + "Camina" con la letra de la app), el ícono y la franja fija con la barra de 0 a 10 canjes (3 tamaños; es el
// RESPALDO: lo normal es que la función dibuje la franja de cada persona con strip.ts). Para dibujarla copia también la letra
// de la app (fonts/*.ttf) y el motor resvg.wasm (de @resvg/resvg-wasm@2.6.2: si no está instalado, queda el que ya está).
// Uso (desde la raíz del repo):  node supabase/scripts/wallet-assets.mjs        Necesita playwright (chromium).
//
// Medidas: la franja de un pase storeCard mide 375 x 144 puntos (1125 x 432 en @3x). Si la imagen tiene otra proporción,
// Wallet la agranda hasta llenar el espacio y CORTA los costados.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const b64 = (p) => readFileSync(p).toString('base64');
const logo = b64('apps/mobile/assets/logo-mint.png');
const jakarta = (w) => b64(`apps/mobile/assets/fonts/PlusJakartaSans_${w}.ttf`);

export const STRIP = { W: 375, H: 144, MARGIN: 19 };
const MINT = '#62F0B6';
// Mismo negro que backgroundColor del pase (passjson.ts) y BG de strip.ts.
export const THEMES = {
  negro: { bg: '#0B0B0C', band: '#151517' },
};
const THEME = THEMES[process.env.WALLET_THEME ?? 'negro'];

const fonts = `
@font-face{font-family:J;font-weight:700;src:url(data:font/ttf;base64,${jakarta('700Bold')})}
@font-face{font-family:J;font-weight:800;src:url(data:font/ttf;base64,${jakarta('800ExtraBold')})}`;

// Franja de RESPALDO (si la función no puede dibujar la de cada persona): arriba queda libre para los pasos que escribe
// el iPhone; abajo "TARJETA DE FIDELIDAD N de 10" y la barra de 10 canjes, igual que la dibujada.
export function stripHtml(on, t = THEME) {
  const { W, H, MARGIN } = STRIP;
  const segs = Array.from({ length: 10 }, (_, i) => `<div style="flex:1;height:8px;border-radius:4px;background:${i < on ? MINT : 'rgba(255,255,255,.13)'}"></div>`).join('');
  return `<html><head><style>${fonts}</style></head><body style="margin:0;width:${W}px;height:${H}px;position:relative;overflow:hidden;background:${t.band}">
<div style="position:absolute;left:${MARGIN}px;right:${MARGIN}px;top:104px;display:flex;justify-content:space-between;align-items:baseline">
  <div style="font:700 9.5px J;letter-spacing:1.2px;color:${MINT}">${on >= 10 ? 'TARJETA LLENA · ELIGE TU PREMIO' : 'TARJETA DE FIDELIDAD'}</div>
  <div style="font:800 12.5px J;color:#fff">${on} de 10</div>
</div>
<div style="position:absolute;left:${MARGIN}px;right:${MARGIN}px;top:121px;display:flex;gap:3.5px">${segs}</div>
</body></html>`;
}

const iconHtml = (s) => `<html><body style="margin:0;width:${s}px;height:${s}px;background:#200A52"><img src="data:image/png;base64,${logo}" style="width:${s}px;height:${s}px;display:block"></body></html>`;
// Logo del encabezado: el ícono de Camina y "Camina" con la letra de la app (Plus Jakarta Sans ExtraBold), como imagen.
export const LOGO = { W: 150, H: 40 };
const logoHtml = () => `<html><head><style>${fonts}</style></head><body style="margin:0;width:${LOGO.W}px;height:${LOGO.H}px;background:transparent;position:relative;overflow:hidden">
<img src="data:image/png;base64,${logo}" style="position:absolute;left:0;top:3px;width:34px;height:34px">
<div style="position:absolute;left:42px;top:7px;font:800 21px J;letter-spacing:-.4px;color:#fff;line-height:26px">Camina</div>
</body></html>`;

async function main() {
  const browser = await chromium.launch();
  const out = {};
  async function shot(html, w, h, scale, omitBg = false) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    const buf = await page.screenshot({ omitBackground: omitBg });
    await page.close();
    return buf;
  }
  const sfx = (sc) => (sc === 1 ? '' : `@${sc}x`);
  for (let on = 0; on <= 10; on++) {
    for (const sc of [1, 2, 3]) out[`strip${on}${sfx(sc)}`] = await shot(stripHtml(on), STRIP.W, STRIP.H, sc);
  }
  for (const sc of [1, 2, 3]) {
    out[`icon${sfx(sc)}`] = await shot(iconHtml(29), 29, 29, sc);
    out[`logo${sfx(sc)}`] = await shot(logoHtml(), LOGO.W, LOGO.H, sc, true);
  }
  await browser.close();
  const dir = 'apps/partner/public/wallet';
  mkdirSync(dir, { recursive: true });
  for (const [k, v] of Object.entries(out)) writeFileSync(`${dir}/${k}.png`, v);
  // Lo que usa la función para dibujar la franja de cada persona (strip.ts).
  mkdirSync(`${dir}/fonts`, { recursive: true });
  for (const w of ['700Bold', '800ExtraBold']) {
    copyFileSync(`apps/mobile/assets/fonts/PlusJakartaSans_${w}.ttf`, `${dir}/fonts/PlusJakartaSans_${w}.ttf`);
  }
  try {
    const wasm = createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm');
    copyFileSync(wasm, `${dir}/resvg.wasm`);
  } catch {
    if (!existsSync(`${dir}/resvg.wasm`)) console.warn('falta resvg.wasm: npm i --no-save @resvg/resvg-wasm@2.6.2 y correr de nuevo');
  }
  console.log('listo', Object.keys(out).length, 'imágenes + letra y resvg.wasm');
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
