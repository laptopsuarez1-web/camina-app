// Pasos dobles como evento del día: misma familia de tarjetas que la Ruta del mes.
// - BoostEventCard: tarjeta grande en Eventos (mismo tamaño que la de la Ruta).
// - BoostHomeCard: tarjeta corta en Inicio (misma altura que la de la Ruta). Aparece desde 2 días antes y el mismo día.
// Con la sesión abierta las dos muestran los pasos hechos adentro, los Puntos extra y la última revisión de ubicación.
import { boliviaDay } from '@/lib/bolivia';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { heavy } from '@/components/ruta/heavy';
import { Coin } from '@/components/ui/Coin';
import { BoostZoneMap } from './BoostZoneMap';
import { boliviaDate, boliviaTime, MONTHS } from '@/lib/promo';
import { isBoostLive, type BoostPlace, type BoostSession } from '@/hooks/useBoosts';
import { isSummerBoost, partyHour } from '@/lib/summer';

const MINT = '#62F0B6';
const INK = '#14093a';
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function weekday(iso: string) {
  return DAYS[new Date(new Date(iso).getTime() - 4 * 3600000).getUTCDay()];
}
function sameBoliviaDay(a: number, b: number) {
  const d = (t: number) => new Date(t - 4 * 3600000).toISOString().slice(0, 10);
  return d(a) === d(b);
}

// Hora de un lugar x2. En las fiestas Summer, «12 AM» y «6 AM».
type Timed = Pick<BoostPlace, 'address' | 'starts_at' | 'ends_at'>;
export const boostStart = (p: Timed) => (isSummerBoost(p) ? partyHour(p.starts_at) : boliviaTime(p.starts_at));
export const boostEnd = (p: Timed) => (isSummerBoost(p) ? partyHour(p.ends_at) : boliviaTime(p.ends_at));

// Las fiestas: "Esta noche, de 12 AM a 6 AM".
// "Hoy, de 8:00 a 12:00" · "Mañana, de 8:00 a 12:00" · "Sábado 20 dic, de 8:00 a 12:00"
export function boostWhen(p: Timed, now = Date.now()) {
  const s = new Date(p.starts_at).getTime();
  const hours = `de ${boostStart(p)} a ${boostEnd(p)}`;
  if (isSummerBoost(p) && isBoostLive(p, now)) return `Ahora, ${hours}`;
  if (isSummerBoost(p) && sameBoliviaDay(s, now)) return `Esta noche, ${hours}`;
  if (sameBoliviaDay(s, now)) return `Hoy, ${hours}`;
  if (sameBoliviaDay(s, now + 86400000)) return `Mañana, ${hours}`;
  const d = boliviaDate(p.starts_at);
  return `${cap(weekday(p.starts_at))} ${d.day} ${MONTHS[d.month]}, ${hours}`;
}

