// Vista previa del pase storeCard tal como lo dibuja Wallet en un iPhone (modo oscuro), para revisar el diseño sin un iPhone.
// Las medidas salen de una captura real del pase en un iPhone (1179 x 2556): tarjeta de 357 x 496 puntos,
// encabezado de 64, franja 375x144 escalada al ancho, una sola fila de campos debajo y el código abajo al centro.
// Uso: node supabase/scripts/wallet-preview.mjs <carpeta del pase descomprimido> <salida.png>
import { chromium } from 'playwright';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export function previewHtml(dir, { qrDataUrl } = {}) {
  const pass = JSON.parse(readFileSync(join(dir, 'pass.json'), 'utf8'));
  const img = (name) => {
    for (const n of [`${name}@3x.png`, `${name}@2x.png`, `${name}.png`]) {
      if (existsSync(join(dir, n))) return `data:image/png;base64,${readFileSync(join(dir, n)).toString('base64')}`;
    }
    return '';
  };
  const s = pass.storeCard;
  const css = (rgb) => rgb ?? '#fff';
  const fg = css(pass.foregroundColor);
  const lc = css(pass.labelColor);
  const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const align = (f, i, n) =>
    f.textAlignment === 'PKTextAlignmentRight' ? 'right' : f.textAlignment === 'PKTextAlignmentCenter' ? 'center' : i === n - 1 && n > 1 ? 'right' : 'left';
  const row = [...(s.secondaryFields ?? []), ...(s.auxiliaryFields ?? [])];
  const header = (s.headerFields ?? [])[0];
  const primary = (s.primaryFields ?? [])[0];
  const W = 357;
  const stripH = (W * 144) / 375;
  const bc = (pass.barcodes ?? [])[0];
  return `<!doctype html><html><head><style>
body{margin:0;background:#000;width:393px;height:640px;font-family:Inter, -apple-system, sans-serif}
.card{position:absolute;left:18px;top:40px;width:${W}px;height:496px;border-radius:14px;background:${css(pass.backgroundColor)};
  box-shadow:0 0 0 1px rgba(160,160,165,.55);overflow:hidden}
.lbl{font:600 10.8px 'JetBrains Mono',monospace;letter-spacing:.3px;color:${lc};text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.val{font:400 12.6px Inter;color:${fg};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:4px}
</style></head><body><div class="card">
  <img src="${img('logo')}" style="position:absolute;left:12px;top:9px;height:40px">
  <div style="position:absolute;left:61px;top:17px;font:600 18px Inter;color:${lc}">${esc(pass.logoText)}</div>
  ${header ? `<div style="position:absolute;right:14px;top:10px;text-align:right;max-width:150px"><div class="lbl" style="font-size:12px">${esc(header.label)}</div><div style="font:300 17.5px 'JetBrains Mono';color:${fg};margin-top:-1px">${esc(header.value)}</div></div>` : ''}
  <div style="position:absolute;left:0;top:64.3px;width:${W}px;height:${stripH}px;background:url(${img('strip')}) center/cover no-repeat"></div>
  ${primary ? `<div style="position:absolute;left:18.3px;top:${64.3 + 10}px;font:200 68px Inter;letter-spacing:-1.8px;color:${fg};line-height:1">${esc(primary.value)}</div>
  <div style="position:absolute;left:19px;top:${64.3 + 81}px;font:400 17px Inter;color:${fg};line-height:1;text-transform:uppercase">${esc(primary.label)}</div>` : ''}
  <div style="position:absolute;left:18.3px;right:14px;top:${64.3 + stripH + 8}px;display:flex;justify-content:space-between;gap:12px">
    ${row.map((f, i) => `<div style="min-width:0;flex:0 1 auto;text-align:${align(f, i, row.length)}"><div class="lbl">${esc(f.label)}</div><div class="val">${esc(f.value)}</div></div>`).join('')}
  </div>
  ${bc && qrDataUrl ? `<div style="position:absolute;left:50%;bottom:20px;transform:translateX(-50%);background:#fff;border-radius:8px;padding:10px 10px 7px;text-align:center">
      <img src="${qrDataUrl}" style="width:132px;height:132px;display:block;image-rendering:pixelated">
      ${bc.altText ? `<div style="font:500 11px Inter;color:#000;margin-top:5px">${esc(bc.altText)}</div>` : ''}</div>` : ''}
</div></body></html>`;
}

export async function renderPreview(dir, out, opts) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 393, height: 576 }, deviceScaleFactor: 3 });
  await page.setContent(previewHtml(dir, opts));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: out });
  await browser.close();
}

if (import.meta.url === `file://${process.argv[1]}`) await renderPreview(process.argv[2], process.argv[3]);
