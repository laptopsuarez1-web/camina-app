import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgLinear, Path, Rect, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { useSeason } from '@/hooks/useSeason';
import { useBoostPlaces } from '@/hooks/useBoosts';
import { boliviaDay } from '@/lib/bolivia';
import { localDay } from '@/lib/format';
import { DAILY_POINTS_CAP, POINTS_PER_STEP_UNIT } from '@/constants/business-rules';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fecha = (iso: string) => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;
const diasEntre = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000);
const hora = (iso: string) => {
  const d = new Date(iso);
  const h = (d.getUTCHours() + 20) % 24; // hora de Bolivia (UTC-4)
  const m = d.getUTCMinutes();
  return m ? `${h}:${String(m).padStart(2, '0')}` : `${h}:00`;
};
const conLa = (n: string) => (/^plaza|^plazuela/i.test(n) ? `la ${n}` : n);
const listaY = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

// Caja de regalo dibujada.
export function GiftIcon({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <SvgLinear id="gift-b" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FF6B70" />
          <Stop offset="1" stopColor="#B81D33" />
        </SvgLinear>
        <SvgLinear id="gift-r" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE6A0" />
          <Stop offset="1" stopColor="#E6A532" />
        </SvgLinear>
      </Defs>
      <Rect x={8} y={21} width={32} height={22} rx={4} fill="url(#gift-b)" />
      <Rect x={5} y={15} width={38} height={9} rx={3.5} fill="#FF7A7E" />
      <Rect x={21} y={15} width={6} height={28} fill="url(#gift-r)" />
      <Path d="M24 15 C 18 6 9 8 12 13 C 14 16 20 15.5 24 15 Z" fill="url(#gift-r)" />
      <Path d="M24 15 C 30 6 39 8 36 13 C 34 16 28 15.5 24 15 Z" fill="url(#gift-r)" />
      <Rect x={8} y={24} width={32} height={3} fill="#000" opacity={0.12} />
    </Svg>
  );
}

// Guirnalda de luces que cuelga del borde de arriba de la tarjeta.
const BULBS = ['#FF5D6A', '#FFD166', '#62F0B6', '#8FB8FF', '#FF9AD1'];
function LightsString() {
  const n = 13;
  return (
    <Svg width="100%" height={18} viewBox="0 0 260 18" preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
      <Path d="M0 2 Q 10 9 20 4 T 40 4 T 60 4 T 80 4 T 100 4 T 120 4 T 140 4 T 160 4 T 180 4 T 200 4 T 220 4 T 240 4 T 260 2" stroke="#F4D58D" strokeOpacity={0.45} strokeWidth={1} fill="none" />
      {Array.from({ length: n }, (_, i) => {
        const x = 10 + i * 20;
        return <Circle key={i} cx={x} cy={8.5} r={2.6} fill={BULBS[i % BULBS.length]} />;
      })}
    </Svg>
  );
}

// "Aguinaldo de Camina": un día doble para todos (el 25 de diciembre). La fecha la pone el servidor (migración 0172).
// Antes del día avisa cuánto falta; el mismo día dice que hoy los pasos valen el doble. Después no se muestra.
// Si ese día hay Pasos dobles en plazas (boost_places), las nombra: ahí se suma todavía más.
export function AguinaldoCard() {
  const { data: season } = useSeason();
  const { data: places } = useBoostPlaces();
  const dd = season?.double_day;
  if (!dd) return null;
  const hoy = localDay();
  const faltan = diasEntre(hoy, dd.day);
  if (faltan < 0) return null;
  const today = dd.today || faltan === 0;
  const per = (POINTS_PER_STEP_UNIT / 2).toLocaleString('es-BO');
  const plazas = (places ?? []).filter((p) => boliviaDay(new Date(p.starts_at)) === dd.day);
  const plazasTxt = plazas.length
    ? `En ${listaY(plazas.map((p) => conLa(p.name)))}, de ${hora(plazas[0].starts_at)} a ${hora(plazas[0].ends_at)}, cada ${plazas[0].steps_per_point.toLocaleString('es-BO')} pasos suman 1 Punto más.`
    : null;
  return (
    <View
      accessible
      accessibilityLabel={`${today ? `Hoy es el ${dd.label}: tus pasos valen el doble` : `${dd.label}: el ${fecha(dd.day)} tus pasos valen el doble`}. ${plazasTxt ?? ''}`}
      className="mx-5 mb-4 rounded-3xl overflow-hidden"
      style={{ borderWidth: 1, borderColor: 'rgba(255,209,102,0.28)' }}
    >
      <LinearGradient colors={today ? ['#8A1A36', '#4A1450', '#200A52'] : ['#5A1A48', '#2E1252', '#1B0A47']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <LightsString />
      <View className="flex-row items-center" style={{ gap: 14, paddingHorizontal: 16, paddingTop: 22, paddingBottom: plazasTxt ? 10 : 16 }}>
        <GiftIcon size={52} />
        <View className="flex-1">
          <Text style={{ color: '#FFD166', fontSize: 11.5, fontWeight: '800', letterSpacing: 1.2 }}>{dd.label.toUpperCase()}</Text>
          <Text style={{ color: '#fff', fontSize: 17, fontWeight: '800', marginTop: 2, lineHeight: 21 }}>
            {today ? '¡Hoy tus pasos valen el doble!' : `El ${fecha(dd.day)} tus pasos valen el doble`}
          </Text>
          <Text style={{ color: '#E6DBF7', fontSize: 12.5, lineHeight: 17, marginTop: 3 }}>
            Cada {per} pasos, 1 Punto, hasta {DAILY_POINTS_CAP * 2} Puntos {today ? 'hasta medianoche' : 'ese día'}. Es para todos: sal a caminar en familia.
          </Text>
        </View>
        <View className="items-center justify-center rounded-2xl" style={{ minWidth: 54, paddingVertical: 8, paddingHorizontal: 8, backgroundColor: today ? '#FFD166' : 'rgba(255,255,255,0.1)' }}>
          {today ? (
            <Text style={{ color: '#3B1450', fontSize: 21, fontWeight: '900' }}>x2</Text>
          ) : (
            <>
              <Text style={{ color: '#fff', fontSize: 21, fontWeight: '900', lineHeight: 23 }}>{faltan}</Text>
              <Text style={{ color: '#E6DBF7', fontSize: 10.5, fontWeight: '700' }}>{faltan === 1 ? 'día' : 'días'}</Text>
            </>
          )}
        </View>
      </View>
      {plazasTxt ? (
        <View className="flex-row items-center" style={{ gap: 8, marginHorizontal: 12, marginBottom: 12, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 14, backgroundColor: 'rgba(98,240,182,0.12)', borderWidth: 1, borderColor: 'rgba(98,240,182,0.28)' }}>
          <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, backgroundColor: '#62F0B6' }}>
            <Text style={{ color: '#12382A', fontSize: 10.5, fontWeight: '900' }}>+x2</Text>
          </View>
          <Text style={{ flex: 1, color: '#CFF5E4', fontSize: 12, lineHeight: 16, fontWeight: '600' }}>{plazasTxt}</Text>
        </View>
      ) : null}
    </View>
  );
}
