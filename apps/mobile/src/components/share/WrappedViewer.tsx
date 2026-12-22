import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Image, Modal, StatusBar, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, cancelAnimation, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Spinner } from '@/components/ui/Spinner';
import { DownloadSimple, Share2, X } from '@/components/icons';
import { ConfettiCannons } from '@/components/celebrations/Effects';
import { MotionProvider } from '@/components/wrapped/motion';
import { C } from '@/components/wrapped/pieces';
import { SlideBody, THEMES, slideIds, type SlideId } from '@/components/wrapped/slides';
import type { WrappedData } from '@/components/wrapped/types';
import { WORDMARK_FAMILY } from '@/theme/fonts';
import { friendlyError } from '@/lib/errors';
import { buzz } from '@/lib/haptics';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { saveCardToGallery, shareCard } from '@/lib/share-image';

// "Tu diciembre en Camina": el resumen del mes a pantalla completa, como una historia.
// · Cada lámina tiene su propio color de fondo. Al pasar, el color nuevo se abre en círculo desde donde tocaste
//   (o desde la derecha cuando pasa sola) y el contenido entra por partes: números que giran y se clavan, stickers
//   que se estampan, el Baifo que entra caminando, confeti en el día récord y en el cierre.
// · Toca la derecha para seguir, la izquierda para volver; mantén el dedo apretado para pausar. Pasa sola al llenarse la barra.
// · Compartir y Guardar arman una imagen 9:16 (1080 × 1920) de la lámina que estás viendo, quieta y completa.
// · Con "reducir movimiento" no hay círculo, ni giros, ni avance automático: cada lámina aparece completa.

const CANVAS_W = 360;
const SHARE_W = 405; // 9:16
const SHARE_H = 720;
const WIPE_MS = 600;
const CONTENT_AT = 330;
const DESIGN_H = 600; // alto para el que están pensadas las láminas (el mismo que tienen en la imagen para compartir)
const TAP_MS = 260; // más que esto con el dedo apoyado es pausa, no toque // el contenido nuevo entra cuando el círculo ya tapó buena parte

// Cuánto dura cada lámina antes de pasar sola (la meta da tiempo para leer y tocar el botón; el cierre no pasa).
const DURATION: Record<SlideId, number> = {
  intro: 5500, steps: 8000, record: 8000, streak: 7500, calendar: 9500, community: 7500, body: 8500, goal: 13000, outro: 0,
};

function Header({ fg, month }: { fg: string; month: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ fontFamily: WORDMARK_FAMILY, fontSize: 19, letterSpacing: 2.6, color: fg }}>CAMINA</Text>
      <Text style={{ fontSize: 11.5, fontWeight: '800', letterSpacing: 2.2, color: fg, opacity: 0.85 }}>TU {month.toUpperCase()}</Text>
    </View>
  );
}

function Bar({ state, fg, k }: { state: 'done' | 'now' | 'next'; fg: string; k: SharedValue<number> }) {
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, k.value) }] }));
  return (
    <View style={{ flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: fg, opacity: state === 'next' ? 0.28 : 1 }}>
      {state === 'now' ? (
        <>
          <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' }} />
          <Animated.View style={[{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: fg, transformOrigin: 'left' }, fill]} />
        </>
      ) : null}
    </View>
  );
}

// La lámina tal como se comparte: fondo, marca arriba, la lámina quieta y caminaapp.com abajo.
export function ShareFrame({ id, data, name }: { id: SlideId; data: WrappedData; name: string | null }) {
  const t = THEMES[id];
  return (
    <View style={{ width: SHARE_W, height: SHARE_H, backgroundColor: t.bg, overflow: 'hidden' }}>
      <View style={{ paddingTop: 30, paddingHorizontal: 24 + (SHARE_W - CANVAS_W) / 2 }}><Header fg={t.fg} month={data.monthName} /></View>
      <View style={{ flex: 1, marginTop: 18, marginBottom: 6, width: CANVAS_W, alignSelf: 'center' }}>
        <MotionProvider on={false}><SlideBody id={id} data={data} name={name} /></MotionProvider>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, paddingBottom: 24 }}>
        <Image source={require('@/../assets/icon.png')} accessible={false} style={{ width: 20, height: 20, borderRadius: 10 }} />
        <Text style={{ fontSize: 13, fontWeight: '800', color: t.fg }}>Cada paso cuenta · caminaapp.com</Text>
      </View>
    </View>
  );
}

export function WrappedViewer({ visible, onClose, data, firstName }: { visible: boolean; onClose: () => void; data: WrappedData | null | undefined; firstName: string | null }) {
  // Se congelan los datos al abrir: si la persona acepta su meta nueva, el resumen no se vuelve a armar en la cara.
  // El visor se monta al abrir y se desmonta al cerrar: siempre arranca desde la portada.
  const [snap, setSnap] = useState<WrappedData | null>(null);
  const [open, setOpen] = useState(false);
  if (visible !== open) {
    setOpen(visible);
    setSnap(visible ? data ?? null : null);
  }
  const shownData = snap ?? data;
  if (!visible || !shownData) return null;
  return <Viewer visible={visible} onClose={onClose} data={shownData} name={firstName} />;
}

