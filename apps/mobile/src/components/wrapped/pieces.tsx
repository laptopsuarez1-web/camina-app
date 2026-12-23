import { type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { LocalImage } from '@/components/ui/LocalImage';
import Svg, { Path } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { WORDMARK_FAMILY } from '@/theme/fonts';

// Piezas del resumen del mes: números gigantes con sombra dura, stickers con borde, estrellas con picos y el Baifo.
// Colores propios de Camina (mint, morados, dorado) y nuestras dos letras: Plus Jakarta Sans y Montserrat Black (la del nombre CAMINA).

export const INK = '#1E1238'; // tinta oscura de los bordes y sombras duras
export const C = {
  mint: '#62F0B6', mintDeep: '#12281F', green: '#1F7A66',
  night: '#2A1A55', purple: '#5B31A3', violet: '#8B4FD1', lilac: '#C9ADF5', lavender: '#F4EFFF',
  ink: INK, dark: '#15141B', gold: '#F5C645', flame: '#F2985C', flameDeep: '#9A3F12', white: '#FFFFFF',
} as const;

// Montserrat Black: las cifras ~0,68 em de ancho, el punto de miles ~0,3 em.
export function fitGiant(text: string, base: number, maxW: number) {
  const w = [...text].reduce((a, ch) => a + (/[.,]/.test(ch) ? 0.3 : ch === ' ' ? 0.28 : ch === '%' ? 0.95 : ch === '/' ? 0.45 : /[0-9]/.test(ch) ? 0.68 : /[mwMW]/.test(ch) ? 1.02 : 0.8), 0);
  return Math.min(base, Math.floor(maxW / Math.max(w, 0.1)));
}

// Número (o palabra) gigante con una sombra dura desplazada, como un sticker impreso.
export function Giant({ text, size, color, shadow, depth, align = 'left' }: { text: string; size: number; color: string; shadow: string; depth?: number; align?: 'left' | 'center' }) {
  const d = depth ?? Math.max(3, Math.round(size * 0.055));
  const st = { fontFamily: WORDMARK_FAMILY, fontSize: size, lineHeight: Math.round(size * 1.08), letterSpacing: -size * 0.035, includeFontPadding: false, textAlign: align } as const;
  return (
    <View style={{ alignSelf: align === 'center' ? 'center' : 'flex-start', paddingRight: d, paddingBottom: d }}>
      <Text accessible={false} numberOfLines={1} style={[st, { position: 'absolute', left: d, top: d, color: shadow }]}>{text}</Text>
      <Text numberOfLines={1} style={[st, { color }]}>{text}</Text>
    </View>
  );
}

// Título grande en Plus Jakarta (los "Caminaste", "Tu día récord").
export function Title({ children, color, size = 30, style }: { children: ReactNode; color: string; size?: number; style?: object }) {
  return <Text style={[{ fontSize: size, fontWeight: '800', color, letterSpacing: -0.8, lineHeight: Math.round(size * 1.12) }, style]}>{children}</Text>;
}
export function Body({ children, color, size = 15, style }: { children: ReactNode; color: string; size?: number; style?: object }) {
  return <Text style={[{ fontSize: size, fontWeight: '600', color, lineHeight: Math.round(size * 1.38) }, style]}>{children}</Text>;
}

// Cualquier bloque con sombra dura detrás (borde oscuro + copia corrida unos px), como los stickers.
export function Hard({ children, radius = 22, offset = 5, shadow = INK, style }: { children: ReactNode; radius?: number; offset?: number; shadow?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style}>
      <View style={{ position: 'absolute', left: offset, top: offset, right: -offset, bottom: -offset, borderRadius: radius, backgroundColor: shadow }} />
      {children}
    </View>
  );
}

// Etiqueta tipo sticker: píldora con borde oscuro, sombra dura y mayúsculas ("¡RÉCORD!", "IMPARABLE").
export function Tag({ text, bg, fg = INK, border = INK, size = 13 }: { text: string; bg: string; fg?: string; border?: string; size?: number }) {
  return (
    <Hard radius={99} offset={3} shadow={border} style={{ alignSelf: 'flex-start' }}>
      <View style={{ backgroundColor: bg, borderRadius: 99, borderWidth: 2.5, borderColor: border, paddingHorizontal: size * 0.95, paddingVertical: size * 0.38 }}>
        <Text style={{ fontSize: size, fontWeight: '800', color: fg, letterSpacing: 1.1 }}>{text}</Text>
      </View>
    </Hard>
  );
}

