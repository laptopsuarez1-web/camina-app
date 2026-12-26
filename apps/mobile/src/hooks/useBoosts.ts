// Pasos dobles (x2): lugares (shoppings, malls...) donde, dentro de la zona y entre las fechas, cada 1.000 pasos dan
// 1 Punto extra (con un tope por persona). Lo crea el equipo de Camina desde el admin (migración 0133).
// Sin ubicación "siempre": se mira la ubicación al tocar Empezar, cada vez que la app vuelve a abrirse y al tocar Terminar.
// Los pasos se leen de la fuente real del teléfono (Salud / Health Connect / contador) entre Empezar y la última vez adentro.
// En las fiestas Summer (migración 0180) basta un toque al llegar: cuenta hasta que termina, sin volver a verificar.
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Pedometer } from 'expo-sensors';
import * as Notifications from 'expo-notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { readHealthKitSteps, readHealthConnectSteps } from '@/lib/health-steps';
import { readSensorDaySteps } from '@/lib/sensor-steps';
import { boliviaDay } from '@/lib/bolivia';
import { requestLocationPermission } from '@/lib/location-permission';
import { boliviaTime } from '@/lib/promo';
import { boostUntil, sensorSince, SENSOR_AFTER_NIGHT_MS, type SensorBase } from '@/lib/boost-sensor';
import { isSummerBoost } from '@/lib/summer';

export interface BoostPlace {
  id: string;
  name: string;
  address: string | null;
  logo_url: string | null;
  cover_url: string | null;
  lat: number;
  lng: number;
  radius_m: number;
  starts_at: string;
  ends_at: string;
  max_points: number;
  steps_per_point: number;
  my_points: number;
  // Forma exacta del lugar (esquinas [lat, lng], 0173). Sin forma = círculo de radius_m.
  area?: [number, number][] | null;
}

export interface BoostSession {
  id: string;
  place_id: string;
  started_at: string;
  last_inside_at: string;
  ended_at: string | null;
  steps: number;
  points: number;
  place_points?: number;
  // Revisiones de ubicación de la sesión (la primera es al Empezar).
  checks?: { at: string; inside: boolean }[];
}

// Misma tolerancia del GPS que el servidor: boost_gps_slack_m (círculo) y boost_area_slack_m (forma exacta).
export const BOOST_GPS_SLACK_M = 40;
export const BOOST_AREA_SLACK_M = 15;

export function isBoostLive(p: Pick<BoostPlace, 'starts_at' | 'ends_at'>, now = Date.now()) {
  return new Date(p.starts_at).getTime() <= now && new Date(p.ends_at).getTime() > now;
}

