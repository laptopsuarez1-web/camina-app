import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { Spinner } from '@/components/ui/Spinner';
import { MAP_BG, TILT, type LL } from './camera';
import { WebFrame, webFrameAvailable, type WebFrameRef } from './WebFrame';

// Mapa 3D en vivo: el mismo de la portada de la web (edificios levantados, se gira y se inclina con los dedos), dentro de
// la app. La página está en apps/partner/public/app-mapa/vivo. Si no carga (sin red, teléfono viejo), `onFail` avisa y la
// pantalla vuelve al mapa de Google.
const PAGE = 'https://caminaapp.com/app-mapa/vivo/v1/index.html';
const WAIT_MS = 9000;

export type LivePin = {
  // `texto`: lo que se ve si no hay logo (sin él, la inicial).
  id: string; nombre: string; texto?: string; lat: number; lng: number; logo?: string | null;
  // Corrimiento en píxeles [x, y] para que dos pines no se tapen: el de lejos (acercamiento `z0`) y el de cerca (18).
  lejos?: [number, number]; cerca?: [number, number]; z0?: number;
  // Marca con un puntito el lugar exacto del pin corrido.
  punto?: boolean;
  aro: string; fondo: string; lado: number; sello?: 'x2' | 'oro' | 'ruta'; clase?: 'evento'; capa?: number; on?: boolean;
};

// Los mismos nombres que usa el mapa de Google: la pantalla maneja cualquiera de los dos igual.
type GoogleCam = { center: LL; zoom?: number; pitch?: number; heading?: number };
export type LiveMapRef = {
  animateCamera: (cam: GoogleCam, opts?: { duration?: number }) => void;
  getCamera: () => Promise<{ center: LL; zoom: number } | null>;
  pointForCoordinate: (at: LL) => Promise<{ x: number; y: number }>;
  // Vuela hasta la puerta del local; `bottom` es lo que tapa la tarjeta de abajo.
  flyTo: (at: LL, bottom?: number) => void;
};

let failed = false;
export const liveMapReady = () => !failed && webFrameAvailable();

