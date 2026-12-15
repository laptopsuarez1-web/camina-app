import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Redirect, router } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { useAuthStore, signOutUser } from '@/store/useAuthStore';
import { useCityClosed } from '@/hooks/useCityClosed';
import { NEXT_CITIES_LAUNCH, COUNTDOWN_CITIES } from '@/constants/cities';
import { colors } from '@/theme/tokens';

const pad = (n: number) => String(n).padStart(2, '0');

function Box({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
      <Text maxFontSizeMultiplier={1.2} style={{ color: '#fff', fontSize: 30, fontWeight: '900', fontVariant: ['tabular-nums'] }}>{value}</Text>
      <Text maxFontSizeMultiplier={1.2} style={{ color: colors.authMuted, fontSize: 11.5, fontWeight: '700', marginTop: 2 }}>{label}</Text>
    </View>
  );
}

// Para quien eligió una ciudad donde Camina todavía no está: aviso con cuenta regresiva. No suma pasos ni Puntos.
export default function ProximamenteScreen() {
  const insets = useSafeAreaInsets();
  const city = useAuthStore((s) => s.profile?.city);
  const closed = useCityClosed();
  const short = city ? COUNTDOWN_CITIES[city] : undefined;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Si la ciudad ya se abrió (o es Tarija), a la app.
  if (!closed && city) return <Redirect href="/" />;

  const left = Math.max(0, new Date(NEXT_CITIES_LAUNCH).getTime() - now);
  const d = Math.floor(left / 86400000);
  const h = Math.floor((left % 86400000) / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const s = Math.floor((left % 60000) / 1000);

  async function logout() {
    await signOutUser('local');
    router.replace('/(auth)/welcome');
  }

  return (
    <LinearGradient colors={colors.headerGradient} style={{ flex: 1, paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 12) + 14, paddingHorizontal: 24 }}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View style={{ alignItems: 'center', marginBottom: 18 }}>
          <BaifoMascot pose="camina" height={150} />
        </View>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' }}>
          {short ? `Camina llega pronto a ${short}` : 'Camina llega muy pronto a tu ciudad'}
        </Text>
        <Text maxFontSizeMultiplier={1.3} style={{ color: colors.authMuted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 10, marginBottom: 18 }}>
          Por ahora Camina funciona en Tarija. Guardamos tu cuenta y, cuando lleguemos, vas a poder empezar a salir a caminar.
        </Text>
        <View style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: 'rgba(98,240,182,0.12)', borderWidth: 1, borderColor: 'rgba(98,240,182,0.35)', marginBottom: 26 }}>
          <Text maxFontSizeMultiplier={1.3} style={{ color: colors.mint, fontSize: 13.5, fontWeight: '800', textAlign: 'center' }}>Por llegar antes, te espera algo especial</Text>
        </View>
        {short ? (
        <>
        <View accessible accessibilityLabel={`Faltan ${d} días, ${h} horas y ${m} minutos`} style={{ flexDirection: 'row', gap: 10 }}>
          <Box value={String(d)} label="días" />
          <Box value={pad(h)} label="horas" />
          <Box value={pad(m)} label="min" />
          <Box value={pad(s)} label="seg" />
        </View>
        </>
        ) : null}
      </View>
      <Press accessibilityRole="button" accessibilityLabel="Cerrar sesión" onPress={logout} style={{ borderRadius: 16, paddingVertical: 15, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.1)' }}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 15 }}>Cerrar sesión</Text>
      </Press>
    </LinearGradient>
  );
}
