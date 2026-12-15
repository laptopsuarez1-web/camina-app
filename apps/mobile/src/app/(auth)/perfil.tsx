import { useRef, useState } from 'react';
import { DEFAULT_CITY, CITY_ORDER, cityLabel } from '@/constants/cities';
import { Spinner } from '@/components/ui/Spinner';
import { View, Image, Alert, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardSafe } from '@/components/ui/KeyboardSafe';
import { Text, TextInput } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Camera, Check } from '@/components/icons';
import { pickPhoto as pickFromGallery } from '@/lib/pick-photo';
import { uploadAvatar } from '@/lib/avatar';
import { birthToISO, ageFromISO, MIN_AGE } from '@/lib/age';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuthStore, signOutUser } from '@/store/useAuthStore';
import { consumePendingDeepLinks } from '@/lib/deep-links';
import { colors } from '@/theme/tokens';
import { usePlaces } from '@/hooks/usePlaces';
import { friendlyError } from '@/lib/errors';
import { BarrioPicker } from '@/components/BarrioPicker';
import { SetupProgress } from '@/components/onboarding/SetupProgress';

const PLACEHOLDER = '#8A7DB3';
const FIELD = {
  backgroundColor: 'rgba(255,255,255,0.07)',
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: 16,
  paddingHorizontal: 16,
  paddingVertical: 14,
  fontSize: 16,
  color: '#fff',
} as const;

function Label({ children }: { children: string }) {
  return <Text style={{ color: colors.authMuted, fontSize: 12.5, fontWeight: '700', marginBottom: 8, marginLeft: 2 }}>{children}</Text>;
}

