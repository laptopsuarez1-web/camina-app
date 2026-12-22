import { useEffect } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Text } from '@/components/ui/Text';
import { Coin } from '@/components/ui/Coin';
import { Spin3D } from '@/components/ui/Spin3D';
import { BadgeBack } from '@/components/badges/BadgeShowcase';
import { BaifoMascot } from '@/components/ui/BaifoMascot';
import { PioneerBadge, PIONEER_EDGE, PIONEER_LOOK } from '@/components/badges/PioneerBadge';
import { buzz } from '@/lib/haptics';
import { Burst, display, Eyebrow, FlyingCoin, LinkButton, MainButton, Reveal, Stage, Stamp, usePalette, useTimeline } from '@/components/challenge/ChallengeCinematics';

// Aviso del lanzamiento oficial (15 dic 2026), una sola vez por persona, para quien ya tenía Camina antes (insignia Pionero).
// La insignia cae como un sello, chispas y confeti menta y morado, el Baifo festeja y la moneda de los 5 Puntos vuela a su
// lugar. Lo dispara LevelUpWatcher cuando user_badges trae 'pioneer'. Dev: /dev-festejos?e=pionero.
export type PioneerCinematic = { kind: 'pioneer'; points: number };

const SIZE = 136;
const SPARKS = [PIONEER_LOOK.ring[0], PIONEER_LOOK.ring[1], '#B7A6F0', '#FFFFFF'];

export function PioneerScene({ c, onDone }: { c: PioneerCinematic; onDone: () => void }) {
  const p = usePalette();
  const tl = useTimeline(3400);
  const stampAt = 650;
  const coinAt = 1650;
  useEffect(() => {
    if (tl.reduced) { buzz.success(); return; }
    buzz.light();
    tl.at(stampAt + 200, buzz.success);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const title = '¡Gracias por instalar Camina!';
  const sub = 'Desde hoy todo suma oficialmente. Empezamos todos de cero, y tú con ventaja.';
  return (
    <Stage tl={tl} night announce={`${title} ${sub} Ganaste la insignia Pionero y ${c.points} Puntos de regalo.`}
      confetti={{ at: stampAt + 150, palette: SPARKS }}>
      <Reveal tl={tl} delay={0}>
        <Eyebrow color={p.accent}>Camina ya es oficial</Eyebrow>
      </Reveal>
      <Reveal tl={tl} delay={180} pop from={0.7} style={{ marginTop: 10 }}>
        <Text style={{ ...display(30), color: p.text, textAlign: 'center', lineHeight: 36 }}>{title}</Text>
      </Reveal>

      <View style={{ width: SIZE + 140, height: SIZE + 50, alignItems: 'center', justifyContent: 'center', marginTop: 18 }}>
        <Burst tl={tl} delay={stampAt + 120} palette={SPARKS} count={20} radius={130} style={{ left: '50%', top: '44%' }} />
        <Stamp tl={tl} delay={stampAt}>
          <Spin3D size={SIZE} shape="seal" edge={PIONEER_EDGE} turns={2} rest={-14} drag={false} delay={stampAt}
            front={<PioneerBadge size={SIZE} label={false} glow={false} />}
            back={<BadgeBack size={SIZE} s={{ shape: 'seal', ring: [PIONEER_LOOK.ring[0], PIONEER_LOOK.ring[1]], back: ['PIONERO', 'Diciembre 2026'] }} />} />
        </Stamp>
        <Reveal tl={tl} delay={stampAt + 320} pop from={0.4} style={{ position: 'absolute', right: -4, bottom: -12, width: 66 }}>
          <BaifoMascot pose="festeja" height={94} />
        </Reveal>
        {/* La moneda de los Puntos sale de la insignia y baja a su ficha. */}
        <View style={{ position: 'absolute', left: '50%', bottom: -58 }}>
          <FlyingCoin tl={tl} delay={coinAt - 520} dx={0} dy={-120} size={26} onLand={() => buzz.light()} />
        </View>
      </View>

      <Reveal tl={tl} delay={stampAt + 500}>
        <Text style={{ fontSize: 15, color: p.muted, textAlign: 'center', marginTop: 14, lineHeight: 22, maxWidth: 310 }}>{sub}</Text>
      </Reveal>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        <Reveal tl={tl} delay={stampAt + 800} pop from={0.6}>
          <Chip bg={p.glass} line={p.glassLine}>
            <PioneerBadge size={22} label={false} glow={false} />
            <Text style={{ color: p.text, fontWeight: '800', fontSize: 13.5 }}>Insignia Pionero</Text>
          </Chip>
        </Reveal>
        <Reveal tl={tl} delay={coinAt} pop from={0.6}>
          <Chip bg={p.glass} line={p.glassLine}>
            <Coin size={18} />
            <Text style={{ color: p.text, fontWeight: '800', fontSize: 13.5 }}>+{c.points} Puntos de regalo</Text>
          </Chip>
        </Reveal>
      </View>

      <Reveal tl={tl} delay={coinAt + 350} dy={20} style={{ alignSelf: 'stretch', marginTop: 30 }}>
        <MainButton label="Empezar a caminar" onPress={onDone} />
        <LinkButton label="Ver mi insignia" color={p.muted} onPress={() => { onDone(); router.push('/(tabs)/insignias'); }} />
      </Reveal>
    </Stage>
  );
}

function Chip({ bg, line, children }: { bg: string; line: string; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: bg, borderWidth: 1, borderColor: line }}>
      {children}
    </View>
  );
}