function metersBetween(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(toRad(lat2 - lat1) / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(toRad(lng2 - lng1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Metros hasta el borde de la forma (0 si está adentro). Igual que boost_zone_distance del servidor.
export function metersToArea(area: [number, number][], lat: number, lng: number) {
  const kx = 111320 * Math.cos((lat * Math.PI) / 180);
  const ky = 111320;
  let inside = false;
  let best = Infinity;
  for (let i = 0; i < area.length; i++) {
    const a = area[i];
    const b = area[(i + 1) % area.length];
    const xi = (a[1] - lng) * kx, yi = (a[0] - lat) * ky;
    const xj = (b[1] - lng) * kx, yj = (b[0] - lat) * ky;
    if (yi > 0 !== yj > 0 && xi + ((0 - yi) * (xj - xi)) / (yj - yi) > 0) inside = !inside;
    const dx = xj - xi, dy = yj - yi;
    const t = dx === 0 && dy === 0 ? 0 : Math.max(0, Math.min(1, -(xi * dx + yi * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(xi + t * dx, yi + t * dy));
  }
  return inside ? 0 : best;
}

export function insideZone(p: Pick<BoostPlace, 'lat' | 'lng' | 'radius_m' | 'area'>, pos: { latitude: number; longitude: number } | null) {
  if (!pos) return false;
  if (p.area && p.area.length >= 3) return metersToArea(p.area, pos.latitude, pos.longitude) <= BOOST_AREA_SLACK_M;
  return metersBetween(p.lat, p.lng, pos.latitude, pos.longitude) <= p.radius_m + BOOST_GPS_SLACK_M;
}

// Un mismo lugar puede repetirse varios días seguidos (una fila por día, así el tope es por día). En las listas y el
// mapa se muestra una sola vez: el de hoy si está activo, si no el próximo.
export function onePerPlace<T extends Pick<BoostPlace, 'name' | 'starts_at' | 'ends_at'>>(places: T[], now = Date.now()) {
  const best = new Map<string, T>();
  for (const p of places) {
    const cur = best.get(p.name);
    if (!cur) { best.set(p.name, p); continue; }
    const pLive = isBoostLive(p, now), cLive = isBoostLive(cur, now);
    if ((pLive && !cLive) || (pLive === cLive && new Date(p.starts_at).getTime() < new Date(cur.starts_at).getTime())) best.set(p.name, p);
  }
  return places.filter((p) => best.get(p.name) === p);
}

// Los Pasos dobles se muestran solo el día que toca y un día antes: hoy y mañana (máximo 2 tarjetas). Los de más adelante
// no aparecen todavía, así Inicio, Eventos y el mapa no se llenan de tarjetas. Uno que pasa la medianoche (una fiesta)
// se sigue mostrando hasta que termina.
export function todaysBoosts<T extends Pick<BoostPlace, 'starts_at' | 'ends_at'>>(places: T[], now = Date.now()) {
  const days = new Set([boliviaDay(new Date(now)), boliviaDay(new Date(now + 86400000))]);
  return places.filter((p) => isBoostLive(p, now) || days.has(boliviaDay(new Date(p.starts_at))));
}

export function useBoostPlaces() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['boost-places', userId],
    enabled: !!userId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<BoostPlace[]> => {
      const { data, error } = await supabase.rpc('boost_places_for_me');
      // Si la base todavía no tiene la función (app nueva con base vieja), el mapa sigue sin lugares x2.
      if (error) return [];
      return (data ?? []) as BoostPlace[];
    },
  });
}

export function useOpenBoost() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['boost-open', userId],
    enabled: !!userId,
    queryFn: async (): Promise<BoostSession | null> => {
      const { data, error } = await supabase
        .from('boost_sessions')
        .select('id, place_id, started_at, last_inside_at, ended_at, steps, points')
        .eq('user_id', userId!)
        .is('ended_at', null)
        .maybeSingle();
      if (error) return null;
      return (data as BoostSession | null) ?? null;
    },
  });
}

// Ubicación de este momento (solo con permiso "mientras se usa"). null si no hay permiso o no se pudo.
export type BoostPos = { latitude: number; longitude: number; mocked: boolean };
export async function currentPosition(ask: boolean): Promise<BoostPos | null> {
  try {
    let { status } = await Location.getForegroundPermissionsAsync();
    if (status !== 'granted' && ask) status = (await requestLocationPermission()).status;
    if (status !== 'granted') return null;
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise<null>((r) => setTimeout(() => r(null), 8000)),
    ]);
    const p = pos ?? (await Location.getLastKnownPositionAsync({ maxAge: 2 * 60_000 }));
    // Solo Android marca la ubicación simulada; en iPhone no viene la marca.
    return p ? { latitude: p.coords.latitude, longitude: p.coords.longitude, mocked: (p as { mocked?: boolean }).mocked === true } : null;
  } catch {
    return null;
  }
}

// En Android sin Health Connect el contador del teléfono solo da el total del día: se guarda cuánto marcaba al Empezar.
const baseKey = (sessionId: string) => `camina_boost_base_${sessionId}`;

