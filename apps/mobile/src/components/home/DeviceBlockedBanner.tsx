// Franja fija en Inicio para cuentas que no son dueñas del celular: no suman pasos ni Puntos desde este teléfono.
import { View, Linking } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { ShieldCheck } from '@/components/icons';
import { useDeviceStatus } from '@/store/useDeviceStatus';
import { colors } from '@/theme/tokens';
import { SUPPORT_EMAIL } from '@/constants/contact';

export function DeviceBlockedBanner() {
  const blocked = useDeviceStatus((s) => s.status === 'blocked');
  if (!blocked) return null;
  return (
    <View accessibilityRole="alert" className="mx-5 mb-4" style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: 20, backgroundColor: 'rgba(255,178,122,0.12)', borderWidth: 1, borderColor: 'rgba(255,178,122,0.45)' }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,178,122,0.18)', alignItems: 'center', justifyContent: 'center' }}>
        <ShieldCheck size={18} color={colors.warnSoft} />
      </View>
      <View style={{ flex: 1 }}>
        <Text className="text-text-light dark:text-text-dark" style={{ fontSize: 14.5, fontWeight: '800' }}>Este celular tiene otra cuenta de Camina</Text>
        <Text className="text-muted-light dark:text-muted-dark" style={{ fontSize: 13, lineHeight: 18, marginTop: 2 }}>
          En cada celular solo suma pasos una cuenta. Con esta cuenta no se suman pasos ni Puntos desde este teléfono. Entra con tu cuenta original.
        </Text>
        <Press accessibilityRole="button" onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Mi%20cuenta%20no%20suma%20pasos`)} hitSlop={8} style={{ alignSelf: 'flex-start', marginTop: 8 }}>
          <Text style={{ color: colors.warnSoft, fontSize: 13, fontWeight: '800' }}>¿Es un error? Escríbenos</Text>
        </Press>
      </View>
    </View>
  );
}
