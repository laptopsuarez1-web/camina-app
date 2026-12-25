// Acomoda los puntos y carteles del mapa Summer en pantalla: ninguno tapa a otro, con el mapa acercado, alejado o girado.
export type XY = { x: number; y: number };
export type Box = { left: number; top: number; right: number; bottom: number };
export type Pin = XY & { id: string; labelW: number; first?: boolean };
export type Placed = { dx: number; dy: number; label: XY | null };

export const BUBBLE = 32;
export const LABEL_H = 40;
const GAP = 4;
const FAR = Array.from({ length: 41 }, (_, i) => (i - 20) * 8)
  .flatMap((x) => Array.from({ length: 31 }, (_, j) => [x, (j - 15) * 8]))
  .sort((a, b) => Math.hypot(a[0], a[1] * 1.6) - Math.hypot(b[0], b[1] * 1.6));

const hit = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const around = (x: number, y: number, w: number, h: number): Box => ({ left: x - w / 2, top: y - h / 2, right: x + w / 2, bottom: y + h / 2 });

// dx/dy: cuánto se corre el círculo para no encimarse. label: centro del cartel respecto del lugar real (null si no entra).
// blocked: botones que flotan sobre el mapa, donde un cartel quedaría tapado.
export function placePins(pins: Pin[], screen: Box, blocked: Box[] = []): Record<string, Placed> {
  const at = pins.map((p) => ({ x: p.x, y: p.y }));
  for (let turn = 0; turn < 12; turn++) {
    let moved = false;
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        const a = at[i], b = at[j];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        const push = (BUBBLE + 2 - d) / 2;
        if (push <= 0.01) continue;
        const ux = d ? (b.x - a.x) / d : 1, uy = d ? (b.y - a.y) / d : 0;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  const taken = [...blocked, ...at.map((c) => around(c.x, c.y, BUBBLE, BUBBLE))];
  const out: Record<string, Placed> = {};
  pins.forEach((p, i) => { out[p.id] = { dx: at[i].x - p.x, dy: at[i].y - p.y, label: null }; });
  const order = pins.map((_, i) => i).sort((a, b) => Number(!!pins[b].first) - Number(!!pins[a].first) || a - b);
  for (const i of order) {
    const p = pins[i], c = at[i];
    const sx = (BUBBLE + p.labelW) / 2 + GAP, sy = (BUBBLE + LABEL_H) / 2 + GAP;
    // Primero al costado, después apenas corrido hacia arriba o abajo, y al final encima o debajo.
    const spots = [[sx, 0], [-sx, 0], [sx, 15], [sx, -15], [-sx, 15], [-sx, -15], [0, -sy], [0, sy]];
    for (const k of [0.33, 0.66, 0.9]) spots.push([sx * k, -sy], [-sx * k, -sy], [sx * k, sy], [-sx * k, sy]);
    // El elegido siempre lleva su cartel: si no entra pegado, se busca el hueco más cercano (es del mismo color que su círculo).
    if (p.first) spots.push(...FAR.filter(([x, y]) => Math.abs(x) >= sx || Math.abs(y) >= sy));
    for (const [ox, oy] of spots) {
      const r = around(c.x + ox, c.y + oy, p.labelW, LABEL_H);
      if (r.left < screen.left || r.right > screen.right || r.top < screen.top || r.bottom > screen.bottom) continue;
      if (taken.some((t) => hit(r, t))) continue;
      taken.push(r);
      out[p.id].label = { x: c.x + ox - p.x, y: c.y + oy - p.y };
      break;
    }
  }
  return out;
}
