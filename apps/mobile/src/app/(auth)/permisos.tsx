import { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, Linking, Platform, AppState, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import { Pedometer } from 'expo-sensors';
import { isHealthDataAvailable, getRequestStatusForAuthorization, requestAuthorization as requestHealthKitAuthorization } from '@kingstinct/react-native-healthkit';
import { openHealthConnectSettings } from 'react-native-health-connect';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { IllArt, type IllKind } from '@/components/ui/IllustratedIcons';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { Check } from '@/components/icons';
import { colors } from '@/theme/tokens';
import { registerForPushNotificationsAsync, skipAutoPushPrompt } from '@/lib/push-notifications';
import { oneAtATime } from '@/lib/permission-queue';
import { probeAndroidSetup, requestStepsPermission } from '@/lib/android-steps-probe';
import { requestSensorPermission, sensorStatus } from '@/lib/sensor-steps';
import { useNotificationPrefs } from '@/store/useNotificationPrefs';
import { useAuthStore } from '@/store/useAuthStore';
import { supabase } from '@/lib/supabase';
import { SetupProgress } from '@/components/onboarding/SetupProgress';
import { GOOGLE_FIT_PACKAGE, HEALTH_CONNECT_PACKAGE } from '@/lib/android-steps-setup';

// Paso 3 de 3 del alta (después de Tu meta): los dos permisos, de a uno y con su botón. Antes era la última página de la
// bienvenida; ahora la bienvenida va primero, apenas se crea la cuenta, y los permisos al final.

type Perm = 'granted' | 'ask' | 'settings' | 'checking';

function openStore(id: string) {
  Linking.openURL(`market://details?id=${id}`).catch(() => Linking.openURL(`https://play.google.com/store/apps/details?id=${id}`));
}

// ---------- Permisos ----------

async function stepsPerm(): Promise<Perm> {
  if (Platform.OS === 'ios') {
    if (!isHealthDataAvailable()) {
      const p = await Pedometer.getPermissionsAsync();
      return p.granted ? 'granted' : p.canAskAgain ? 'ask' : 'settings';
    }
    // iPhone no dice si se negó Salud; solo si ya se preguntó. Si ya se preguntó, se da por listo (se cambia en Salud).
    const status = await getRequestStatusForAuthorization({ toRead: ['HKQuantityTypeIdentifierStepCount'] });
    return status === 1 ? 'ask' : 'granted';
  }
  if (Platform.OS === 'android') {
    const [setup, sensor] = await Promise.all([probeAndroidSetup(), sensorStatus()]);
    if (setup === 'active' || sensor === 'active') return 'granted';
    return 'ask';
  }
  return 'ask';
}

async function pushPerm(): Promise<Perm> {
  if (Platform.OS === 'web') return 'ask';
  const p = await Notifications.getPermissionsAsync();
  if (p.status === 'granted') return 'granted';
  return p.status === 'denied' && !p.canAskAgain ? 'settings' : 'ask';
}

function PermRow({ icon, title, text, state, onPress }: { icon: IllKind; title: string; text: string; state: Perm; onPress: () => void }) {
  const done = state === 'granted';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: done ? 'rgba(98,240,182,0.45)' : 'rgba(255,255,255,0.1)' }}>
      <IllArt kind={icon} size={40} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>{title}</Text>
        <Text style={{ color: colors.authMuted, fontSize: 13, lineHeight: 18, marginTop: 2 }}>{text}</Text>
      </View>
      {done ? (
        <View accessible accessibilityLabel={`${title}: activado`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }}>
            <Check size={13} color={colors.mintDark} />
          </View>
          <Text style={{ color: colors.mint, fontSize: 13, fontWeight: '800' }}>Listo</Text>
        </View>
      ) : (
        <Press
          accessibilityRole="button"
          accessibilityLabel={`Activar ${title}`}
          disabled={state === 'checking'}
          onPress={onPress}
          hitSlop={8}
          style={{ backgroundColor: colors.mint, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9, opacity: state === 'checking' ? 0.5 : 1 }}
        >
          <Text style={{ color: colors.mintDark, fontSize: 14, fontWeight: '800' }}>{state === 'settings' ? 'Ajustes' : 'Activar'}</Text>
        </Press>
      )}
    </View>
  );
}

