import Image from 'next/image';

// Héroe de /comercios: el mapa de Canjes de la app, tal cual se ve en el celular, con "Tu local" sumándose.
// Pitza y Burgershop todavía no subieron logo en la app (ahí se ven con ícono): se dibujan encima con su logo.
const W = 1179;
const H = 1242;
const pct = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
const NUEVOS = [
  { id: 'pitza', x: 515, y: 931 },
  { id: 'burgershop', x: 1035, y: 1051 },
];
const PIN = { x: 735, y: 610 };

export default function MapaLocal() {
  return (
    <div className="cx-map" aria-hidden="true">
      <Image src="/web/app/mapa-app.webp" alt="" width={W} height={H} sizes="(max-width: 1100px) 100vw, 52vw" preload />
      {NUEVOS.map((c) => (
        <span key={c.id} className="cx-map-shop" style={pct(c.x, c.y)}>
          <Image src={`/web/locales/${c.id}-app.jpg`} alt="" width={96} height={96} sizes="12vw" />
        </span>
      ))}
      <div className="cx-map-pin" style={pct(PIN.x, PIN.y)}>
        <b className="cx-map-pin-label">Tu local</b>
        <span className="cx-map-pin-box is-hit">
          <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
            <path d="M4 10l1.5-5h13L20 10M4 10v9h16v-9M4 10c0 1.5 1.3 2.5 2.7 2.5S9.3 11.5 9.3 10c0 1.5 1.2 2.5 2.7 2.5s2.7-1 2.7-2.5c0 1.5 1.2 2.5 2.6 2.5S20 11.5 20 10M10 19v-4h4v4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </span>
      </div>
    </div>
  );
}
