import { Modal, View } from 'react-native';
import { LocalImage } from '@/components/ui/LocalImage';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, Polygon, RadialGradient, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Spin3D, type SpinShape } from '@/components/ui/Spin3D';
import { heavy } from '@/components/ruta/heavy';

const PIES = require('@/../assets/logo-pies-mint.png');
const SIZE = 210;

export type Showcase = {
  title: string; sub: string; detail: string;
  shape: SpinShape; ring: [string, string]; edge: [string, string];
  // La insignia de siempre, en grande y sin etiqueta.
  face: (size: number) => React.ReactNode;
  // Dorso: qué se logró y cuándo.
  back: [string, string];
  action?: { label: string; onPress: () => void };
};

// Dorso de una insignia, a cualquier tamaño (también lo usan los festejos).
export function BadgeBack({ s, size }: { s: Pick<Showcase, 'shape' | 'ring' | 'back'>; size: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ transform: [{ scale: size / SIZE }] }}><Back s={s} /></View>
    </View>
  );
}

function Back({ s }: { s: Pick<Showcase, 'shape' | 'ring' | 'back'> }) {
  const hex = s.shape === 'hex';
  return (
    <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        {hex ? (
          <>
            <Polygon points="50,2 92,26 92,74 50,98 8,74 8,26" fill={s.ring[1]} stroke={s.ring[1]} strokeWidth={4} strokeLinejoin="round" />
            <Polygon points="50,9 86,29.5 86,70.5 50,91 14,70.5 14,29.5" fill="#2A1258" />
          </>
        ) : (
          <>
            <Circle cx={50} cy={50} r={50} fill={s.ring[1]} />
            <Circle cx={50} cy={50} r={43} fill="#2A1258" />
            <Circle cx={50} cy={50} r={39} fill="none" stroke={s.ring[0]} strokeOpacity={0.5} strokeWidth={0.8} strokeDasharray="0.1 2.6" strokeLinecap="round" />
          </>
        )}
      </Svg>
      <LocalImage source={PIES} style={{ width: 58, height: 58, tintColor: s.ring[0] }} />
      <Text allowFontScaling={false} style={{ ...heavy(), color: s.ring[0], fontSize: 14, marginTop: 4, textAlign: 'center' }}>{s.back[0]}</Text>
      <Text allowFontScaling={false} style={{ color: '#fff', fontSize: 12.5, fontWeight: '700', marginTop: 2 }}>{s.back[1]}</Text>
    </View>
  );
}

// Vitrina: la insignia en grande y con volumen. Gira al abrir y se da vuelta con el dedo para ver el dorso.
export function BadgeShowcase({ s, onClose }: { s: Showcase; onClose: () => void }) {
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <LinearGradient colors={['#3a2668', '#1c1030', '#120a1e']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28 }}>
          <View style={{ width: SIZE * 1.9, height: SIZE * 1.75, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={SIZE * 1.9} height={SIZE * 1.9} style={{ position: 'absolute' }}>
              <Defs>
                <RadialGradient id="luz" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={s.ring[0]} stopOpacity={0.42} />
                  <Stop offset="1" stopColor={s.ring[0]} stopOpacity={0} />
                </RadialGradient>
                <RadialGradient id="piso" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
                  <Stop offset="1" stopColor="#000" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={SIZE * 0.95} cy={SIZE * 0.95} r={SIZE * 0.95} fill="url(#luz)" />
              <Ellipse cx={SIZE * 0.95} cy={SIZE * 1.6} rx={SIZE * 0.42} ry={SIZE * 0.07} fill="url(#piso)" />
            </Svg>
            <Spin3D size={SIZE} shape={s.shape} edge={s.edge} turns={2} rest={-24} front={s.face(SIZE)} back={<Back s={s} />} />
          </View>
          <Text style={{ color: s.ring[0], fontSize: 12, fontWeight: '800', letterSpacing: 1.4 }}>{s.sub.toUpperCase()}</Text>
          <Text style={{ ...heavy(), color: '#fff', fontSize: 27, lineHeight: 33, textAlign: 'center', marginTop: 6 }}>{s.title}</Text>
          <Text style={{ color: '#C4B8E8', fontSize: 14.5, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 300 }}>{s.detail}</Text>
          <Text style={{ color: '#9A8CC4', fontSize: 12.5, marginTop: 18 }}>Gírala con el dedo</Text>
          {s.action ? (
            <Press accessibilityRole="button" onPress={s.action.onPress} className="rounded-2xl items-center self-stretch" style={{ marginTop: 22, paddingVertical: 14, backgroundColor: 'rgba(255,255,255,0.1)' }}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{s.action.label}</Text>
            </Press>
          ) : null}
          <Press accessibilityRole="button" onPress={onClose} className="rounded-2xl items-center self-stretch" style={{ marginTop: 10, paddingVertical: 14, backgroundColor: '#1F7A66' }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>Listo</Text>
          </Press>
        </LinearGradient>
      </GestureHandlerRootView>
    </Modal>
  );
}
