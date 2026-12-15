import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Spinner } from '@/components/ui/Spinner';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { useAuthStore } from '@/store/useAuthStore';
import { shareCoarseLocation } from '@/lib/coarse-location';
import { NEXT_CITIES_LAUNCH, COUNTDOWN_CITIES } from '@/constants/cities';
import { colors } from '@/theme/tokens';
import { requestLocationPermission } from '@/lib/location-permission';

const pad = (n: number) => String(n).padStart(2, '0');

function Box({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
      <Text maxFontSizeMultiplier={1.2} style={{ color: '#fff', fontSize: 30, fontWeight: '900', fontVariant: ['tabular-nums'] }}>{value}</Text>
      <Text maxFontSizeMultiplier={1.2} style={{ color: colors.authMuted, fontSize: 11.5, fontWeight: '700', marginTop: 2 }}>{label}</Text>
    </View>
  );
}

// Aviso para quien se registra en una ciudad donde Camina todavía no llegó. No frena nada: puede caminar y sumar
// como todos; los premios se canjean en los locales (de Tarija, por ahora). Santa Cruz y Cochabamba llevan cuenta regresiva.
export default function ProximamenteScreen() {
  const insets = useSafeAreaInsets();
  const { group } = useLocalSearchParams<{ group?: string }>();
  const city = useAuthStore((s) => s.profile?.city);
  const short = city ? COUNTDOWN_CITIES[city] : undefined;
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!short) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [short]);

  const left = Math.max(0, new Date(NEXT_CITIES_LAUNCH).getTime() - now);
  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);

  function next() {
    router.replace({ pathname: '/(auth)/meta', params: group ? { group } : {} });
  }

  // Ubicación aproximada (~550 m): sirve para saber dónde hay gente esperando y avisarle cuando lleguemos.
  async function withLocation() {
    setBusy(true);
    try {
      const perm = await requestLocationPermission();
      if (perm.granted) await shareCoarseLocation(true);
    } catch {
      // sin permiso o sin señal: se sigue igual
    } finally {
      setBusy(false);
      next();
    }
  }

  return (
    <LinearGradient colors={colors.headerGradient} style={{ flex: 1, paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 12) + 14, paddingHorizontal: 24 }}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={{ alignItems: 'center', marginBottom: 18 }}>
          <BaifoMascot pose="camina" height={140} />
        </View>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' }}>
          {short ? `Camina llega pronto a ${short}` : 'Camina llega muy pronto a tu ciudad'}
        </Text>
        <Text maxFontSizeMultiplier={1.3} style={{ color: colors.authMuted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 10, marginBottom: 18 }}>
          Ya puedes caminar y sumar pasos y Puntos desde hoy. Por ahora los premios se canjean en los locales de Tarija.
        </Text>
        <View style={{ alignSelf: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: 'rgba(98,240,182,0.12)', borderWidth: 1, borderColor: 'rgba(98,240,182,0.35)', marginBottom: 24 }}>
          <Text maxFontSizeMultiplier={1.3} style={{ color: colors.mint, fontSize: 13.5, fontWeight: '800', textAlign: 'center' }}>Por llegar antes, te espera algo especial</Text>
        </View>
        {short ? (
          <View accessible accessibilityLabel={`Faltan ${d} días, ${h} horas y ${m} minutos`} style={{ flexDirection: 'row', gap: 10 }}>
            <Box value={String(d)} label="días" />
            <Box value={pad(h)} label="horas" />
            <Box value={pad(m)} label="min" />
            <Box value={pad(s)} label="seg" />
          </View>
        ) : null}
      </View>
      <Text maxFontSizeMultiplier={1.3} style={{ color: colors.authMuted, fontSize: 12.5, lineHeight: 18, textAlign: 'center', marginBottom: 12, opacity: 0.9 }}>
        Comparte tu ubicación aproximada y te avisamos apenas lleguemos.
      </Text>
      <Press accessibilityRole="button" accessibilityLabel="Avisarme y seguir" accessibilityState={{ busy }} disabled={busy} onPress={withLocation} style={{ borderRadius: 16, paddingVertical: 16, alignItems: 'center', backgroundColor: colors.mint }}>
        {busy ? <Spinner color={colors.mintDark} /> : <Text style={{ color: colors.mintDark, fontWeight: '800', fontSize: 16 }}>Avisarme y seguir</Text>}
      </Press>
      <Press accessibilityRole="button" accessibilityLabel="Ahora no" onPress={next} hitSlop={8} style={{ paddingVertical: 14, alignItems: 'center' }}>
        <Text style={{ color: colors.authMuted, fontWeight: '700', fontSize: 14 }}>Ahora no</Text>
      </Press>
    </LinearGradient>
  );
}
