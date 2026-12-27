// Ficha de Pasos dobles (x2): la zona en el mapa, cuándo es, cuánto se puede ganar y cómo funciona, con un solo botón.
// Con la sesión abierta: pasos hechos en la zona, Puntos extra y las revisiones de ubicación. Se termina sola al salir.
import { useState } from 'react';
import { View, ScrollView, Alert } from 'react-native';
import { LocalImage } from '@/components/ui/LocalImage';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { Image as CachedImage } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Spinner } from '@/components/ui/Spinner';
import { Footprints, Calendar, MapPin, X, ShieldCheck, Bell, Check } from '@/components/icons';
import { colors } from '@/theme/tokens';
import { boliviaTime } from '@/lib/promo';
import { friendlyServerError } from '@/lib/errors';
import { isSummerBoost, sameNight, sessionAt } from '@/lib/summer';
import { celebrate } from '@/store/useCelebrationStore';
import { heavy } from '@/components/ruta/heavy';
import { isBoostLive, useBoostPlaces, useOpenBoost, useStartBoost, useSyncBoost, type BoostPlace } from '@/hooks/useBoosts';
import { BoostZoneMap } from './BoostZoneMap';
import { BoostRing, agoLabel, boostEnd, boostStart, boostWhen, useNow } from './BoostCards';
import { BoostLocationSheet } from './BoostLocationSheet';

const COIN = require('@/../assets/camina-coin.png');
const MINT = colors.mint;