function Viewer({ visible, onClose, data, name }: { visible: boolean; onClose: () => void; data: WrappedData; name: string | null }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const ids = slideIds(data);
  const total = ids.length;

  // `shown` es la lámina cuyo contenido se ve; `base` el color de fondo de abajo; `prev` la lámina que queda debajo del círculo.
  const [shown, setShown] = useState(0);
  const [base, setBase] = useState(THEMES[ids[0]].bg);
  const [prev, setPrev] = useState<number | null>(null);
  const [wipe, setWipe] = useState<{ x: number; y: number; color: string; n: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const target = useRef(0);
  const contentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const downAt = useRef(0);
  const circle = useSharedValue(0);
  const bar = useSharedValue(0);
  const shotRef = useRef<View>(null);

  const scale = width / CANVAS_W;
  const canvasH = height / scale;
  const topH = insets.top / scale + 58; // barras + marca
  const botH = insets.bottom / scale + 84; // botones de abajo
  const t = THEMES[ids[shown]];

  const endWipe = useCallback((to: number) => {
    setBase(THEMES[ids[to]].bg);
    setPrev(null);
    setWipe(null);
  }, [ids]);

  const go = useCallback((to: number, x?: number, y?: number) => {
    if (to < 0 || to >= total || to === target.current) return;
    const from = target.current;
    target.current = to;
    buzz.selection();
    if (contentTimer.current) clearTimeout(contentTimer.current);
    cancelAnimation(bar);
    bar.set(0);
    if (reduced) {
      setBase(THEMES[ids[to]].bg);
      setShown(to);
      return;
    }
    // Si todavía se estaba abriendo otro círculo, se da por terminado y se abre el nuevo encima.
    setBase((b) => (wipe ? wipe.color : b));
    setPrev(from);
    const forward = to > from;
    setWipe({ x: x ?? (forward ? width - 30 : 30), y: y ?? height * 0.55, color: THEMES[ids[to]].bg, n: Date.now() });
    cancelAnimation(circle);
    circle.set(0);
    circle.set(withTiming(1, { duration: WIPE_MS, easing: Easing.bezier(0.55, 0, 0.2, 1) }, (fin) => {
      if (fin) runOnJS(endWipe)(to);
    }));
    contentTimer.current = setTimeout(() => setShown(to), CONTENT_AT);
  }, [total, reduced, ids, wipe, width, height, circle, bar, endWipe]);

  // Barra de la lámina actual: se llena en su tiempo y al llegar pasa sola a la siguiente.
  const runBar = useCallback(() => {
    const dur = DURATION[ids[target.current]];
    if (reduced || !dur || held.current) return;
    const left = Math.max(0, 1 - bar.get());
    // El número va calculado acá: un ref no se puede leer desde el hilo de la animación.
    const next = target.current + 1;
    bar.set(withTiming(1, { duration: dur * left, easing: Easing.linear }, (fin) => {
      if (fin) runOnJS(go)(next);
    }));
  }, [ids, reduced, bar, go]);

  useEffect(() => {
    if (!visible) return;
    bar.set(0);
    if (reduced || !DURATION[ids[shown]]) {
      bar.set(reduced ? 1 : withTiming(1, { duration: 1200 }));
      return;
    }
    runBar();
    return () => cancelAnimation(bar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, visible]);

  useEffect(() => () => { if (contentTimer.current) clearTimeout(contentTimer.current); }, []);

  const onTap = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    if (pageX < width * 0.3) go(target.current - 1, pageX, pageY);
    else go(target.current + 1, pageX, pageY);
  };
  const pause = () => {
    held.current = true;
    cancelAnimation(bar);
  };
  const resume = () => {
    if (!held.current) return;
    held.current = false;
    if (target.current === shown) runBar();
  };

  const acceptGoal = async (goal: number) => {
    const userId = useAuthStore.getState().session?.user.id;
    if (!userId) throw new Error('Sin sesión');
    try {
      const { error } = await supabase.from('profiles').update({ daily_goal: goal }).eq('id', userId);
      if (error) throw error;
      buzz.success();
      await useAuthStore.getState().refreshProfile();
    } catch (e) {
      Alert.alert('No pudimos guardar tu meta', friendlyError(e, 'Intenta de nuevo en un momento.'));
      throw e;
    }
  };

  async function share() {
    setBusy(true);
    try {
      await shareCard(shotRef, { width: SHARE_W, height: SHARE_H }, `camina-${data.monthName}-${shown + 1}`, `Mi ${data.monthName} en Camina`);
    } catch (e) {
      Alert.alert('No pudimos compartir la imagen', friendlyError(e, 'Prueba de nuevo en un momento.'));
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    try {
      const ok = await saveCardToGallery(shotRef, { width: SHARE_W, height: SHARE_H }, `camina-${data.monthName}-${shown + 1}`);
      if (!ok) {
        Alert.alert('Falta el permiso', 'Para guardar la imagen, permite a Camina agregar fotos a tu galería desde los ajustes del teléfono.');
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (e) {
      Alert.alert('No pudimos guardar la imagen', friendlyError(e, 'Prueba de nuevo en un momento.'));
    }
  }

  const R = wipe ? Math.hypot(Math.max(wipe.x, width - wipe.x), Math.max(wipe.y, height - wipe.y)) + 8 : 0;
  const circleStyle = useAnimatedStyle(() => ({ transform: [{ scale: Math.max(0.001, circle.value) }] }));
  // Las láminas se diseñan para DESIGN_H de alto. En pantallas más bajas (iPhone SE, Android chicos) se achica todo
  // un poco, parejo, para que nada se pise con los botones de abajo.
  const avail = canvasH - topH - botH;
  const fit = Math.min(1, avail / DESIGN_H);
  const canvas = (child: React.ReactNode) => (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, width: CANVAS_W, height: canvasH, transformOrigin: 'top left', transform: [{ scale }] }}>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: topH, width: CANVAS_W, height: avail / fit, transformOrigin: 'top center', transform: [{ scale: fit }] }}>{child}</View>
    </View>
  );
  const isLast = shown === total - 1;

  return (
    <Modal visible={visible} backdropColor={base} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <StatusBar barStyle={['record', 'calendar', 'goal'].includes(ids[shown]) ? 'dark-content' : 'light-content'} />
      <View style={{ flex: 1, backgroundColor: base }}>
        {/* Toda la pantalla es la zona de toque: derecha sigue, izquierda vuelve, dedo apoyado pausa. Es un View con el
            sistema de toques de React Native (no un botón) para que el botón de la meta, que va adentro, reciba su toque. */}
        <View
          accessible
          accessibilityLabel={isLast ? 'Lámina final' : 'Siguiente lámina. Toca a la izquierda para volver; mantén apretado para pausar.'}
          onAccessibilityTap={() => go(target.current + 1)}
          onStartShouldSetResponder={() => true}
          onResponderGrant={() => { downAt.current = Date.now(); pause(); }}
          onResponderRelease={(e) => { const tap = Date.now() - downAt.current < TAP_MS; resume(); if (tap) onTap(e); }}
          onResponderTerminate={resume}
          style={{ flex: 1 }}
        >
          {/* La lámina que queda debajo mientras se abre el círculo (quieta). */}
          {prev !== null && wipe ? canvas(<MotionProvider on={false}><SlideBody id={ids[prev]} data={data} name={name} /></MotionProvider>) : null}
          {wipe ? (
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: wipe.x - R, top: wipe.y - R, width: R * 2, height: R * 2, borderRadius: R, backgroundColor: wipe.color }, circleStyle]} />
          ) : null}
          {canvas(
            <MotionProvider key={`${shown}`} on={!reduced}>
              <SlideBody id={ids[shown]} data={data} name={name} onAcceptGoal={acceptGoal} onNext={() => go(target.current + 1)} />
            </MotionProvider>,
          )}
        </View>

        {t.confetti && !reduced && prev === null ? <ConfettiCannons key={`c${shown}`} palette={[C.mint, C.lilac, C.gold, C.white, C.violet, '#FF9FCB']} delay={ids[shown] === 'record' ? 650 : 1700} count={70} /> : null}

        {/* Arriba: barras de cada lámina y la marca. */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 18 * scale, right: 18 * scale, top: insets.top + 8, gap: 12 * scale }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {ids.map((id, k) => <Bar key={id} state={k === shown ? 'now' : k < shown ? 'done' : 'next'} fg={t.fg} k={bar} />)}
          </View>
          <View style={{ paddingHorizontal: 6 * scale }}><Header fg={t.fg} month={data.monthName} /></View>
        </View>

        {/* Abajo: cerrar, guardar y compartir, a la altura del pulgar. */}
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 22, right: 18, bottom: insets.bottom + 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Press accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onClose} hitSlop={12} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <X size={26} color={t.fg} weight="bold" />
          </Press>
          <View style={{ flex: 1 }} />
          <Press accessibilityRole="button" accessibilityLabel={saved ? 'Imagen guardada' : 'Guardar esta lámina en la galería'} onPress={save} hitSlop={6} style={{ width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: t.fg }}>
            <DownloadSimple size={21} color={t.fg} weight="bold" />
          </Press>
          <Press accessibilityRole="button" accessibilityState={{ busy }} onPress={share} disabled={busy} style={{ height: 50, borderRadius: 25, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.btnBg, opacity: busy ? 0.75 : 1 }}>
            {busy ? <Spinner color={t.btnFg} /> : <Share2 size={19} color={t.btnFg} weight="bold" />}
            <Text style={{ fontSize: 16, fontWeight: '800', color: t.btnFg }}>{saved ? '¡Guardada!' : isLast ? 'Compartir mi mes' : 'Compartir'}</Text>
          </Press>
        </View>
      </View>

      {/* Copia fuera de la pantalla que se captura al compartir. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: -5000, top: 0 }}>
        <View ref={shotRef} collapsable={false} style={{ width: SHARE_W, height: SHARE_H }}>
          {visible ? <ShareFrame id={ids[shown]} data={data} name={name} /> : null}
        </View>
      </View>
    </Modal>
  );
}