// "hace 1 min" para la última revisión de ubicación.
export function agoLabel(iso: string, now = Date.now()) {
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'recién' : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h`;
}

// Insignia de Pasos dobles: aro menta que se llena con los Puntos extra ganados (de su tope) y "x2" al centro.
export function BoostRing({ size = 80, progress = 0, active = false }: { size?: number; progress?: number; active?: boolean }) {
  const r = 100;
  const C = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));
  return (
    <View accessible accessibilityLabel="Pasos dobles" style={{ width: size, height: size, borderRadius: size / 2, shadowColor: MINT, shadowOpacity: active ? 0.55 : 0, shadowRadius: size / 7, shadowOffset: { width: 0, height: 0 } }}>
      <Svg width={size} height={size} viewBox="0 0 240 240">
        <Defs>
          <RadialGradient id="bx" cx="0.3" cy="0.25" r="0.9">
            <Stop offset="0" stopColor="#3B2577" />
            <Stop offset="1" stopColor="#200A52" />
          </RadialGradient>
        </Defs>
        <Circle cx={120} cy={120} r={88} fill="url(#bx)" />
        <Circle cx={120} cy={120} r={r} fill="none" stroke="#3a2d63" strokeWidth={16} />
        {p > 0 ? (
          <Circle cx={120} cy={120} r={r} fill="none" stroke={MINT} strokeWidth={16} strokeLinecap="round" strokeDasharray={`${C * p} ${C}`} rotation={-90} origin="120, 120" />
        ) : null}
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text allowFontScaling={false} style={{ ...heavy(), fontSize: size * 0.34, lineHeight: size * 0.42, color: MINT }}>x2</Text>
      </View>
    </View>
  );
}

// Hora actual que se refresca cada 30 s (para «revisado hace 1 min», «hoy» y «mañana»).
export function useNow(given?: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (given != null) return;
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, [given]);
  return given ?? now;
}

function LiveDot() {
  return <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: MINT }} />;
}

type Props = { place: BoostPlace; session: BoostSession | null; onOpen: () => void; onStart: () => void; now?: number };

export function BoostEventCard({ place, session, width, onOpen, onStart, now: nowProp }: Props & { width: number }) {
  const now = useNow(nowProp);
  const height = Math.round(width * 1.25);
  const live = isBoostLive(place, now);
  const mine = session && session.place_id === place.id && !session.ended_at ? session : null;
  const earned = Math.max(place.my_points, mine?.points ?? 0);
  const full = earned >= place.max_points;
  const tomorrow = !live && sameBoliviaDay(new Date(place.starts_at).getTime(), now + 86400000);
  const perK = place.steps_per_point.toLocaleString('es-BO');
  return (
    <Press accessibilityRole="button" accessibilityLabel={`Pasos dobles en ${place.name}. ${boostWhen(place, now)}`} onPress={onOpen} haptic="light"
      style={{ width, height, borderRadius: 30, overflow: 'hidden', backgroundColor: '#1a1330', borderWidth: mine ? 2 : 1, borderColor: mine ? MINT : 'rgba(255,255,255,0.1)' }}>
      <BoostZoneMap place={place} padBottom={height * 0.57} pinSize={44} />
      <LinearGradient pointerEvents="none" colors={['rgba(22,17,31,0.05)', 'rgba(22,17,31,0.25)', 'rgba(32,10,82,0.94)', '#200A52']} locations={[0, 0.35, 0.62, 1]} style={{ position: 'absolute', inset: 0 }} />
      <View style={{ position: 'absolute', left: 16, top: 16, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: MINT }}>
        {mine ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: INK }} /> : null}
        <Text style={{ color: INK, fontWeight: '800', fontSize: 11.5, letterSpacing: 1 }}>{mine ? 'x2 ACTIVO' : live ? 'HOY · PASOS DOBLES' : tomorrow ? 'MAÑANA · PASOS DOBLES' : 'PASOS DOBLES'}</Text>
      </View>
      {!mine ? (
        <View style={{ position: 'absolute', right: 16, top: 16, maxWidth: width * 0.46, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, backgroundColor: 'rgba(26,20,38,0.88)', borderWidth: 1, borderColor: 'rgba(98,240,182,0.5)' }}>
          <Text style={{ color: MINT, fontWeight: '800', fontSize: 9.5, letterSpacing: 1 }}>{live ? 'HASTA LAS' : cap(weekday(place.starts_at)).toUpperCase()}</Text>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12.5 }} numberOfLines={1}>
            {live ? boostEnd(place) : `${boostStart(place)} a ${boostEnd(place)}`}
          </Text>
        </View>
      ) : null}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 80, alignItems: 'center', paddingHorizontal: 16 }}>
        <BoostRing size={80} progress={earned / place.max_points} active={!!mine} />
        <Text style={{ ...heavy(), fontSize: 22, color: '#fff', marginTop: 12, textAlign: 'center' }}>
          PASOS DOBLES EN{'\n'}<Text style={{ ...heavy(), fontSize: 22, color: MINT }}>{place.name.toUpperCase()}</Text>
        </Text>
        {mine ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{mine.steps.toLocaleString('es-BO')} {isSummerBoost(place) ? 'pasos' : 'pasos adentro'}</Text>
              <Text style={{ color: '#C4B8E8', fontSize: 14 }}>·</Text>
              <Coin size={16} />
              <Text style={{ color: MINT, fontSize: 14, fontWeight: '800' }}>+{earned} de {place.max_points}</Text>
            </View>
            <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: 'rgba(98,240,182,0.12)' }}>
              <LiveDot />
              <Text style={{ color: MINT, fontSize: 12, fontWeight: '800' }}>{isSummerBoost(place) ? `Cuenta hasta las ${boostEnd(place)}` : `Estás en la zona · revisado ${agoLabel(mine.last_inside_at, now)}`}</Text>
            </View>
          </>
        ) : (
          <>
            <Text style={{ color: '#C4B8E8', fontSize: 13, marginTop: 6, textAlign: 'center' }}>{boostWhen(place, now)}</Text>
            <Text style={{ color: MINT, fontSize: 12, fontWeight: '700', marginTop: 4, textAlign: 'center' }}>
              {full ? `Ya ganaste tus ${place.max_points} Puntos extra aquí` : isSummerBoost(place) ? `Actívalo al llegar y cuenta toda la noche, hasta ${place.max_points} Puntos extra` : `Cada ${perK} pasos en la zona: 1 Punto extra, hasta ${place.max_points}`}
            </Text>
          </>
        )}
      </View>
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 16, flexDirection: 'row', gap: 10 }}>
        <Press accessibilityRole="button" onPress={mine || !live || full ? onOpen : onStart} haptic="light"
          style={{ flex: 1, borderRadius: 16, paddingVertical: 14, alignItems: 'center', backgroundColor: MINT }}>
          <Text style={{ color: INK, fontWeight: '800', fontSize: 15 }}>{mine ? 'Ver mis pasos dobles' : live && !full ? 'Sumar doble' : 'Ver detalles'}</Text>
        </Press>
        {!mine && live && !full ? (
          <Press accessibilityRole="button" onPress={onOpen} style={{ width: 120, borderRadius: 16, paddingVertical: 14, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)' }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>Ver detalles</Text>
          </Press>
        ) : null}
      </View>
    </Press>
  );
}

export function BoostHomeCard({ place, session, onOpen, onStart, now: nowProp }: Props) {
  const now = useNow(nowProp);
  const live = isBoostLive(place, now);
  const mine = session && session.place_id === place.id && !session.ended_at ? session : null;
  const earned = Math.max(place.my_points, mine?.points ?? 0);
  const full = earned >= place.max_points;
  const tomorrow = !live && sameBoliviaDay(new Date(place.starts_at).getTime(), now + 86400000);
  return (
    <Press accessibilityRole="button" accessibilityLabel={`Pasos dobles en ${place.name}`} onPress={onOpen} haptic="light"
      className="mx-5 mb-4" style={{ height: 176, borderRadius: 26, overflow: 'hidden', borderWidth: mine ? 2 : 1, borderColor: mine ? MINT : 'rgba(98,240,182,0.28)', backgroundColor: '#17112a' }}>
      <BoostZoneMap place={place} padBottom={98} pinSize={30} zoom={15} />
      <LinearGradient pointerEvents="none" colors={['rgba(32,10,82,0.05)', 'rgba(32,10,82,0.55)', '#200A52']} locations={[0, 0.45, 0.72]} style={{ position: 'absolute', inset: 0 }} />
      <View style={{ position: 'absolute', left: 12, top: 10, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: MINT }}>
        {mine ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: INK }} /> : null}
        <Text style={{ color: INK, fontWeight: '800', fontSize: 10.5, letterSpacing: 1 }}>{mine ? 'x2 ACTIVO' : live ? 'HOY · PASOS DOBLES' : tomorrow ? 'MAÑANA · PASOS DOBLES' : 'PASOS DOBLES'}</Text>
      </View>
      <View className="flex-row items-center" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, gap: 12 }}>
        <BoostRing size={54} progress={earned / place.max_points} active={!!mine} />
        <View className="flex-1">
          <Text style={{ ...heavy(), color: '#fff', fontSize: 16, lineHeight: 19 }} numberOfLines={1}>{place.name.toUpperCase()}</Text>
          {mine ? (
            <>
              <Text style={{ color: '#fff', fontSize: 12.5, lineHeight: 16, marginTop: 2, fontWeight: '700' }}>{mine.steps.toLocaleString('es-BO')} pasos · <Text style={{ color: MINT, fontWeight: '800' }}>+{earned} de {place.max_points}</Text></Text>
              <Text style={{ color: '#C4B8E8', fontSize: 11.5, lineHeight: 15, marginTop: 1 }} numberOfLines={1}>{isSummerBoost(place) ? `Cuenta hasta las ${boostEnd(place)}` : `En la zona · revisado ${agoLabel(mine.last_inside_at, now)}`}</Text>
            </>
          ) : (
            <Text style={{ color: '#C4B8E8', fontSize: 12.5, lineHeight: 16, marginTop: 2 }} numberOfLines={2}>
              {full ? `Ya ganaste tus ${place.max_points} Puntos extra` : `${boostWhen(place, now)} · tus pasos valen doble`}
            </Text>
          )}
        </View>
        <Press accessibilityRole="button" onPress={mine || !live || full ? onOpen : onStart} haptic="light" hitSlop={6}
          style={{ paddingHorizontal: 13, paddingVertical: 9, borderRadius: 14, backgroundColor: MINT }}>
          <Text style={{ color: INK, fontWeight: '800', fontSize: 13 }}>{mine ? 'Ver' : live && !full ? 'Sumar doble' : 'Ver'}</Text>
        </Press>
      </View>
    </Press>
  );
}

// Qué lugar mostrar en Inicio: el que tiene la sesión abierta, si no el que está activo ahora, si no el que empieza en 2 días.
export function pickHomeBoost(places: BoostPlace[] | undefined, session: BoostSession | null | undefined, now = Date.now()) {
  if (!places?.length) return null;
  const open = session && !session.ended_at ? places.find((p) => p.id === session.place_id) : undefined;
  if (open) return open;
  const live = places.find((p) => isBoostLive(p, now) && p.my_points < p.max_points);
  if (live) return live;
  // Si todavía no empieza: el de hoy o el de mañana (se ve un día antes). Dos días antes no.
  const soon = (p: BoostPlace) => { const d = boliviaDay(new Date(p.starts_at)); return new Date(p.starts_at).getTime() > now && (d === boliviaDay(new Date(now)) || d === boliviaDay(new Date(now + 86400000))); };
  return places.find(soon) ?? null;
}