export function BoostSheet({ place, onClose, now: nowProp }: { place: BoostPlace; onClose: () => void; onShowOnMap?: () => void; now?: number }) {
  const now = useNow(nowProp);
  const insets = useSafeAreaInsets();
  const { data: session } = useOpenBoost();
  const { data: places } = useBoostPlaces();
  const open = sessionAt(place, session, places);
  const venues = (places ?? []).filter((p) => sameNight(p, place)).length;
  const start = useStartBoost();
  const sync = useSyncBoost();
  const [note, setNote] = useState<string | null>(null);
  const [askLocation, setAskLocation] = useState(false);
  const live = isBoostLive(place, now);
  const night = isSummerBoost(place);
  const mine = open && open.place_id === place.id && !open.ended_at ? open : null;
  const earned = mine ? Math.max(place.my_points, mine.place_points ?? 0, mine.points) : place.my_points;
  const full = earned >= place.max_points;
  const perK = place.steps_per_point.toLocaleString('es-BO');
  const toNext = mine ? place.steps_per_point - (mine.steps % place.steps_per_point) : 0;

  async function onStart() {
    setNote(null);
    // Antes de la ventana del sistema, explicamos para qué es la ubicación.
    const { status } = await Location.getForegroundPermissionsAsync().catch(() => ({ status: 'undetermined' as const }));
    if (status !== 'granted') {
      setAskLocation(true);
      return;
    }
    await doStart();
  }

  async function doStart() {
    try {
      const res = await start.mutateAsync(place);
      if (res.ok) {
        celebrate({ kind: 'toast', icon: 'check', title: '¡Pasos dobles activados!', body: night ? `Guarda el celular y disfruta: cuenta hasta las ${boostEnd(place)}.` : 'Camina con el celular en el bolsillo. Se termina solo al salir de la zona.' });
        return;
      }
      const msg: Record<string, string> = {
        lejos: res.distance_m != null ? `Estás a ${res.distance_m.toLocaleString('es-BO')} m de la zona. Acércate y vuelve a tocar.` : 'Acércate a la zona y vuelve a tocar.',
        sin_ubicacion: 'Necesitamos tu ubicación para ver si estás en la zona. Actívala para Camina en Ajustes.',
        gps_falso: 'Tu ubicación no parece real. Apaga las apps que cambian el GPS e intenta de nuevo.',
        tope: `Ya ganaste los ${place.max_points} Puntos extra de este lugar.`,
        no_empezo: `Empieza ${boostWhen(place, now).replace(/^./, (c) => c.toLowerCase())}.`,
        termino: 'Pasos dobles ya terminó aquí.',
        celular: 'En este celular suma pasos otra cuenta de Camina.',
      };
      setNote(msg[res.reason] ?? 'No pudimos empezar. Intenta de nuevo.');
    } catch (e) {
      Alert.alert('No pudimos empezar', friendlyServerError(e, 'Intenta de nuevo.'));
    }
  }

  async function onEnd() {
    if (!mine) return;
    try {
      const res = await sync.mutateAsync({ session: mine, place, end: true });
      const gained = res.session.points;
      onClose();
      celebrate(
        gained > 0
          ? { kind: 'sheet', title: '¡Bien caminado!', body: `Hiciste ${res.session.steps.toLocaleString('es-BO')} pasos en ${place.name}.`, points: gained, sparks: true }
          : { kind: 'toast', icon: 'check', title: 'Pasos dobles terminados' },
      );
    } catch (e) {
      Alert.alert('No pudimos terminar', friendlyServerError(e, 'Intenta de nuevo.'));
    }
  }

  const busy = start.isPending || sync.isPending;
  const pct = Math.min(1, earned / place.max_points);
  const steps = mine
    ? null
    : night
    ? [
        { icon: MapPin, title: 'Al llegar, toca «Sumar doble»', text: venues > 1 ? `Hazlo en cualquiera de las ${venues} discos y vale para todas.` : 'Revisamos tu ubicación una sola vez, en ese momento.' },
        { icon: Footprints, title: 'Guarda el celular y baila', text: `Cuenta toda la noche, hasta las ${boostEnd(place)}. Cada ${perK} pasos te dan 1 Punto extra, hasta ${place.max_points}.` },
        { icon: Check, title: 'Al día siguiente, abre Camina', text: 'Ahí se suma todo lo de la noche. Tienes 24 horas.' },
      ]
    : [
        { icon: MapPin, title: 'Llega a la zona y toca «Sumar doble»', text: 'Revisamos tu ubicación una vez para ver que estás adentro.' },
        { icon: Footprints, title: 'Camina con el celular en el bolsillo', text: `Cada ${perK} pasos en la zona te dan 1 Punto extra, hasta ${place.max_points}.` },
        { icon: Bell, title: 'Te avisamos para confirmar', text: 'Cada 30 minutos te llega un aviso. Con abrir Camina basta: confirmamos que sigues adentro.' },
        { icon: Check, title: 'Al salir, se termina solo', text: 'Lo ganado se queda. No hace falta tocar nada.' },
      ];

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.dark.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 + insets.bottom }} showsVerticalScrollIndicator={false}>
        {/* Portada: la zona en el mapa (o la foto del lugar si tiene) */}
        <View style={{ height: 230 + insets.top, backgroundColor: '#17112a' }}>
          {place.cover_url ? (
            <CachedImage source={{ uri: place.cover_url }} contentFit="cover" style={{ flex: 1 }} accessibilityIgnoresInvertColors />
          ) : (
            <BoostZoneMap place={place} zoom={place.area?.length ? 17 : 16} pinSize={46} padBottom={-insets.top - 50} />
          )}
          <LinearGradient pointerEvents="none" colors={['rgba(22,16,31,0)', 'rgba(22,16,31,0.35)', colors.dark.bg]} locations={[0, 0.6, 1]} style={{ position: 'absolute', inset: 0 }} />
        </View>
        <View style={{ marginTop: -34, paddingHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <BoostRing size={72} progress={pct} active={!!mine} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.mintDark, borderWidth: 1, borderColor: colors.mintInk, marginBottom: 4 }}>
              <LocalImage source={COIN} style={{ width: 18, height: 18, borderRadius: 9 }} accessible={false} />
              <Text style={{ color: MINT, fontWeight: '800', fontSize: 13 }}>Hasta {place.max_points} Puntos extra</Text>
            </View>
          </View>

          <Text style={{ color: MINT, fontWeight: '800', fontSize: 11.5, letterSpacing: 1, marginTop: 14 }}>{mine ? 'x2 ACTIVO' : 'PASOS DOBLES'}</Text>
          <Text accessibilityRole="header" style={{ ...heavy(), color: colors.dark.text, fontSize: 26, lineHeight: 31, marginTop: 2 }}>{place.name.toUpperCase()}</Text>

          <View style={{ marginTop: 12, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Calendar size={16} color={MINT} />
              <Text style={{ color: colors.dark.muted, fontSize: 13.5 }}>{boostWhen(place, now)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <MapPin size={16} color={MINT} />
              <Text style={{ color: colors.dark.muted, fontSize: 13.5, flex: 1 }}>{place.address ? `${place.address} · ` : ''}{place.area?.length ? 'cuenta solo dentro de la zona marcada en el mapa' : night ? (venues > 1 ? `vale en las ${venues} discos` : 'actívalo al llegar') : `zona de ${place.radius_m} m a la redonda`}</Text>
            </View>
          </View>

          {/* Con la sesión abierta: lo que lleva y la última revisión */}
          {mine ? (
            <View style={{ marginTop: 18, padding: 14, borderRadius: 22, backgroundColor: colors.dark.card, borderWidth: 2, borderColor: MINT }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1, padding: 12, borderRadius: 18, backgroundColor: colors.dark.purpleLight }}>
                  <Text style={{ color: colors.dark.muted, fontSize: 12 }}>{night ? 'Pasos de la noche' : 'Pasos en la zona'}</Text>
                  <Text style={{ color: colors.dark.text, fontSize: 24, fontWeight: '800', marginTop: 2, fontVariant: ['tabular-nums'] }}>{mine.steps.toLocaleString('es-BO')}</Text>
                </View>
                <View style={{ flex: 1, padding: 12, borderRadius: 18, backgroundColor: colors.mintDark }}>
                  <Text style={{ color: colors.dark.muted, fontSize: 12 }}>Puntos extra</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <LocalImage source={COIN} style={{ width: 22, height: 22, borderRadius: 11 }} accessible={false} />
                    <Text style={{ color: MINT, fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] }}>+{earned}</Text>
                    <Text style={{ color: colors.dark.muted, fontSize: 13 }}>de {place.max_points}</Text>
                  </View>
                </View>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.dark.purpleLight, marginTop: 12, overflow: 'hidden' }}>
                <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: MINT }} />
              </View>
              <Text style={{ color: colors.dark.muted, fontSize: 12.5, marginTop: 8 }}>Te faltan {toNext.toLocaleString('es-BO')} pasos para el próximo Punto extra.</Text>
            </View>
          ) : null}

          {mine && night ? (
            <View style={{ marginTop: 18, flexDirection: 'row', gap: 10, padding: 14, borderRadius: 16, backgroundColor: colors.dark.purpleLight }}>
              <Check size={18} color={MINT} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.dark.text, fontSize: 14.5, fontWeight: '800' }}>Listo, cuenta hasta las {boostEnd(place)}</Text>
                <Text style={{ color: colors.dark.muted, fontSize: 13, lineHeight: 19, marginTop: 2 }}>No tienes que volver a abrir Camina esta noche. Ábrela mañana y sumamos todo.</Text>
              </View>
            </View>
          ) : mine ? (
            <>
              <Text accessibilityRole="header" style={{ color: colors.dark.text, fontSize: 18, fontWeight: '800', marginTop: 22 }}>Revisiones de ubicación</Text>
              <Text style={{ color: colors.dark.muted, fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>Tus pasos cuentan hasta la última vez que te vimos en la zona.</Text>
              <View style={{ marginTop: 12, borderRadius: 20, backgroundColor: colors.dark.card, borderWidth: 1, borderColor: colors.dark.line, paddingVertical: 4 }}>
                {(mine.checks ?? [{ at: mine.started_at, inside: true }, { at: mine.last_inside_at, inside: true }]).map((c, i, arr) => (
                  <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: colors.dark.line }}>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.inside ? colors.mintDark : 'rgba(255,178,122,0.15)', alignItems: 'center', justifyContent: 'center' }}>
                      {i === 0 ? <MapPin size={14} color={MINT} /> : <ShieldCheck size={14} color={c.inside ? MINT : colors.warnSoft} />}
                    </View>
                    <Text style={{ color: colors.dark.text, fontSize: 14, fontWeight: '700', flex: 1 }}>{i === 0 ? 'Empezaste en la zona' : c.inside ? 'Seguías en la zona' : 'Fuera de la zona'}</Text>
                    <Text style={{ color: i === arr.length - 1 ? MINT : colors.dark.muted, fontSize: 13, fontWeight: i === arr.length - 1 ? '800' : '600', fontVariant: ['tabular-nums'] }}>
                      {i === arr.length - 1 ? agoLabel(c.at, now) : boliviaTime(c.at)}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={{ marginTop: 12, flexDirection: 'row', gap: 10, padding: 12, borderRadius: 16, backgroundColor: colors.dark.purpleLight }}>
                <Bell size={16} color={MINT} />
                <Text style={{ color: colors.dark.text, fontSize: 13, flex: 1, lineHeight: 19 }}>Próximo aviso a las {boliviaTime(new Date(new Date(mine.last_inside_at).getTime() + 30 * 60000).toISOString())}. Si sales de la zona, se termina solo.</Text>
              </View>
            </>
          ) : (
            <>
              <View style={{ height: 1, backgroundColor: colors.dark.line, marginTop: 20 }} />
              <Text accessibilityRole="header" style={{ color: colors.dark.text, fontSize: 18, fontWeight: '800', marginTop: 18 }}>Cómo funciona</Text>
              {steps!.map((s, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: colors.mintDark, borderWidth: 1, borderColor: colors.mintInk, alignItems: 'center', justifyContent: 'center' }}>
                    <s.icon size={16} color={MINT} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.dark.text, fontSize: 14.5, fontWeight: '800' }}>{s.title}</Text>
                    <Text style={{ color: colors.dark.muted, fontSize: 13, lineHeight: 19, marginTop: 1 }}>{s.text}</Text>
                  </View>
                </View>
              ))}
              <View style={{ marginTop: 18, flexDirection: 'row', gap: 10, padding: 12, borderRadius: 16, backgroundColor: colors.dark.card, borderWidth: 1, borderColor: colors.dark.line }}>
                <ShieldCheck size={16} color={MINT} />
                <Text style={{ color: colors.dark.muted, fontSize: 12.5, flex: 1, lineHeight: 18 }}>{night ? 'Cuentan los pasos que da tu celular desde que lo activas.' : 'Cuentan solo los pasos que da tu celular y solo hasta la última vez que te vimos en la zona.'} Las apps que cambian el GPS no sirven aquí.</Text>
              </View>
            </>
          )}

          {note ? (
            <View style={{ marginTop: 16, flexDirection: 'row', gap: 8, padding: 12, borderRadius: 16, backgroundColor: colors.dark.purpleLight }}>
              <MapPin size={16} color={colors.warnSoft} />
              <Text style={{ color: colors.dark.text, fontSize: 13.5, flex: 1, lineHeight: 19 }}>{note}</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Botón abajo, fijo */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: colors.dark.bg, borderTopWidth: 1, borderColor: colors.dark.line }}>
        {mine ? (
          <Press accessibilityRole="button" disabled={busy} onPress={onEnd} style={{ height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.dark.card, borderWidth: 1, borderColor: colors.dark.line }}>
            {sync.isPending ? <Spinner size="small" color="#fff" /> : <Text style={{ color: colors.dark.text, fontWeight: '800', fontSize: 15 }}>Terminar ahora</Text>}
          </Press>
        ) : (
          <Press
            accessibilityRole="button"
            disabled={busy || !live || full}
            onPress={onStart}
            style={{ height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: !live || full ? colors.dark.card : MINT }}
          >
            {start.isPending ? (
              <Spinner size="small" color={colors.mintDark} />
            ) : (
              <Text style={{ color: !live || full ? colors.dark.muted : '#14093a', fontWeight: '800', fontSize: 15.5 }}>
                {full ? `Ya ganaste tus ${place.max_points} Puntos extra aquí` : !live ? `Empieza ${boostWhen(place, now).split(',')[0].toLowerCase()} a las ${boostStart(place)}` : 'Sumar doble'}
              </Text>
            )}
          </Press>
        )}
      </View>

      <Press accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} hitSlop={8} style={{ position: 'absolute', top: insets.top + 12, left: 16, width: 42, height: 42, borderRadius: 21, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <X size={18} color={colors.light.text} />
      </Press>

      {askLocation ? (
        <BoostLocationSheet
          placeName={place.name}
          onClose={() => setAskLocation(false)}
          onGranted={() => {
            setAskLocation(false);
            doStart();
          }}
        />
      ) : null}
    </View>
  );
}