async function sensorBaseline(sessionId: string) {
  if (Platform.OS !== 'android') return;
  // Tocar en otra disco de la misma fiesta sigue la misma sesión: no se pierde desde dónde se contaba.
  if (await AsyncStorage.getItem(baseKey(sessionId)).catch(() => null)) return;
  const now = await readSensorDaySteps(new Date()).catch(() => null);
  if (now != null) await AsyncStorage.setItem(baseKey(sessionId), JSON.stringify({ day: boliviaDay(), steps: now })).catch(() => {});
}

// Pasos reales entre dos momentos (sin los cargados a mano).
export async function readStepsBetween(sessionId: string, start: Date, end: Date, sensorGraceMs = 60_000): Promise<number> {
  if (end.getTime() <= start.getTime()) return 0;
  if (Platform.OS === 'ios') {
    const health = await readHealthKitSteps(start, end).catch(() => 0);
    const sensor = await Pedometer.getStepCountAsync(start, end).then((r) => r.steps).catch(() => 0);
    return Math.max(health, sensor);
  }
  if (Platform.OS === 'android') {
    const health = await readHealthConnectSteps(start, end).catch(() => 0);
    let sensor = 0;
    // El contador solo sirve si la sesión sigue en el mismo día y "hasta" es ahora (no se puede mirar hacia atrás).
    if (Date.now() - end.getTime() < sensorGraceMs) {
      const raw = await AsyncStorage.getItem(baseKey(sessionId)).catch(() => null);
      const base = raw ? (JSON.parse(raw) as SensorBase) : null;
      const now = base ? await readSensorDaySteps(new Date()).catch(() => null) : null;
      if (base && now != null) {
        // Pasó la medianoche con Camina cerrada: lo que el contador anotó ese día hasta las 12 también vale.
        if (base.day !== boliviaDay()) {
          const thatDay = await readSensorDaySteps(new Date(`${base.day}T12:00:00-04:00`)).catch(() => null);
          base.last = Math.max(base.last ?? base.steps, thatDay ?? 0);
        }
        const r = sensorSince(base, boliviaDay(), now);
        sensor = r.steps;
        await AsyncStorage.setItem(baseKey(sessionId), JSON.stringify(r.base)).catch(() => {});
      }
    }
    return Math.max(health, sensor);
  }
  return 0;
}

// Avisos del propio teléfono mientras hay una sesión abierta: a los 30 min «¿Sigues en X?» (abrir Camina ya confirma) y,
// si no confirma, a los 65 min el aviso de que se cerró. Cada revisión los reemplaza; al terminar se cancelan.
// En una fiesta no se pide confirmar nada: un solo aviso a la mañana siguiente (11:00) para sumar lo de la noche.
const NOTICE_PREFIX = 'camina-boost-';
export async function cancelBoostNotices() {
  if (Platform.OS === 'web') return;
  try {
    for (const n of await Notifications.getAllScheduledNotificationsAsync()) {
      if (n.identifier.startsWith(NOTICE_PREFIX)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    }
  } catch {}
}
export async function scheduleBoostNotices(place: Pick<BoostPlace, 'name' | 'address' | 'ends_at'>, lastCheck: Date) {
  if (Platform.OS === 'web') return;
  try {
    await cancelBoostNotices();
    if ((await Notifications.getPermissionsAsync()).status !== 'granted') return;
    const ends = new Date(place.ends_at).getTime();
    const items = isSummerBoost(place) ? [
      { id: 'night', at: ends + 5 * 3600_000, title: 'Suma tus pasos de anoche', body: `Abre Camina y agregamos tus pasos dobles de ${place.name}.` },
    ] : [
      { id: 'ping', at: lastCheck.getTime() + 30 * 60_000, title: `¿Sigues en ${place.name}?`, body: 'Abre Camina para confirmar y seguir sumando doble.' },
      { id: 'close', at: lastCheck.getTime() + 65 * 60_000, title: 'Cerramos tus pasos dobles', body: `Como no confirmaste, contamos hasta tu última revisión en la zona (${boliviaTime(lastCheck.toISOString())}).` },
    ];
    for (const it of items) {
      if (it.at <= Date.now() + 5000 || (it.id !== 'night' && it.at > ends + 65 * 60_000)) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: NOTICE_PREFIX + it.id,
        content: { title: it.title, body: it.body, data: { type: 'boost' } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(it.at), channelId: 'default' },
      });
    }
  } catch {}
}

