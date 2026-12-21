import { Redirect, useLocalSearchParams, router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { AmbientBackground } from '@/components/ui/AmbientBackground';
import { TabGlyph, type TabKind } from '@/components/ui/TabGlyph';
import { Bell, Calendar, Flame, Gift, IconBubble, MapPin, Search, Share2, Target, Trophy, Users } from '@/components/icons';
import { MonthPodiumScene } from '@/components/celebrations/MonthPodiumScene';
import { PioneerScene } from '@/components/celebrations/PioneerScene';
import { ShareFrame, WrappedViewer } from '@/components/share/WrappedViewer';
import { slideIds } from '@/components/wrapped/slides';
import type { WrappedData } from '@/components/wrapped/types';
import { GroupCreatedScene, GroupGoalScene, GroupJoinedScene, GroupWeekScene, RankingResultScene, StreakScene, StreakWeekScene } from '@/components/celebrations/RingScenes';

// Solo en desarrollo: muestra cada festejo con datos de ejemplo para revisarlo (y grabarlo) sin tener que provocarlo de verdad.
// /dev-festejos?e=resumen-mes | pionero | ranking-podio | podio-mes | ranking-top10 | grupo-semana | grupo-meta | grupo-unirse | grupo-crear | iconos

const P = (id: string, name: string) => ({ id, name, photoUrl: null });
const yo = P('yo', 'Valentina');
const gente = [P('a', 'Ana Rojas'), P('j', 'Joaquín Vargas'), P('l', 'Lucía Mamani'), P('s', 'Sebastián Choque'), P('c', 'Camila Flores'), P('d', 'Diego Cruz')];

const ESCENAS: Record<string, (onDone: () => void) => React.ReactNode> = {
  'ranking-podio': (d) => <RankingResultScene onDone={d} c={{ kind: 'ranking-result', position: 2, steps: 64820, weekLabel: '17 al 23 de nov', me: yo, podium: [{ ...gente[1], steps: 71230 }, { ...yo, steps: 64820 }, { ...gente[0], steps: 58410 }] }} />,
  pionero: (d) => <PioneerScene onDone={d} c={{ kind: 'pioneer', points: 0 }} />,
  'podio-mes': (d) => <MonthPodiumScene onDone={d} c={{ kind: 'month-podium', position: 1, month: '2026-11-01' }} />,
  'ranking-top10': (d) => <RankingResultScene onDone={d} c={{ kind: 'ranking-result', position: 7, steps: 48930, weekLabel: '17 al 23 de nov', me: yo, podium: [{ ...gente[1], steps: 71230 }, { ...gente[2], steps: 66010 }, { ...gente[0], steps: 58410 }] }} />,
  'grupo-semana': (d) => <GroupWeekScene onDone={d} c={{ kind: 'group-week', name: 'Caminantes del centro', weekLabel: '17 al 23 de nov', podium: [{ ...gente[4], steps: 66160 }, { ...yo, steps: 63530 }, { ...gente[3], steps: 54870 }], meId: 'yo', myRank: 2, mySteps: 63530, members: 7, total: 426850, onOpen: () => {} }} />,
  'grupo-meta': (d) => <GroupGoalScene onDone={d} c={{ kind: 'group-goal', name: 'Los del Molino', total: 152400, target: 150000, people: [{ ...gente[0], steps: 48120 }, { ...yo, steps: 41200 }, { ...gente[1], steps: 36900 }, { ...gente[2], steps: 26180 }] }} />,
  'grupo-unirse': (d) => <GroupJoinedScene onDone={d} c={{ kind: 'group-joined', name: 'Caminantes del centro', me: yo, others: gente, total: 7, goalText: 'Meta de la semana: 300.000 pasos entre todos.' }} />,
  'racha-30': (d) => <StreakScene onDone={d} c={{ kind: 'streak-milestone', days: 30 }} />,
  'racha-semana': (d) => <StreakWeekScene onDone={d} c={{ kind: 'streak-week', weeks: 3, points: 0 }} />,
  // Las imágenes que se comparten de cada lámina (9:16), una debajo de otra.
  'resumen-mes-imagenes': () => <ScrollView contentContainerStyle={{ gap: 12, padding: 12 }}>{slideIds(DEMO_WRAPPED).map((id) => <ShareFrame key={id} id={id} data={DEMO_WRAPPED} name="Valentina" />)}</ScrollView>,
  'resumen-mes-flojo': (d) => <WrappedViewer visible onClose={d} data={DEMO_FLOJO} firstName={null} />,
  'resumen-mes': (d) => <WrappedViewer visible onClose={d} data={DEMO_WRAPPED} firstName="Valentina" />,
  'grupo-crear': (d) => <GroupCreatedScene onDone={d} c={{ kind: 'group-created', name: 'Los del Molino', me: yo, code: 'K7Q2M', target: 150000, onInvite: () => {} }} />,
};


// Resumen del mes de ejemplo: diciembre, desde el 15 (como el primer mes real, después del reinicio del lanzamiento).
const DEMO_STEPS = [5200, 7400, 6900, 3100, 8200, 17230, 4800, 7100, 6600, 9800, 7300, 6200, 11200, 8800, 6400, 7900, 6800];
const DEMO_WRAPPED: WrappedData = (() => {
  const calendar = Array.from({ length: 31 }, (_, i) => {
    const day = i + 1;
    const steps = day >= 15 ? DEMO_STEPS[day - 15] : 0;
    return { key: `2026-12-${String(day).padStart(2, '0')}`, day, steps, before: day < 15, met: day >= 15 && steps >= 6000 };
  });
  const steps = DEMO_STEPS.reduce((a, b) => a + b, 0);
  return {
    year: 2026, monthIndex: 11, monthName: 'diciembre', nextMonthName: 'enero', prevMonthName: 'noviembre',
    steps, prevSteps: null, trendPct: null, avgPerDay: Math.round(steps / 17), km: (steps * 0.762) / 1000, kcal: Math.round(steps * 0.04), minutes: Math.round(steps / 100),
    days: 17, daysMet: calendar.filter((c) => c.met).length, daysActive: 17, best: { key: '2026-12-20', steps: 17230 }, calendar, firstWeekday: 1, goal: 6000,
    run: { length: 10, from: '2026-12-22', to: '2026-12-31' },
    rank: { weekStart: '2026-12-21', weekEnd: '2026-12-27', position: 12, participants: 318 },
    community: { position: 81, participants: 489 },
    points: { steps: 140, bonus: 25, total: 165 }, nextGoal: 7500,
  };
})();

// Mes flojo: pocos días, sin racha, sin dato de comunidad (para revisar que nada quede raro).
const DEMO_FLOJO: WrappedData = {
  ...DEMO_WRAPPED,
  steps: 9400, avgPerDay: 553, km: 7.2, kcal: 376, minutes: 94, daysMet: 1, daysActive: 3, goal: 5000, nextGoal: 5000,
  best: { key: '2026-12-16', steps: 5100 }, run: { length: 1, from: '2026-12-16', to: '2026-12-16' }, rank: null, community: null, points: { steps: 5, bonus: 0, total: 5 },
  calendar: DEMO_WRAPPED.calendar.map((c) => ({ ...c, steps: c.day === 16 ? 5100 : c.day === 20 ? 2800 : c.day === 27 ? 1500 : 0, met: c.day === 16 })),
};

const TABS: TabKind[] = ['home', 'activity', 'groups', 'events', 'canjes'];

function Iconos() {
  const [tick, setTick] = useState(0);
  return (
    <View style={{ flex: 1 }}>
      <AmbientBackground />
      <ScrollView contentContainerStyle={{ padding: 24, gap: 28, paddingTop: 60 }}>
        <Text style={{ fontSize: 22, fontWeight: '800' }}>Íconos de línea</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 22 }}>
          {[Bell, Calendar, Flame, Gift, MapPin, Search, Share2, Target, Trophy, Users].map((I, i) => <I key={i} size={26} color="#8B4FD1" />)}
        </View>
        <Text style={{ fontSize: 22, fontWeight: '800' }}>Fichas</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          <IconBubble icon={Users} tone="purple" />
          <IconBubble icon={Flame} tone="orange" />
          <IconBubble icon={Trophy} tone="gold" />
          <IconBubble icon={Gift} tone="aqua" />
          <IconBubble icon={Target} tone="mint" />
          <IconBubble icon={Bell} tone="red" />
        </View>
        <Text style={{ fontSize: 22, fontWeight: '800' }}>Barra de abajo</Text>
        <Press onPress={() => setTick((t) => t + 1)} style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 14, borderRadius: 24, backgroundColor: 'rgba(139,79,209,0.08)' }}>
          {TABS.map((k, i) => <TabGlyph key={k} kind={k} focused={i === 2} tick={tick} color={i === 2 ? '#8B4FD1' : '#9A8FB3'} />)}
        </Press>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 14, borderRadius: 24, backgroundColor: 'rgba(139,79,209,0.08)' }}>
          {TABS.map((k) => <TabGlyph key={k} kind={k} focused color="#62F0B6" />)}
        </View>
      </ScrollView>
    </View>
  );
}

export default function DevFestejos() {
  const { e } = useLocalSearchParams<{ e?: string }>();
  const [vuelta, setVuelta] = useState(0);
  if (!__DEV__) return <Redirect href="/" />;
  if (e === 'iconos') return <Iconos />;
  const escena = e ? ESCENAS[e] : undefined;
  if (escena) return <View key={vuelta} style={{ flex: 1 }}>{escena(() => setVuelta((v) => v + 1))}</View>;
  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 12, paddingTop: 60 }}>
      {[...Object.keys(ESCENAS), 'iconos'].map((k) => (
        <Press key={k} onPress={() => router.setParams({ e: k })} style={{ padding: 14, borderRadius: 14, backgroundColor: 'rgba(139,79,209,0.1)' }}>
          <Text style={{ fontWeight: '700' }}>{k}</Text>
        </Press>
      ))}
    </ScrollView>
  );
}
