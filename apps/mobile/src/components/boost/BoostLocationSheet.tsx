// Antes de la ventana del sistema: para qué usamos la ubicación en Pasos dobles (solo mientras dure, nada de "siempre").
import { View, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { MapPin, Check } from '@/components/icons';
import { colors } from '@/theme/tokens';
import { requestLocationPermission } from '@/lib/location-permission';

const MINT = colors.mint;

export function BoostLocationSheet({ placeName, onClose, onGranted }: { placeName: string; onClose: () => void; onGranted: () => void }) {
  const insets = useSafeAreaInsets();
  async function allow() {
    const r = await requestLocationPermission();
    if (r.status === 'granted') onGranted();
    else if (!r.canAskAgain) Linking.openSettings();
  }
  const points = [
    'Solo mientras tengas pasos dobles activos.',
    'Se apaga sola al salir de la zona.',
    'No guardamos tu recorrido: solo si estás adentro o afuera.',
  ];
  return (
    <View style={{ position: 'absolute', inset: 0, justifyContent: 'flex-end' }}>
      <Pressable accessibilityLabel="Cerrar" onPress={onClose} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,5,14,0.7)' }} />
      <View style={{ backgroundColor: colors.dark.card, borderTopLeftRadius: 30, borderTopRightRadius: 30, borderWidth: 1, borderColor: colors.dark.line, paddingHorizontal: 22, paddingTop: 12, paddingBottom: insets.bottom + 18 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.dark.line, marginBottom: 20 }} />
        <View style={{ alignSelf: 'center', width: 76, height: 76, borderRadius: 38, backgroundColor: colors.mintDark, borderWidth: 1.5, borderColor: colors.mintInk, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: 96, height: 96, borderRadius: 48, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(98,240,182,0.45)' }} />
          <MapPin size={34} color={MINT} />
        </View>
        <Text accessibilityRole="header" style={{ color: colors.dark.text, fontSize: 22, fontWeight: '800', textAlign: 'center', marginTop: 22, letterSpacing: -0.3 }}>
          ¿Estás en {placeName}?
        </Text>
        <Text style={{ color: colors.dark.muted, fontSize: 14.5, lineHeight: 21, textAlign: 'center', marginTop: 6 }}>
          Para sumar doble necesitamos ver que estás en la zona. Elige «Mientras se usa la app».
        </Text>
        <View style={{ marginTop: 18, gap: 10 }}>
          {points.map((t) => (
            <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: MINT, alignItems: 'center', justifyContent: 'center' }}>
                <Check size={13} color={colors.mintDark} />
              </View>
              <Text style={{ color: colors.dark.text, fontSize: 14, flex: 1 }}>{t}</Text>
            </View>
          ))}
        </View>
        <Press accessibilityRole="button" onPress={allow} style={{ marginTop: 24, backgroundColor: MINT, borderRadius: 16, paddingVertical: 16, alignItems: 'center' }}>
          <Text style={{ color: '#14093a', fontSize: 16, fontWeight: '800' }}>Activar ubicación</Text>
        </Press>
        <Press accessibilityRole="button" onPress={onClose} style={{ marginTop: 6, paddingVertical: 12, alignItems: 'center' }}>
          <Text style={{ color: colors.dark.muted, fontSize: 15, fontWeight: '700' }}>Ahora no</Text>
        </Press>
      </View>
    </View>
  );
}