export type StartResult = { ok: true; session: BoostSession } | { ok: false; reason: string; distance_m?: number };

export function useStartBoost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (place: BoostPlace): Promise<StartResult> => {
      const pos = await currentPosition(true);
      if (!pos) return { ok: false, reason: 'sin_ubicacion' };
      const { data, error } = await supabase.rpc('boost_start', { p_place: place.id, p_lat: pos.latitude, p_lng: pos.longitude, p_mocked: pos.mocked });
      if (error) throw error;
      const res = data as StartResult;
      if (res.ok) {
        await sensorBaseline(res.session.id);
        scheduleBoostNotices(place, new Date(res.session.last_inside_at));
      }
      return res;
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['boost-open'] });
      qc.invalidateQueries({ queryKey: ['boost-places'] });
    },
  });
}

// Suma los pasos hechos adentro. Si ya no está adentro (o end), el servidor cierra la sesión.
export async function syncBoost(session: BoostSession, place: BoostPlace, end: boolean) {
  const pos = await currentPosition(false);
  const inside = insideZone(place, pos) && Date.now() < new Date(place.ends_at).getTime();
  const night = isSummerBoost(place);
  const until = boostUntil(night, inside, place.ends_at, session.last_inside_at, Date.now());
  const steps = await readStepsBetween(session.id, new Date(session.started_at), until, night ? SENSOR_AFTER_NIGHT_MS : undefined);
  const { data, error } = await supabase.rpc('boost_update', {
    p_session: session.id,
    p_lat: pos?.latitude ?? null,
    p_lng: pos?.longitude ?? null,
    p_steps: steps,
    p_end: end,
    p_mocked: pos?.mocked ?? false,
  });
  if (error) throw error;
  const res = data as { inside: boolean; flag?: string | null; session: BoostSession };
  if (res.session.ended_at) {
    AsyncStorage.removeItem(baseKey(session.id)).catch(() => {});
    cancelBoostNotices();
  } else {
    scheduleBoostNotices(place, new Date(res.session.last_inside_at));
  }
  return res;
}

export function useSyncBoost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ session, place, end }: { session: BoostSession; place: BoostPlace; end: boolean }) => syncBoost(session, place, end),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['boost-open'] });
      qc.invalidateQueries({ queryKey: ['boost-places'] });
      qc.invalidateQueries({ queryKey: ['points-balance'] });
      qc.invalidateQueries({ queryKey: ['points-ledger'] });
      qc.invalidateQueries({ queryKey: ['movimientos'] });
    },
  });
}

// Cada vez que la app vuelve a primer plano (y al abrirla) con una sesión abierta: suma lo caminado adentro.
export function useBoostAutoSync() {
  const { data: session } = useOpenBoost();
  const { data: places } = useBoostPlaces();
  const sync = useSyncBoost();
  const busy = useRef(false);
  const latest = useRef({ session, places, sync });
  useEffect(() => {
    latest.current = { session, places, sync };
  });
  useEffect(() => {
    const run = () => {
      const { session: s, places: ps, sync: m } = latest.current;
      const place = s && ps?.find((p) => p.id === s.place_id);
      if (!s || !place || busy.current) return;
      busy.current = true;
      m.mutateAsync({ session: s, place, end: false }).catch(() => {}).finally(() => { busy.current = false; });
    };
    const t = setTimeout(run, 1500);
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') run(); });
    // Con la app abierta se revisa sola cada 5 minutos (en segundo plano no se mira la ubicación).
    const iv = setInterval(() => { if (AppState.currentState === 'active') run(); }, 5 * 60_000);
    return () => { clearTimeout(t); clearInterval(iv); sub.remove(); };
  }, [session?.id, places?.length]);
}
