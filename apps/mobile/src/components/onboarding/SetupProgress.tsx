import { View, Image } from 'react-native';
import { Text } from '@/components/ui/Text';
import { colors } from '@/theme/tokens';

// Cabecera de los 3 pasos del alta (después de la bienvenida): el logo y una barrita que se va llenando, así la persona
// sabe cuánto le falta. `fill` (0 a 1) llena de a poco el tramo actual.
export const SETUP_STEPS = ['Tu perfil', 'Tu meta', 'Permisos'] as const;

// Ya vio la bienvenida de cuenta nueva: si cierra la app a mitad del alta, vuelve directo a Tu perfil.
export const INTRO_SEEN_KEY = 'camina_intro_seen';

export function SetupProgress({ step, fill = 1, right }: { step: number; fill?: number; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 }}>
      <Image source={require('@/../assets/icon.png')} accessibilityLabel="Camina" style={{ width: 34, height: 34, borderRadius: 17 }} />
      <View style={{ flex: 1 }} accessible accessibilityLabel={`Paso ${step + 1} de ${SETUP_STEPS.length}: ${SETUP_STEPS[step]}`}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {SETUP_STEPS.map((_, i) => {
            const w = i < step ? 1 : i === step ? Math.max(0.2, Math.min(1, fill)) : 0;
            return (
              <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
                <View style={{ width: `${w * 100}%`, height: '100%', borderRadius: 3, backgroundColor: colors.mint }} />
              </View>
            );
          })}
        </View>
        <Text maxFontSizeMultiplier={1.2} style={{ color: colors.authMuted, fontSize: 11.5, fontWeight: '700', marginTop: 5, letterSpacing: 0.2 }}>
          Paso {step + 1} de {SETUP_STEPS.length} · {SETUP_STEPS[step]}
        </Text>
      </View>
      {right ?? null}
    </View>
  );
}