export function LiveMap({ ref, camera, entrance = false, fov, pins, zones, line, me, top = 0, bottom = 0, onPin, onTap, onMove, onReady, onFail }: {
  ref?: Ref<LiveMapRef>;
  camera: { center: LL; zoom: number };
  // Entra bajando desde lejos, como en la web.
  entrance?: boolean;
  // Ángulo de visión; 30 es el de Google, para pantallas que encuadran con `fitCamera`.
  fov?: number;
  pins: LivePin[];
  zones?: LL[][];
  line?: LL[];
  me?: LL | null;
  // Lo que tapan la barra de arriba y la hoja de abajo.
  top?: number;
  bottom?: number;
  onPin: (id: string) => void;
  onTap?: () => void;
  onMove?: (cam: { center: LL; zoom: number }) => void;
  onReady?: () => void;
  onFail: () => void;
}) {
  const frame = useRef<WebFrameRef>(null);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const last = useRef(camera);
  const asks = useRef(new Map<number, (p: { x: number; y: number }) => void>());
  const count = useRef(0);
  const cb = useRef({ onPin, onTap, onMove, onReady, onFail });
  const start = useRef({ camera, entrance, top, bottom, fov });
  useEffect(() => { cb.current = { onPin, onTap, onMove, onReady, onFail }; });
  const send = (order: object) => frame.current?.run(order);

  const fail = useCallback(() => {
    failed = true;
    cb.current.onFail();
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      if (!readyRef.current) cb.current.onFail();
    }, WAIT_MS);
    return () => clearTimeout(t);
  }, []);

  const onOrder = useCallback((data: string) => {
    let o: { t?: string; id?: string; n?: number; x?: number; y?: number; lat?: number; lng?: number; zoom?: number };
    try { o = JSON.parse(data); } catch { return; }
    if (o.t === 'pagina') {
      const { camera: c, entrance: entra, top: arriba, bottom: abajo, fov: angulo } = start.current;
      frame.current?.run({ t: 'inicio', entra, arriba, abajo, angulo, cam: { lat: c.center.latitude, lng: c.center.longitude, zoom: c.zoom, pitch: TILT, bearing: 0 } });
    } else if (o.t === 'listo') {
      readyRef.current = true;
      setReady(true);
      cb.current.onReady?.();
    } else if (o.t === 'pin' && o.id) cb.current.onPin(o.id);
    else if (o.t === 'toque') cb.current.onTap?.();
    else if (o.t === 'camara') {
      last.current = { center: { latitude: o.lat!, longitude: o.lng! }, zoom: o.zoom! };
      cb.current.onMove?.(last.current);
    } else if (o.t === 'punto') {
      asks.current.get(o.n!)?.({ x: o.x!, y: o.y! });
      asks.current.delete(o.n!);
    } else if (o.t === 'error') fail();
  }, [fail]);

  useImperativeHandle(ref, () => ({
    animateCamera: (c, opts) => send({ t: 'camara', ms: opts?.duration ?? 700, cam: { lat: c.center.latitude, lng: c.center.longitude, zoom: c.zoom ?? last.current.zoom, pitch: c.pitch ?? TILT, bearing: c.heading ?? 0 } }),
    getCamera: async () => last.current,
    pointForCoordinate: (at) => new Promise((res, rej) => {
      const n = ++count.current;
      asks.current.set(n, res);
      setTimeout(() => { if (asks.current.delete(n)) rej(new Error('El mapa no contestó')); }, 1500);
      send({ t: 'punto', n, lat: at.latitude, lng: at.longitude });
    }),
    flyTo: (at, abajo = 0) => send({ t: 'volar', lat: at.latitude, lng: at.longitude, abajo }),
  }), []);

  // Cada dato se manda solo cuando cambia de verdad.
  const flat = (l: LL[]) => l.map((q) => [q.longitude, q.latitude]);
  const pinsKey = JSON.stringify(pins);
  const zonesKey = JSON.stringify((zones ?? []).map(flat));
  const lineKey = JSON.stringify(flat(line ?? []));
  const meKey = JSON.stringify(me ? [me.longitude, me.latitude] : null);
  useEffect(() => { if (ready) send({ t: 'pines', lista: JSON.parse(pinsKey) }); }, [ready, pinsKey]);
  useEffect(() => { if (ready) send({ t: 'zonas', lista: JSON.parse(zonesKey) }); }, [ready, zonesKey]);
  useEffect(() => { if (ready) send({ t: 'linea', puntos: JSON.parse(lineKey) }); }, [ready, lineKey]);
  useEffect(() => { if (ready) send({ t: 'yo', lugar: JSON.parse(meKey) }); }, [ready, meKey]);
  useEffect(() => { if (ready) send({ t: 'abajo', px: bottom }); }, [ready, bottom]);

  return (
    <View style={{ flex: 1, backgroundColor: MAP_BG }}>
      <WebFrame ref={frame} uri={PAGE} onOrder={onOrder} onGone={fail} />
      {ready ? null : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: MAP_BG, alignItems: 'center', justifyContent: 'center' }]}>
          <Spinner color="#62F0B6" accessibilityLabel="Cargando el mapa" />
        </View>
      )}
    </View>
  );
}

// Un círculo de `radius` metros, como contorno para la zona x2.
export function circleRing(lat: number, lng: number, radius: number): LL[] {
  const dLat = radius / 111320;
  const dLng = dLat / Math.cos((lat * Math.PI) / 180);
  return Array.from({ length: 41 }, (_, i) => {
    const a = (i / 40) * 2 * Math.PI;
    return { latitude: lat + dLat * Math.sin(a), longitude: lng + dLng * Math.cos(a) };
  });
}
