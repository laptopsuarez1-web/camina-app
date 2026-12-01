// Genera las imágenes del pase de Apple Wallet en apps/partner/public/wallet/ (la función wallet las baja de caminaapp.com/wallet/...):
// el logo, el ícono y la franja fija con 0 a 10 monedas (3 tamaños; es el RESPALDO: lo normal es que la función dibuje la
// franja de cada persona con strip.ts). Para dibujarla copia también la moneda (coin.png), la letra de la app (fonts/*.ttf)
// y el motor resvg.wasm (de @resvg/resvg-wasm@2.6.2: si no está instalado, se deja el que ya está en la carpeta).
// Uso (desde la raíz del repo):  node supabase/scripts/wallet-assets.mjs   (WALLET_THEME=negro para la versión negra)
// Necesita playwright (chromium). Las monedas salen de apps/mobile/assets/camina-coin-gold.png.
//
// Medidas: la franja de un pase storeCard mide 375 x 144 puntos (1125 x 432 en @3x). Si la imagen tiene otra proporción,
// Wallet la agranda hasta llenar el espacio y CORTA los costados (eso cortaba las monedas en la versión anterior, de 123 de alto).
// Encima de la franja el iPhone escribe los pasos de hoy (arriba a la izquierda, hasta y≈98 y x≈205 con 6 cifras), así que:
//   - las 10 monedas van en una fila abajo (y 110 a 135), de borde a borde con 19 puntos de margen;
//   - arriba a la derecha va "FIDELIDAD / 4 de 10", lejos de los pasos.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const b64 = (p) => readFileSync(p).toString('base64');
const coin = b64('apps/mobile/assets/camina-coin-gold.png');
const logo = b64('apps/mobile/assets/logo-mint.png');
const wordmark = b64('apps/partner/public/marca/nombre-camina-transparente.png');
const jakarta = (w) => b64(`apps/mobile/assets/fonts/PlusJakartaSans_${w}.ttf`);

export const STRIP = { W: 375, H: 144, MARGIN: 19, COIN: 25, COIN_TOP: 110 };
const MINT = '#62F0B6';
// Mismo color que backgroundColor del pase (passjson.ts): la franja no se nota como una caja aparte.
export const THEMES = {
  morado: { bg: '#1C1030', ring: 'rgba(255,255,255,.26)', num: 'rgba(255,255,255,.55)' },
  negro: { bg: '#0A0A0B', ring: 'rgba(255,255,255,.22)', num: 'rgba(255,255,255,.5)' },
};
const THEME = THEMES[process.env.WALLET_THEME ?? 'morado'];

const fonts = `
@font-face{font-family:J;font-weight:500;src:url(data:font/ttf;base64,${jakarta('500Medium')})}
@font-face{font-family:J;font-weight:700;src:url(data:font/ttf;base64,${jakarta('700Bold')})}
@font-face{font-family:J;font-weight:400;src:url(data:font/ttf;base64,${jakarta('400Regular')})}`;

export function stripHtml(on, t = THEME) {
  const { W, H, MARGIN, COIN, COIN_TOP } = STRIP;
  const pitch = (W - 2 * MARGIN - COIN) / 9;
  const coins = Array.from({ length: 10 }, (_, i) => {
    const left = MARGIN + i * pitch;
    if (i < on) return `<img src="data:image/png;base64,${coin}" style="position:absolute;left:${left}px;top:${COIN_TOP}px;width:${COIN}px;height:${COIN}px">`;
    return `<div style="position:absolute;left:${left}px;top:${COIN_TOP}px;width:${COIN}px;height:${COIN}px;border-radius:50%;box-sizing:border-box;border:1.25px solid ${t.ring};display:flex;align-items:center;justify-content:center;font:600 10.5px J;color:${t.num}">${i + 1}</div>`;
  }).join('');
  const done = on >= 10;
  return `<html><head><style>${fonts}</style></head><body style="margin:0;width:${W}px;height:${H}px;position:relative;overflow:hidden;background:${t.bg}">
<div style="position:absolute;right:${MARGIN}px;top:25px;text-align:right">
  <div style="font:700 10px J;letter-spacing:1.4px;color:${MINT}">${done ? 'PREMIO LISTO' : 'FIDELIDAD'}</div>
  <div style="margin-top:3px;font:400 21px J;letter-spacing:-.2px;color:#fff">${on}<span style="color:rgba(255,255,255,.55);font-size:15px"> de 10</span></div>
</div>
${coins}
</body></html>`;
}

const iconHtml = (s) => `<html><body style="margin:0;width:${s}px;height:${s}px;background:#200A52"><img src="data:image/png;base64,${logo}" style="width:${s}px;height:${s}px;display:block"></body></html>`;
// Logo del encabezado: el círculo con huellas y el nombre CAMINA con la letra de la marca (no la del iPhone).
export const LOGO = { W: 150, H: 40 };
const logoHtml = () => `<html><body style="margin:0;width:${LOGO.W}px;height:${LOGO.H}px;background:transparent;position:relative;overflow:hidden">
<img src="data:image/png;base64,${logo}" style="position:absolute;left:0;top:2px;width:36px;height:36px">
<div style="position:absolute;left:45px;top:11px;width:100px;height:18px;overflow:hidden">
  <img src="data:image/png;base64,${wordmark}" style="position:absolute;left:${(-89 * 18) / 264}px;top:${(-108 * 18) / 264}px;height:${(500 * 18) / 264}px">
</div>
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
  copyFileSync('apps/mobile/assets/camina-coin-gold.png', `${dir}/coin.png`);
  mkdirSync(`${dir}/fonts`, { recursive: true });
  for (const w of ['500Medium', '600SemiBold', '700Bold', '800ExtraBold']) {
    copyFileSync(`apps/mobile/assets/fonts/PlusJakartaSans_${w}.ttf`, `${dir}/fonts/PlusJakartaSans_${w}.ttf`);
  }
  try {
    const wasm = createRequire(import.meta.url).resolve('@resvg/resvg-wasm/index_bg.wasm');
    copyFileSync(wasm, `${dir}/resvg.wasm`);
  } catch {
    if (!existsSync(`${dir}/resvg.wasm`)) console.warn('falta resvg.wasm: npm i --no-save @resvg/resvg-wasm@2.6.2 y correr de nuevo');
  }
  console.log('listo', Object.keys(out).length, 'imágenes + moneda, letra y resvg.wasm');
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
