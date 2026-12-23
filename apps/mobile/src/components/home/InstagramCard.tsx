import { View } from 'react-native';
import { LocalImage } from '@/components/ui/LocalImage';
import { LinearGradient } from 'expo-linear-gradient';
import { Instagram } from '@/components/icons';
import { heavy } from '@/components/ruta/heavy';
import { Press } from '@/components/ui/Press';
import { Text } from '@/components/ui/Text';
import { openLink } from '@/lib/open-link';

const ART = require('@/../assets/inicio/instagram.webp');

// Invita a seguir a Camina. El link web abre la app de Instagram si está instalada; si no, el navegador.
export function InstagramCard() {
  const open = () => { void openLink('https://www.instagram.com/camina_app'); };
  return (
    <Press accessibilityRole="link" accessibilityLabel="Síguenos en Instagram, camina_app" onPress={open} haptic="light"
      style={{ height: 176, marginHorizontal: 20, borderRadius: 26, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backgroundColor: '#3A1470' }}>
      <LinearGradient colors={['#2A0F66', '#6B2A9E', '#C2477F']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0.2 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <LocalImage source={ART} accessible={false} contentFit="contain" style={{ position: 'absolute', right: -4, bottom: 0, width: 200, height: 176 }} />
      <View style={{ flex: 1, justifyContent: 'center', paddingLeft: 16, width: 158 }}>
        <Text maxFontSizeMultiplier={1.15} style={{ ...heavy(), color: '#fff', fontSize: 19, lineHeight: 22 }}>SÍGUENOS EN INSTAGRAM</Text>
        <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ color: '#F1DDF8', fontSize: 13, fontWeight: '700', marginTop: 4 }}>@camina_app</Text>
        <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 14, backgroundColor: '#62F0B6' }}>
          <Instagram size={16} color="#14093a" />
          <Text maxFontSizeMultiplier={1.15} style={{ color: '#14093a', fontWeight: '800', fontSize: 13 }}>Seguir</Text>
        </View>
      </View>
    </Press>
  );
}