export default function PermisosScreen() {
  const { group } = useLocalSearchParams<{ group?: string }>();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [steps, setSteps] = useState<Perm>('checking');
  const [push, setPush] = useState<Perm>('checking');
  const refresh = useCallback(async () => {
    setSteps(await stepsPerm().catch((): Perm => 'ask'));
    setPush(await pushPerm().catch((): Perm => 'ask'));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    // Al volver de Ajustes o de Health Connect se vuelve a mirar.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  function enter() {
    // Ya vio el botón de Avisos aquí: al entrar no le salta otra vez la ventana del sistema (la tarjeta de Inicio queda).
    skipAutoPushPrompt();
    router.replace(group ? { pathname: '/(tabs)/grupos/[groupId]', params: { groupId: group } } : '/(tabs)');
  }

  async function activateSteps() {
    setSteps('checking');
    try {
      if (Platform.OS === 'ios') {
        if (isHealthDataAvailable()) await oneAtATime(() => requestHealthKitAuthorization({ toRead: ['HKQuantityTypeIdentifierStepCount'] }));
        else if ((await Pedometer.getPermissionsAsync()).canAskAgain) await oneAtATime(() => Pedometer.requestPermissionsAsync());
        else Linking.openSettings();
      } else if (Platform.OS === 'android') {
        // Con el contador del teléfono alcanza el permiso de «Actividad física»; si el teléfono no lo tiene, Health Connect.
        // (Antes había además una pantalla aparte de Health Connect que pedía otro permiso: ahora todo pasa por este botón.)
        if ((await sensorStatus()) === 'needs-permission') {
          if ((await requestSensorPermission()) === 'blocked') Linking.openSettings();
        } else {
          const setup = await probeAndroidSetup();
          if (setup === 'needs-system') openStore(HEALTH_CONNECT_PACKAGE);
          else if (setup === 'needs-source') openStore(GOOGLE_FIT_PACKAGE);
          else if (!(await requestStepsPermission().catch(() => false))) openHealthConnectSettings();
        }
      }
    } catch {
      // Se vuelve a mirar abajo: el botón queda para intentar otra vez.
    }
    await refresh();
  }

  async function activatePush() {
    if (push === 'settings') {
      Linking.openSettings();
      return;
    }
    setPush('checking');
    try {
      await registerForPushNotificationsAsync({ userInitiated: true });
      if ((await Notifications.getPermissionsAsync()).status === 'granted') {
        // Como en Perfil: al aceptar, los avisos arrancan activos (después cada uno se puede apagar).
        useNotificationPrefs.getState().set('aliento', true);
        useNotificationPrefs.getState().set('racha', true);
        const id = useAuthStore.getState().profile?.id;
        if (id) await supabase.from('profiles').update({ push_servicio: true }).eq('id', id);
      }
    } catch {
      // se vuelve a mirar abajo
    }
    await refresh();
  }

  return (
    <LinearGradient colors={colors.headerGradient} style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12) + 14 }}>
      <View style={{ paddingHorizontal: 24 }}>
        <SetupProgress step={2} />
      </View>
      <View style={{ flex: 1, paddingHorizontal: 24 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 8 }}>
          <View style={{ alignItems: 'center', marginBottom: height < 720 ? 10 : 18 }}>
            <BaifoMascot pose="camina" height={height < 720 ? 76 : 120} />
          </View>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={{ color: '#fff', fontSize: 28, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' }}>
            Último paso
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={{ color: colors.authMuted, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 22 }}>
            Activa estos dos permisos para que Camina cuente tus pasos y te avise. Puedes cambiarlos cuando quieras en Perfil.
          </Text>
          <View style={{ gap: 10 }}>
            <PermRow
              icon="activity"
              title="Tus pasos"
              text={Platform.OS === 'ios' ? 'Camina lee tus pasos de Salud para darte Puntos.' : 'Permiso de actividad física para contar tus pasos.'}
              state={steps}
              onPress={activateSteps}
            />
            <PermRow icon="bell" title="Avisos" text="Tu racha, premios nuevos y tu grupo. Normalmente 2 o 3 por día, máximo 4." state={push} onPress={activatePush} />
          </View>
        </ScrollView>
      </View>
      <View style={{ paddingHorizontal: 24, paddingTop: 16 }}>
        <Press accessibilityRole="button" onPress={enter} style={{ backgroundColor: colors.mint, borderRadius: 16, paddingVertical: 16, alignItems: 'center' }}>
          <Text style={{ color: colors.mintDark, fontWeight: '800', fontSize: 16 }}>Entrar a Camina</Text>
        </Press>
      </View>
    </LinearGradient>
  );
}
