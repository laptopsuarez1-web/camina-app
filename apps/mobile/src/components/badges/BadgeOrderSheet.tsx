import { useState } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { SwipeSheet } from '@/components/ui/SwipeSheet';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Spinner } from '@/components/ui/Spinner';
import { ChevronDown, ChevronUp, Plus, X } from '@/components/icons';
import { RutaRing } from '@/components/ruta/RutaRing';
import { LocalBadge } from './LocalBadge';
import { PodiumBadge } from './PodiumBadge';
import { MonthPodiumBadge } from './MonthPodiumBadge';
import { PioneerBadge } from './PioneerBadge';
import { TreeBadge } from './TreeBadge';
import { allBadges, chosenKeys, MAX_PROFILE_BADGES, profileBadges, useSetFeaturedBadge, type ProfileBadge, type UserBadges } from '@/hooks/useBadges';
import { rutaMonthName, rutaMonthShort } from '@/hooks/useRuta';
import { friendlyServerError } from '@/lib/errors';

const MINT = '#62F0B6';

function Thumb({ b }: { b: ProfileBadge }) {
  if (b.kind === 'pionero') return <PioneerBadge size={40} label={false} glow={false} />;
  if (b.kind === 'arbol') return <TreeBadge size={40} label={false} glow={false} year={b.year} />;
  if (b.kind === 'mes') return <MonthPodiumBadge position={b.podium.position} month={b.podium.month} size={40} label={false} />;
  if (b.kind === 'podio') return <PodiumBadge position={b.podium.position} size={40} label={false} />;
  if (b.kind === 'ruta') return <RutaRing size={42} done={3} month={rutaMonthShort(b.month)} glow={false} themeMonth={b.month} />;
  return <LocalBadge logoUrl={b.local.logo_url} name={b.local.name} level={b.local.level} size={40} />;
}
function labelOf(b: ProfileBadge): string {
  if (b.kind === 'pionero') return 'Pionero · desde antes del lanzamiento';
  if (b.kind === 'arbol') return `Árbol encendido ${b.year}${b.group ? ` · ${b.group}` : ''}`;
  if (b.kind === 'mes') return `Ranking mensual · ${b.podium.position}.º · ${rutaMonthName(b.podium.month)}`;
  if (b.kind === 'podio') return `Ranking semanal · ${b.podium.position}.º lugar`;
  if (b.kind === 'ruta') return `Ruta de ${rutaMonthName(b.month)}`;
  return b.local.name;
}

function RowBtn({ label, onPress, disabled, children }: { label: string; onPress: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Press accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={4} haptic="selection"
      style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', opacity: disabled ? 0.3 : 1 }}>
      {children}
    </Press>
  );
}

// "Elegir y ordenar": qué insignias salen en tu perfil (hasta 5) y en qué orden. Se guarda al tocar Listo.
export function BadgeOrderSheet({ badges, onClose }: { badges: UserBadges; onClose: () => void }) {
  const all = allBadges(badges);
  const byKey = new Map(all.map((b) => [b.key, b]));
  const initial = chosenKeys(badges.featured).filter((k) => byKey.has(k)).length
    ? chosenKeys(badges.featured).filter((k) => byKey.has(k))
    : profileBadges(badges).map((b) => b.key);
  const [keys, setKeys] = useState<string[]>(initial);
  const save = useSetFeaturedBadge();
  const rest = all.filter((b) => !keys.includes(b.key));
  const move = (i: number, d: -1 | 1) => setKeys((ks) => { const n = [...ks]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });

  async function done() {
    try {
      await save.mutateAsync(keys.length ? keys.join(',') : null);
      onClose();
    } catch (e) {
      Alert.alert('No se pudo guardar', friendlyServerError(e, 'Intenta de nuevo.'));
    }
  }
  const Row = ({ b, children }: { b: ProfileBadge; children: React.ReactNode }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
      <View style={{ width: 48, alignItems: 'center' }}><Thumb b={b} /></View>
      <Text numberOfLines={2} style={{ flex: 1, color: '#fff', fontSize: 14, fontWeight: '700' }}>{labelOf(b)}</Text>
      {children}
    </View>
  );
  return (
    <SwipeSheet visible onClose={onClose}>
      <View style={{ padding: 20, paddingTop: 10, flexShrink: 1 }}>
        <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800', textAlign: 'center' }}>Elegir y ordenar</Text>
        <Text style={{ color: '#C4B8E8', fontSize: 13, textAlign: 'center', marginTop: 4 }}>Las de arriba salen en tu perfil, de izquierda a derecha. Hasta {MAX_PROFILE_BADGES}.</Text>
        <ScrollView style={{ flexShrink: 1, marginTop: 10 }} showsVerticalScrollIndicator={false}>
          <Text style={{ color: MINT, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, marginTop: 6 }}>EN TU PERFIL ({keys.length}/{MAX_PROFILE_BADGES})</Text>
          {keys.length === 0 ? <Text style={{ color: '#8E82AE', fontSize: 13, paddingVertical: 10 }}>Ninguna. Si no eliges, se muestran las más recientes.</Text> : null}
          {keys.map((k, i) => {
            const b = byKey.get(k);
            return b ? (
              <Row key={k} b={b}>
                <RowBtn label="Subir" disabled={i === 0} onPress={() => move(i, -1)}><ChevronUp size={18} color="#fff" /></RowBtn>
                <RowBtn label="Bajar" disabled={i === keys.length - 1} onPress={() => move(i, 1)}><ChevronDown size={18} color="#fff" /></RowBtn>
                <RowBtn label="Quitar del perfil" onPress={() => setKeys((ks) => ks.filter((x) => x !== k))}><X size={16} color="#fff" /></RowBtn>
              </Row>
            ) : null;
          })}
          {rest.length ? <Text style={{ color: '#C4B8E8', fontSize: 12, fontWeight: '800', letterSpacing: 1.2, marginTop: 16 }}>OTRAS INSIGNIAS</Text> : null}
          {rest.map((b) => (
            <Row key={b.key} b={b}>
              <RowBtn label="Agregar al perfil" disabled={keys.length >= MAX_PROFILE_BADGES} onPress={() => setKeys((ks) => [...ks, b.key])}><Plus size={18} color={MINT} /></RowBtn>
            </Row>
          ))}
        </ScrollView>
        <Press accessibilityRole="button" onPress={done} disabled={save.isPending} haptic="light"
          style={{ marginTop: 14, borderRadius: 16, paddingVertical: 14, alignItems: 'center', backgroundColor: '#1F7A66' }}>
          {save.isPending ? <Spinner color="#fff" /> : <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>Listo</Text>}
        </Press>
      </View>
    </SwipeSheet>
  );
}