// Paso 1 de 3 del alta, en la misma pantalla oscura que la bienvenida: nombre, foto (opcional), fecha de nacimiento,
// ciudad, zona (opcional) y aceptar los Términos (antes era otra pantalla aparte con todo el texto legal).
export default function CompletarPerfilScreen() {
  const insets = useSafeAreaInsets();
  const { data: places } = usePlaces();
  const [fullName, setFullName] = useState('');
  const [bDay, setBDay] = useState('');
  const [bMonth, setBMonth] = useState('');
  const [bYear, setBYear] = useState('');
  const [city, setCity] = useState(DEFAULT_CITY);
  const [zone, setZone] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function pickPhoto() {
    const r = await pickFromGallery({ aspect: 1, max: 640 });
    if (r) setPhotoUri(r.uri);
  }

  async function handleContinue() {
    if (!fullName.trim()) {
      Alert.alert('Falta tu nombre', 'Cuéntanos cómo te llamas.');
      return;
    }
    if (!bDay.trim() || !bMonth.trim() || !bYear.trim()) {
      Alert.alert('Falta tu fecha de nacimiento', 'Ingresa día, mes y año (por ejemplo 15 / 04 / 1998).');
      return;
    }
    const birth = birthToISO(bDay, bMonth, bYear);
    if (!birth) {
      Alert.alert('Esa fecha no existe', 'Revisa día, mes y año.');
      return;
    }
    if (!accepted) {
      Alert.alert('Falta aceptar los Términos', 'Marca la casilla de abajo para seguir. Puedes leerlos tocando «Leer».');
      return;
    }
    if (ageFromISO(birth) < MIN_AGE) {
      Alert.alert('Camina es para personas de 13 años o más', 'Por ahora no puedes usar la app. ¡Te esperamos cuando cumplas 13!');
      await signOutUser('local');
      router.replace('/(auth)/welcome');
      return;
    }
    setLoading(true);
    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) throw new Error('Sesión inválida');

      const photoUrl = photoUri ? await uploadAvatar(userId, photoUri, null) : undefined;

      const base = {
        id: userId,
        full_name: fullName.trim(),
        terms_accepted_at: new Date().toISOString(),
        ...(photoUrl ? { photo_url: photoUrl } : {}),
      };
      let { error } = await supabase.from('profiles').upsert({ ...base, birth_date: birth, city, zone });
      // Si la base todavía no tiene alguna de las columnas nuevas, se guarda igual sin ella.
      if (error && /birth_date|city/i.test(error.message)) ({ error } = await supabase.from('profiles').upsert({ ...base, zone }));
      if (error) throw error;

      await useAuthStore.getState().refreshProfile();
      // Invitación a un grupo que trajo al usuario: se suma ahora (ya tiene nombre) y al final entra directo al grupo.
      const { joinedGroupId } = await consumePendingDeepLinks();
      const params = joinedGroupId ? { group: joinedGroupId } : {};
      // Ciudad donde Camina todavía no llegó: primero el aviso «llega pronto» (puede usar la app igual).
      if (closedCity) {
        router.replace({ pathname: '/(auth)/proximamente', params });
        return;
      }
      router.replace({ pathname: '/(auth)/meta', params: joinedGroupId ? { group: joinedGroupId } : {} });
    } catch (e) {
      Alert.alert('Algo salió mal', friendlyError(e, 'Intenta de nuevo.'));
    } finally {
      setLoading(false);
    }
  }

  const dayRef = useRef<TextInput>(null);
  const monthRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);
  const ready = fullName.trim().length > 0 && bDay.length > 0 && bMonth.length > 0 && bYear.length === 4 && accepted;
  const initial = (fullName.trim()[0] ?? '').toUpperCase();
  const rank = (c: string) => (CITY_ORDER.indexOf(c) + 1 || 99);
  const cities = places?.allCities?.length ? [...places.allCities].sort((a, b) => rank(a) - rank(b)) : [DEFAULT_CITY];
  const closedCity = !!places && city !== DEFAULT_CITY && !places.cities.includes(city);

  return (
    <LinearGradient colors={colors.headerGradient} style={{ flex: 1, paddingTop: insets.top + 8 }}>
      <KeyboardSafe style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 24 }}>
          <SetupProgress step={0} />
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 22, paddingBottom: 24 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 26 }}>
            <Press accessibilityRole="button" accessibilityLabel={photoUri ? 'Cambiar foto de perfil' : 'Agregar foto de perfil, opcional'} onPress={pickPhoto} hitSlop={6}>
              <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1.5, borderColor: photoUri || initial ? 'rgba(98,240,182,0.55)' : 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: '100%', height: '100%', borderRadius: 42, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                  {photoUri ? (
                    <Image source={{ uri: photoUri }} style={{ width: '100%', height: '100%' }} />
                  ) : initial ? (
                    <Text style={{ color: colors.mint, fontSize: 34, fontWeight: '900' }}>{initial}</Text>
                  ) : (
                    <Camera size={28} color={colors.authMuted} />
                  )}
                </View>
                <View style={{ position: 'absolute', bottom: -2, right: -2, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#24163f' }}>
                  <Camera size={14} color={colors.mintDark} weight="fill" />
                </View>
              </View>
            </Press>
            <View style={{ flex: 1 }}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.4 }}>
                ¿Cómo te llamas?
              </Text>
              <Text maxFontSizeMultiplier={1.3} style={{ color: colors.authMuted, fontSize: 14, lineHeight: 20, marginTop: 4 }}>
                Así te verán tus amigos y tu grupo. La foto es opcional.
              </Text>
            </View>
          </View>

          <Label>Nombre</Label>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Tu nombre"
            placeholderTextColor={PLACEHOLDER}
            autoCapitalize="words"
            autoComplete="name"
            accessibilityLabel="Nombre"
            returnKeyType="next"
            onSubmitEditing={() => dayRef.current?.focus()}
            style={[FIELD, { marginBottom: 20 }]}
          />

          <Label>Fecha de nacimiento</Label>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TextInput
              ref={dayRef}
              value={bDay}
              onChangeText={(t) => {
                const v = t.replace(/\D/g, '').slice(0, 2);
                setBDay(v);
                if (v.length === 2) monthRef.current?.focus();
              }}
              placeholder="Día"
              placeholderTextColor={PLACEHOLDER}
              accessibilityLabel="Día de nacimiento"
              keyboardType="number-pad"
              maxLength={2}
              style={[FIELD, { flex: 1, minWidth: 0, textAlign: 'center' }]}
            />
            <TextInput
              ref={monthRef}
              value={bMonth}
              onChangeText={(t) => {
                const v = t.replace(/\D/g, '').slice(0, 2);
                setBMonth(v);
                if (v.length === 2) yearRef.current?.focus();
              }}
              placeholder="Mes"
              placeholderTextColor={PLACEHOLDER}
              accessibilityLabel="Mes de nacimiento"
              keyboardType="number-pad"
              maxLength={2}
              style={[FIELD, { flex: 1, minWidth: 0, textAlign: 'center' }]}
            />
            <TextInput
              ref={yearRef}
              value={bYear}
              onChangeText={(t) => setBYear(t.replace(/\D/g, '').slice(0, 4))}
              placeholder="Año"
              placeholderTextColor={PLACEHOLDER}
              accessibilityLabel="Año de nacimiento"
              keyboardType="number-pad"
              maxLength={4}
              style={[FIELD, { flex: 1.4, minWidth: 0, textAlign: 'center' }]}
            />
          </View>
          <Text style={{ color: colors.authMuted, fontSize: 12.5, lineHeight: 18, marginTop: 8, marginLeft: 2, marginBottom: 20, opacity: 0.85 }}>
            Solo para confirmar que tienes 13 años o más. No se muestra a nadie.
          </Text>

          <Label>Tu ciudad</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
            {cities.map((c) => {
              const on = c === city;
              return (
                <Press
                  key={c}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    if (c !== city) setZone(null);
                    setCity(c);
                  }}
                  style={{ minHeight: 40, justifyContent: 'center', borderRadius: 999, paddingHorizontal: 16, borderWidth: 1, borderColor: on ? colors.mint : 'rgba(255,255,255,0.16)', backgroundColor: on ? colors.mint : 'transparent' }}
                >
                  <Text style={{ color: on ? colors.mintDark : '#fff', fontSize: 14, fontWeight: on ? '800' : '600' }}>{cityLabel(c)}</Text>
                </Press>
              );
            })}
          </View>
          <Text style={{ color: colors.authMuted, fontSize: 12.5, lineHeight: 18, marginLeft: 2, marginBottom: 20, opacity: 0.85 }}>
            Te mostramos primero los locales de tu ciudad. Hoy Camina funciona en Tarija; las demás ciudades llegan pronto.
          </Text>

          {places?.zones.some((z) => z.city === city) ? (
            <>
              <Label>Tu zona (opcional)</Label>
              <BarrioPicker city={city} zone={zone} onChange={setZone} onDark />
            </>
          ) : null}
        </ScrollView>

        <View style={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) + 14, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <Press
              accessibilityRole="checkbox"
              accessibilityState={{ checked: accepted }}
              aria-checked={accepted}
              accessibilityLabel="Acepto los Términos de uso y la Política de privacidad de Camina"
              hitSlop={{ top: 10, bottom: 10, left: 6 }}
              onPress={() => setAccepted((v) => !v)}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <View style={{ width: 22, height: 22, borderRadius: 7, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: accepted ? colors.mint : colors.authMuted, backgroundColor: accepted ? colors.mint : 'transparent' }}>
                {accepted && <Check size={14} color={colors.mintDark} />}
              </View>
              <Text style={{ flex: 1, color: '#fff', fontSize: 13, lineHeight: 18 }}>Acepto los Términos y la Política de privacidad</Text>
            </Press>
            <Press accessibilityRole="link" accessibilityLabel="Leer Términos y Política de privacidad" onPress={() => router.push('/legal')} hitSlop={10}>
              <Text style={{ color: colors.mint, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' }}>Leer</Text>
            </Press>
          </View>
          <Press
            accessibilityRole="button"
            accessibilityLabel="Continuar"
            accessibilityState={{ disabled: !ready || loading, busy: loading }}
            onPress={handleContinue}
            disabled={loading}
            style={{ borderRadius: 16, paddingVertical: 16, alignItems: 'center', backgroundColor: ready ? colors.mint : 'rgba(255,255,255,0.1)' }}
          >
            {loading ? (
              <Spinner color={colors.mintDark} />
            ) : (
              <Text style={{ fontWeight: '800', fontSize: 16, color: ready ? colors.mintDark : colors.authMuted }}>Continuar</Text>
            )}
          </Press>
        </View>
      </KeyboardSafe>
    </LinearGradient>
  );
}