// Estrella de muchos picos (sello). Con hijos en el centro.
function burstPath(size: number, points: number, inner: number) {
  const c = size / 2;
  const R = c - 3;
  const r = R * inner;
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? R : r;
    d += `${i === 0 ? 'M' : 'L'}${(c + Math.cos(a) * rad).toFixed(2)} ${(c + Math.sin(a) * rad).toFixed(2)} `;
  }
  return `${d}Z`;
}
export function Starburst({ size, color, stroke = INK, points = 16, inner = 0.8, children, shadow = true }: { size: number; color: string; stroke?: string; points?: number; inner?: number; children?: ReactNode; shadow?: boolean }) {
  const d = burstPath(size, points, inner);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size + 5} height={size + 5} style={{ position: 'absolute', left: 0, top: 0 }}>
        {shadow ? <Path d={d} fill={stroke} transform="translate(4 4)" /> : null}
        <Path d={d} fill={color} stroke={stroke} strokeWidth={2.5} strokeLinejoin="round" />
      </Svg>
      {children}
    </View>
  );
}

// Brillo de cuatro puntas.
export function Spark({ size = 22, color = C.white, stroke = INK }: { size?: number; color?: string; stroke?: string }) {
  const s = size;
  const d = `M${s / 2} 1 C${s * 0.56} ${s * 0.38} ${s * 0.62} ${s * 0.44} ${s - 1} ${s / 2} C${s * 0.62} ${s * 0.56} ${s * 0.56} ${s * 0.62} ${s / 2} ${s - 1} C${s * 0.44} ${s * 0.62} ${s * 0.38} ${s * 0.56} 1 ${s / 2} C${s * 0.38} ${s * 0.44} ${s * 0.44} ${s * 0.38} ${s / 2} 1 Z`;
  return (
    <Svg width={s} height={s}>
      <Path d={d} fill={color} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

// Hoja de calendario del día récord: argollas arriba, franja morada con el mes y el número gigante.
export function CalendarLeaf({ month, day, size = 190 }: { month: string; day: number; size?: number }) {
  const band = Math.round(size * 0.27);
  return (
    <Hard radius={22} offset={7} style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: 22, borderWidth: 3, borderColor: INK, backgroundColor: C.white, overflow: 'hidden' }}>
        <View style={{ height: band, backgroundColor: C.purple, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderColor: INK }}>
          <Text style={{ fontSize: size * 0.1, fontWeight: '800', letterSpacing: 2.4, color: C.white }}>{month.toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: WORDMARK_FAMILY, fontSize: size * 0.48, lineHeight: size * 0.56, color: INK, letterSpacing: -2, includeFontPadding: false }}>{day}</Text>
        </View>
      </View>
      {/* Argollas */}
      {[0.28, 0.72].map((x) => (
        <View key={x} style={{ position: 'absolute', left: size * x - 7, top: -10, width: 14, height: 24, borderRadius: 7, backgroundColor: C.lavender, borderWidth: 3, borderColor: INK }} />
      ))}
    </Hard>
  );
}

const BAIFO = {
  camina: { src: require('@/../assets/baifo/camina.webp'), ratio: 284 / 420 },
  festeja: { src: require('@/../assets/baifo/festeja.webp'), ratio: 287 / 420 },
  asoma: { src: require('@/../assets/baifo/asoma.webp'), ratio: 366 / 300 },
  sentado: { src: require('@/../assets/baifo/sentado.webp'), ratio: 300 / 360 },
} as const;
export function Baifo({ pose, height, flip }: { pose: keyof typeof BAIFO; height: number; flip?: boolean }) {
  return <LocalImage accessible={false} source={BAIFO[pose].src} contentFit="contain" style={{ height, width: height * BAIFO[pose].ratio, transform: flip ? [{ scaleX: -1 }] : undefined }} />;
}

// Equivalencia de la distancia del mes con un trayecto que se conoce, saliendo de Tarija (distancias por carretera aproximadas).
const TRAYECTOS = [
  { to: 'Sucre', km: 413 },
  { to: 'Yacuiba', km: 236 },
  { to: 'Padcaya', km: 50 },
  { to: 'San Lorenzo', km: 15 },
];
export function kmEquivalence(km: number): string {
  for (const t of TRAYECTOS) {
    if (km >= t.km * 0.9) {
      const times = Math.floor(km / t.km);
      if (km < t.km * 1.15) return `Es como ir de Tarija a ${t.to}, a pie.`;
      if (times >= 2) return `Es como ir de Tarija a ${t.to} ${times} veces, a pie.`;
      return `Es más que ir de Tarija a ${t.to}, a pie.`;
    }
  }
  const canchas = Math.max(1, Math.round((km * 1000) / 105));
  return canchas === 1 ? 'Es el largo de una cancha de fútbol.' : `Son ${canchas.toLocaleString('es-BO')} canchas de fútbol, una detrás de otra.`;
}
