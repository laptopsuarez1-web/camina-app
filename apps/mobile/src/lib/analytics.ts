import { AppState, Platform } from 'react-native';
import * as Application from 'expo-application';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';

// Medición de uso: qué pantalla abre la persona y a qué local toca (ficha o pin del mapa).
// No guarda ubicación ni lo que se escribe. Se junta en el teléfono y sale en lotes por log_app_events
// (migración 0171). Si falla (sin internet, error de la base), se descarta: la medición nunca molesta a la app.
// Solo el equipo de Camina lo ve, con app_usage_summary y app_business_taps.

export type BusinessSource = 'lista' | 'mapa' | 'inicio' | 'insignia' | 'canje' | 'otra_pantalla';

type AppEvent =
  | { e: 'screen_view'; s: string; t: string }
  | { e: 'business_open'; b: string; src: BusinessSource; t: string }
  | { e: 'map_pin_tap'; b: string; t: string };

/** Envía apenas se juntan estos eventos, sin esperar al reloj. */
export const FLUSH_AT = 20;
/** Cada cuánto se envía lo juntado si no se llegó a FLUSH_AT. */
export const FLUSH_EVERY_MS = 15_000;
/** Lo máximo que se guarda en memoria esperando envío (sin internet, por ejemplo); lo más viejo se descarta. */
export const MAX_QUEUED = 100;

let queue: AppEvent[] = [];
let lastScreen: string | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let sending = false;
let appStateHooked = false;

function signedIn() {
  return !!useAuthStore.getState().session;
}

function push(ev: AppEvent) {
  if (!signedIn()) return;
  queue.push(ev);
  if (queue.length > MAX_QUEUED) queue = queue.slice(queue.length - MAX_QUEUED);
  hookAppState();
  if (queue.length >= FLUSH_AT) void flushEvents();
  else if (!timer) timer = setTimeout(() => void flushEvents(), FLUSH_EVERY_MS);
}

/** Nombre estable de la pantalla a partir de los segmentos de Expo Router: sin grupos «(tabs)» y sin ids. */
export function screenName(segments: readonly string[]): string {
  const parts = segments.filter((s) => !(s.startsWith('(') && s.endsWith(')')));
  const name = parts.map((s) => (s.startsWith('[') ? 'detalle' : s)).join('/');
  return (name || 'inicio').slice(0, 60);
}

/** Pantalla abierta. Si es la misma que la anterior (por ejemplo, un re-render) no se cuenta de nuevo, salvo con force
 * (la app volvió de segundo plano: es una visita nueva a esa pantalla). */
export function trackScreen(screen: string, force = false) {
  if (!screen || (!force && screen === lastScreen)) return;
  lastScreen = screen;
  push({ e: 'screen_view', s: screen, t: new Date().toISOString() });
}

/** Se abrió la ficha de un local. */
export function trackBusinessOpen(businessId: string, source: BusinessSource) {
  if (!businessId) return;
  push({ e: 'business_open', b: businessId, src: source, t: new Date().toISOString() });
}

/** Se tocó el pin de un local en el mapa. */
export function trackMapPin(businessId: string) {
  if (!businessId) return;
  push({ e: 'map_pin_tap', b: businessId, t: new Date().toISOString() });
}

/** Envía lo juntado. Se llama sola; exportada para las pruebas y para cuando la app pasa a segundo plano. */
export async function flushEvents(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (sending || queue.length === 0) return;
  if (!signedIn()) {
    queue = [];
    return;
  }
  const batch = queue.slice(0, 50);
  queue = queue.slice(batch.length);
  sending = true;
  try {
    await supabase.rpc('log_app_events', {
      p_events: batch,
      p_app_version: Application.nativeApplicationVersion ?? null,
      p_platform: Platform.OS,
    });
  } catch {
    // Sin red o error: se descarta el lote.
  } finally {
    sending = false;
  }
  if (queue.length > 0 && !timer) timer = setTimeout(() => void flushEvents(), FLUSH_EVERY_MS);
}

function hookAppState() {
  if (appStateHooked) return;
  appStateHooked = true;
  AppState.addEventListener('change', (state) => {
    if (state !== 'active') void flushEvents();
  });
}

/** Solo para pruebas. */
export function __resetAnalytics() {
  if (timer) clearTimeout(timer);
  queue = [];
  lastScreen = null;
  timer = null;
  sending = false;
}

/** Solo para pruebas. */
export function __queued() {
  return queue.slice();
}
