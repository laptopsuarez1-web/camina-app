import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { Spinner } from '@/components/ui/Spinner';
import { Check, Clock, Footprints, MapPin } from '@/components/icons';
import { FlameArt } from '@/components/share/art';
import { WORDMARK_FAMILY } from '@/theme/fonts';
import { fmtInt, fmtKm, rangeLabel } from '@/lib/share-stats';
import { Enter, Float, Spin, Twinkle, useMotionOn, useRoll } from '@/components/wrapped/motion';
import { Baifo, Body, C, CalendarLeaf, Giant, Hard, INK, Spark, Starburst, Tag, Title, fitGiant, kmEquivalence } from '@/components/wrapped/pieces';
import type { WrappedData } from '@/components/wrapped/types';

// Las láminas del resumen del mes. Cada una tiene su color de fondo a pantalla completa: al pasar de una a otra,
// el color nuevo se abre en círculo desde donde tocó la persona y recién ahí entra el contenido.
// Primero el movimiento y el hábito (pasos, récord, racha, calendario, comunidad, cuerpo, meta); los Puntos van solo
// como un sticker más en el álbum del cierre.
export type SlideId = 'intro' | 'steps' | 'record' | 'streak' | 'calendar' | 'community' | 'body' | 'goal' | 'outro';

export type SlideTheme = {
  bg: string; // fondo a pantalla completa
  fg: string; // texto, barras de arriba y logo
  sub: string; // texto secundario
  btnBg: string; // botón Compartir
  btnFg: string;
  confetti?: boolean;
};

export const THEMES: Record<SlideId, SlideTheme> = {
  intro: { bg: C.night, fg: C.lavender, sub: '#C9B8EE', btnBg: C.mint, btnFg: C.mintDeep },
  steps: { bg: C.purple, fg: C.white, sub: '#E3D6FA', btnBg: C.mint, btnFg: C.mintDeep },
  record: { bg: C.mint, fg: C.mintDeep, sub: '#1D4A3C', btnBg: INK, btnFg: C.mint, confetti: true },
  streak: { bg: C.dark, fg: C.white, sub: '#B9B2CC', btnBg: C.flame, btnFg: INK },
  calendar: { bg: C.lilac, fg: INK, sub: '#3D2A66', btnBg: INK, btnFg: C.lilac },
  community: { bg: C.violet, fg: C.white, sub: '#F0E6FF', btnBg: C.white, btnFg: C.purple },
  body: { bg: C.mintDeep, fg: C.white, sub: '#A9CFC2', btnBg: C.mint, btnFg: C.mintDeep },
  goal: { bg: C.lavender, fg: INK, sub: '#4B3A70', btnBg: INK, btnFg: C.lavender },
  outro: { bg: C.ink, fg: C.white, sub: '#C9B8EE', btnBg: C.mint, btnFg: C.mintDeep, confetti: true },
};

// Lugar entre todas las personas que caminaron ese mes: "entre el 18 % que más se movió" o "más que el 64 %".
export function communityLine(d: WrappedData): { kind: 'top' | 'beat'; pct: number } | null {
  if (!d.community || d.community.participants < 10) return null;
  const { position, participants } = d.community;
  const top = Math.max(1, Math.ceil((position / participants) * 100));
  if (top <= 50) return { kind: 'top', pct: top };
  const beat = Math.floor(((participants - position) / participants) * 100);
  return beat >= 10 ? { kind: 'beat', pct: beat } : null;
}

export function slideIds(d: WrappedData): SlideId[] {
  const ids: SlideId[] = ['intro', 'steps'];
  if (d.best) ids.push('record');
  if (d.run.length >= 2) ids.push('streak');
  ids.push('calendar');
  if (communityLine(d)) ids.push('community');
  ids.push('body', 'goal', 'outro');
  return ids;
}

const W = 360;
const PAD = 24;
const IW = W - PAD * 2;

const dayOf = (key: string) => Number(key.slice(8, 10));
// Número de día `n` días después de `key` ("2026-12-30" + 3 → 2).
const dayPlus = (key: string, n: number) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, dayOf(key) + n).getDate();

export type SlideProps = {
  id: SlideId;
  data: WrappedData;
  name: string | null;
  // Solo en la app: aceptar la meta sugerida (en la imagen para compartir no hay botones).
  onAcceptGoal?: (goal: number) => Promise<void>;
  onNext?: () => void;
};

export function SlideBody(props: SlideProps) {
  switch (props.id) {
    case 'intro': return <Intro {...props} />;
    case 'steps': return <Steps {...props} />;
    case 'record': return <Record {...props} />;
    case 'streak': return <Streak {...props} />;
    case 'calendar': return <CalendarSlide {...props} />;
    case 'community': return <Community {...props} />;
    case 'body': return <BodySlide {...props} />;
    case 'goal': return <Goal {...props} />;
    default: return <Outro {...props} />;
  }
}

function Col({ children, justify = 'flex-start', gap = 0 }: { children: ReactNode; justify?: 'flex-start' | 'center' | 'space-between' | 'flex-end'; gap?: number }) {
  return <View style={{ flex: 1, paddingHorizontal: PAD, justifyContent: justify, gap }}>{children}</View>;
}

// ---------------- 1 · Portada ----------------
function Intro({ data, name }: SlideProps) {
  const t = THEMES.intro;
  const month = data.monthName;
  const fs = fitGiant(month, 92, IW);
  return (
    <Col justify="space-between">
      <View style={{ paddingTop: 14 }}>
        <Enter delay={60}><Body color={t.sub} size={17} style={{ fontWeight: '700' }}>{name ? `${name}, este fue tu` : 'Este fue tu'}</Body></Enter>
        <Enter delay={180} from="pop" dist={20}><Giant text={month} size={fs} color={C.mint} shadow={'#110A26'} /></Enter>
        <Enter delay={320}><Title color={C.lavender} size={30}>en Camina.</Title></Enter>
      </View>
      {/* El Baifo entra caminando delante de un sello que gira despacio. */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Enter delay={260} from="pop" style={{ position: 'absolute' }}>
          <Spin seconds={30}><Starburst size={290} color={C.purple} stroke={'#110A26'} points={24} inner={0.88} /></Spin>
        </Enter>
        <Twinkle delay={900} style={{ position: 'absolute', left: 18, top: '22%' }}><Spark size={26} color={C.mint} stroke={'#110A26'} /></Twinkle>
        <Twinkle delay={1200} style={{ position: 'absolute', right: 22, top: '12%' }}><Spark size={18} color={C.gold} stroke={'#110A26'} /></Twinkle>
        <Twinkle delay={1500} style={{ position: 'absolute', right: 30, bottom: '18%' }}><Spark size={22} color={C.lilac} stroke={'#110A26'} /></Twinkle>
        <Enter delay={420} from="left" dist={40}>
          <Float amp={5} ms={900}><Baifo pose="camina" height={250} /></Float>
        </Enter>
        <Enter delay={900} from="stamp" rotate={-6} style={{ position: 'absolute', left: 6, bottom: 10 }}><Tag text="RESUMEN DEL MES" bg={C.gold} /></Enter>
      </View>
      <Enter delay={1100} from="fade" style={{ paddingBottom: 6 }}>
        <Body color={t.sub} size={15}>Cada salida, cada vuelta, cada paso. Mira cómo te moviste este mes.</Body>
      </Enter>
    </Col>
  );
}

// ---------------- 2 · Pasos del mes ----------------
function Steps({ data }: SlideProps) {
  const t = THEMES.steps;
  const final = fmtInt(data.steps);
  const fs = fitGiant(final, 96, IW - 16);
  const n = useRoll(data.steps, { delay: 220 });
  const avg = useRoll(data.avgPerDay, { delay: 1500, spin: 0, settle: 700 });
  const up = data.trendPct !== null && data.trendPct > 0;
  return (
    <Col gap={14}>
      <View style={{ paddingTop: 10 }}>
        <Enter delay={40}><Title color={t.fg} size={32}>Caminaste</Title></Enter>
        <Enter delay={140} from="pop" dist={10}><Giant text={fmtInt(n)} size={fs} color={C.mint} shadow={'#22124A'} /></Enter>
        <Enter delay={1250} from="stamp" rotate={-3} style={{ marginTop: 2 }}><Tag text={`PASOS EN ${data.monthName.toUpperCase()}`} bg={C.gold} /></Enter>
      </View>
      <Enter delay={1100} from="pop" rotate={12} style={{ position: 'absolute', right: 10, top: -18 }}>
        <Spin seconds={18}><Starburst size={84} color="#FF7AB8" points={18} /></Spin>
        <View style={{ position: 'absolute', left: 0, top: 0, width: 84, height: 84, alignItems: 'center', justifyContent: 'center' }}><Footprints size={30} color={INK} weight="fill" /></View>
      </Enter>
      <Enter delay={1450} from="up">
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.mint, borderWidth: 2.5, borderColor: INK, alignItems: 'center', justifyContent: 'center' }}>
            <MapPin size={22} color={INK} weight="bold" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 19, fontWeight: '800', color: t.fg }}>Son {fmtKm(data.km)} km.</Text>
            <Body color={t.sub} size={13.5}>{kmEquivalence(data.km)}</Body>
          </View>
        </View>
      </Enter>
      <Enter delay={1650} from="up" style={{ marginTop: 6 }}>
        <Hard radius={24} offset={6}>
          <View style={{ backgroundColor: C.mint, borderRadius: 24, borderWidth: 3, borderColor: INK, padding: 18 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: C.mintDeep }}>Tu promedio por día</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
              <Giant text={fmtInt(avg)} size={50} color={INK} shadow={C.white} depth={3} />
              <Text style={{ fontSize: 16, fontWeight: '800', color: C.mintDeep, marginBottom: 12 }}>pasos</Text>
            </View>
            <MiniBars data={data} />
            {data.trendPct !== null && data.trendPct !== 0 ? (
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.mintDeep }}>
                {up ? `${data.trendPct} % más que en ${data.prevMonthName}. ¡Vas para arriba!` : `En ${data.prevMonthName} caminaste más. Este mes, a recuperarlo.`}
              </Text>
            ) : (
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.mintDeep }}>Moverte un poco todos los días suma mucho.</Text>
            )}
          </View>
        </Hard>
      </Enter>
    </Col>
  );
}

// Pasos día por día dentro de la tarjeta del promedio: crecen de a una, el récord en morado, la línea es tu meta.
function MiniBars({ data }: { data: WrappedData }) {
  const days = data.calendar.filter((c) => !c.before);
  const H = 54;
  const max = Math.max(data.goal * 1.15, ...days.map((c) => c.steps), 1);
  const gap = days.length > 20 ? 3 : 4;
  return (
    <View style={{ height: H, flexDirection: 'row', alignItems: 'flex-end', gap, marginTop: 4, marginBottom: 10 }}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: (data.goal / max) * H, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: C.mintDeep, opacity: 0.55 }} />
      {days.map((c, i) => (
        <Enter key={c.key} delay={1900 + i * 30} from="up" dist={10} style={{ flex: 1 }}>
          <View style={{ height: Math.max(4, (c.steps / max) * H), borderRadius: 3, backgroundColor: data.best?.key === c.key ? C.purple : c.met ? C.mintDeep : 'rgba(18,40,31,0.35)' }} />
        </Enter>
      ))}
    </View>
  );
}

// ---------------- 3 · Día récord ----------------
function Record({ data }: SlideProps) {
  const t = THEMES.record;
  const best = data.best!;
  const n = useRoll(best.steps, { delay: 1100 });
  const over = data.avgPerDay > 0 ? Math.round((best.steps / data.avgPerDay - 1) * 100) : 0;
  const fs = fitGiant(fmtInt(best.steps), 84, IW - 10);
  return (
    <Col gap={10}>
      <View style={{ height: 236, alignItems: 'center', justifyContent: 'center', marginTop: 6 }}>
        <Enter delay={80} from="drop" rotate={-5}><CalendarLeaf month={data.monthName} day={dayOf(best.key)} size={186} /></Enter>
        <Enter delay={720} from="stamp" rotate={9} style={{ position: 'absolute', right: 14, top: 12 }}><Tag text="¡RÉCORD!" bg={C.gold} size={14} /></Enter>
        <Twinkle delay={900} style={{ position: 'absolute', left: 22, top: 40 }}><Spark size={26} color={C.white} /></Twinkle>
        <Twinkle delay={1150} style={{ position: 'absolute', left: 40, bottom: 18 }}><Spark size={18} color={C.lilac} /></Twinkle>
        <Twinkle delay={1350} style={{ position: 'absolute', right: 24, bottom: 34 }}><Spark size={22} color={C.white} /></Twinkle>
      </View>
      <Enter delay={900}><Body color={t.fg} size={17} style={{ fontWeight: '700' }}>El {dayOf(best.key)} de {data.monthName} hiciste</Body></Enter>
      <Enter delay={980} from="pop" dist={10}><Giant text={fmtInt(n)} size={fs} color={C.purple} shadow={INK} /></Enter>
      <Enter delay={1900}><Title color={t.fg} size={26}>pasos.</Title></Enter>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <Enter delay={2150} style={{ flex: 1, paddingRight: 8 }}>
          {over > 5 && over <= 300 ? <Body color={t.sub} size={15} style={{ fontWeight: '700' }}>Un {over} % más que tu promedio.</Body> : null}
          <Title color={t.fg} size={22} style={{ marginTop: 4 }}>¿Qué pasó ese día?</Title>
        </Enter>
        <Enter delay={2350} from="up" dist={60}><Baifo pose="festeja" height={118} /></Enter>
      </View>
    </Col>
  );
}

// ---------------- 4 · Racha ----------------
function Streak({ data }: SlideProps) {
  const t = THEMES.streak;
  const len = data.run.length;
  const STEP = Math.max(45, Math.min(110, 1300 / len));
  const n = useRoll(len, { delay: 450, step: STEP });
  const tag = len >= 21 ? 'IMPARABLE' : len >= 7 ? 'CONSTANCIA PURA' : '¡EN RACHA!';
  const on = useMotionOn();
  // Una marca por día de la racha, con el número del día adentro.
  const dot = len > 21 ? 30 : len > 14 ? 34 : 40;
  const runStart = data.run.from;
  return (
    <Col gap={12}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14 }}>
        <Enter delay={120} from="pop"><Giant text={String(n)} size={len >= 10 ? 150 : 170} color={C.flame} shadow={C.flameDeep} depth={8} /></Enter>
        <Enter delay={300} from="pop" rotate={8}>
          <Starburst size={104} color={C.gold} points={14} inner={0.78}><Float amp={4} ms={700}><FlameArt size={56} /></Float></Starburst>
        </Enter>
      </View>
      <Enter delay={250}><Title color={t.fg} size={30}>{len === 1 ? 'día seguido' : 'días seguidos'} con tu meta</Title></Enter>
      <Enter delay={450 + STEP * len} from="stamp" rotate={-3}><Tag text={tag} bg={C.flame} /></Enter>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {Array.from({ length: len }, (_, i) => (
          <Enter key={i} delay={450 + STEP * i} from="pop" dist={0}>
            <View style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: C.flame, borderWidth: 2.5, borderColor: '#FFD2B0', alignItems: 'center', justifyContent: 'center', shadowColor: C.flame, shadowOpacity: on ? 0.85 : 0, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }}>
              {runStart ? <Text style={{ fontSize: dot * 0.36, fontWeight: '800', color: INK }}>{dayPlus(runStart, i)}</Text> : null}
            </View>
          </Enter>
        ))}
      </View>
      <Enter delay={700 + STEP * len} from="fade">
        <Body color={t.sub} size={14.5}>
          {data.run.from && data.run.to ? `Del ${rangeLabel(data.run.from, data.run.to)} cumpliste tu meta sin saltarte un día. Una marca por cada día de tu mejor racha.` : ''}
        </Body>
      </Enter>
    </Col>
  );
}

// ---------------- 5 · Calendario del mes ----------------
function CalendarSlide({ data }: SlideProps) {
  const t = THEMES.calendar;
  const pct = data.days > 0 ? Math.round((data.daysMet / data.days) * 100) : 0;
  const n = useRoll(data.daysMet, { delay: 250, step: Math.max(35, Math.min(80, 900 / Math.max(1, data.daysMet))) });
  const inRun = (k: string) => !!data.run.from && !!data.run.to && data.run.length >= 2 && k >= data.run.from && k <= data.run.to;
  const cells: (WrappedData['calendar'][number] | null)[] = [...Array(data.firstWeekday).fill(null), ...data.calendar];
  while (cells.length % 7 !== 0) cells.push(null);
  const rows = cells.length / 7;
  const gap = 5;
  const inner = IW - 28;
  const cell = Math.floor((inner - gap * 6) / 7);
  const ch = rows > 5 ? cell - 6 : cell - 2;
  return (
    <Col gap={10}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingTop: 6 }}>
        <Enter delay={60} from="pop"><Giant text={String(n)} size={96} color={INK} shadow={C.white} depth={6} /></Enter>
        <Enter delay={200} style={{ flex: 1, paddingBottom: 18 }}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: INK, lineHeight: 23 }}>{data.daysMet === 1 ? 'día con tu meta cumplida' : 'días con tu meta cumplida'}</Text>
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: t.sub }}>de {data.days} {data.days === 1 ? 'día' : 'días'} · {pct} %</Text>
        </Enter>
      </View>
      <Enter delay={140} from="up">
        <Hard radius={24} offset={6}>
          <View style={{ backgroundColor: C.night, borderRadius: 24, borderWidth: 3, borderColor: INK, padding: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: C.white, letterSpacing: 1.6 }}>{data.monthName.toUpperCase()} {data.year}</Text>
              <Footprints size={18} color={C.mint} weight="fill" />
            </View>
            <View style={{ flexDirection: 'row', gap, marginBottom: 4 }}>
              {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => <Text key={d} style={{ width: cell, textAlign: 'center', fontSize: 10.5, fontWeight: '800', color: '#9F8BCB' }}>{d}</Text>)}
            </View>
            <View style={{ gap }}>
              {Array.from({ length: rows }, (_, r) => (
                <View key={r} style={{ flexDirection: 'row', gap }}>
                  {cells.slice(r * 7, r * 7 + 7).map((c, j) => {
                    if (!c) return <View key={j} style={{ width: cell, height: ch }} />;
                    const isBest = data.best?.key === c.key;
                    const bg = c.before ? 'transparent' : c.met ? C.mint : c.steps > 0 ? C.purple : 'transparent';
                    const fg = c.before ? 'rgba(255,255,255,0.25)' : c.met ? INK : c.steps > 0 ? C.white : '#9F8BCB';
                    // Las casillas aparecen en diagonal, como una ola que recorre el mes.
                    return (
                      <Enter key={j} delay={420 + (r + j) * 55} from="pop" dist={0}>
                        <View style={{ width: cell, height: ch, borderRadius: 11, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', borderWidth: isBest ? 3 : c.met || c.steps > 0 || c.before ? 0 : 1.5, borderColor: isBest ? C.gold : 'rgba(201,173,245,0.35)', borderStyle: c.before ? 'dashed' : 'solid' }}>
                          <Text style={{ fontSize: 13, fontWeight: '800', color: fg }}>{c.day}</Text>
                          {inRun(c.key) ? <View style={{ position: 'absolute', right: 3, top: 3, width: 7, height: 7, borderRadius: 4, backgroundColor: C.flame, borderWidth: 1, borderColor: INK }} /> : null}
                          {isBest ? <View style={{ position: 'absolute', right: -6, top: -8 }}><Spark size={15} color={C.gold} /></View> : null}
                        </View>
                      </Enter>
                    );
                  })}
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 6, marginTop: 12 }}>
              {[
                { c: C.mint, l: 'Meta cumplida' },
                { c: C.purple, l: 'Caminaste' },
                ...(data.run.length >= 2 ? [{ c: C.flame, l: 'Tu racha', dot: true }] : []),
                ...(data.best ? [{ c: C.gold, l: 'Récord', ring: true }] : []),
                ...(data.calendar.some((c) => c.before) ? [{ c: 'rgba(201,173,245,0.5)', l: 'Antes de Camina', ring: true }] : []),
              ].map((x) => (
                <View key={x.l} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <View style={{ width: 'dot' in x ? 8 : 12, height: 'dot' in x ? 8 : 12, borderRadius: 4, backgroundColor: 'ring' in x ? 'transparent' : x.c, borderWidth: 'ring' in x ? 2 : 0, borderColor: x.c }} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#D9CCF5' }}>{x.l}</Text>
                </View>
              ))}
            </View>
          </View>
        </Hard>
      </Enter>
      <Enter delay={1500} from="fade" style={{ marginTop: 6 }}>
        <Body color={INK} size={14.5} style={{ fontWeight: '700' }}>
          {pct >= 70 ? 'Lo tuyo ya es un hábito. Moverte un poco todos los días suma más que mucho un solo día.' : pct >= 35 ? 'Vas armando el hábito. Un poco todos los días suma más que mucho un solo día.' : 'Cada día cuenta. Una vuelta corta todos los días ya hace la diferencia.'}
        </Body>
      </Enter>
    </Col>
  );
}

// ---------------- 6 · Comunidad ----------------
function Community({ data }: SlideProps) {
  const t = THEMES.community;
  const line = communityLine(data)!;
  const n = useRoll(line.pct, { delay: 700, step: line.pct > 30 ? 22 : 45 });
  return (
    <Col justify="center" gap={16}>
      <Enter delay={60} from="up" dist={140}>
        <Hard radius={28} offset={7}>
          <View style={{ backgroundColor: C.mint, borderRadius: 28, borderWidth: 3, borderColor: INK, padding: 20, minHeight: 330, overflow: 'hidden' }}>
            <Title color={C.mintDeep} size={24}>{line.kind === 'top' ? 'Estás entre el' : 'Te moviste más que el'}</Title>
            <Enter delay={600} from="pop"><Giant text={`${n} %`} size={110} color={C.purple} shadow={INK} depth={6} /></Enter>
            <View style={{ width: '58%' }}>
              <Title color={C.mintDeep} size={21}>{line.kind === 'top' ? `que más se movió en Camina en ${data.monthName}.` : `de las personas en Camina en ${data.monthName}.`}</Title>
            </View>
            <Enter delay={1300} from="up" dist={80} style={{ position: 'absolute', right: -6, bottom: -6 }}>
              <Baifo pose="festeja" height={170} />
            </Enter>
            <Twinkle delay={1500} style={{ position: 'absolute', right: 120, bottom: 120 }}><Spark size={20} color={C.white} /></Twinkle>
          </View>
        </Hard>
      </Enter>
      <Enter delay={1600} from="fade">
        <Body color={t.sub} size={14}>Entre {fmtInt(data.community!.participants)} personas que caminaron con Camina este mes.</Body>
      </Enter>
      {data.rank ? (
        <Enter delay={1800} from="stamp" rotate={-3}>
          <Tag text={`#${data.rank.position} EN EL RANKING · ${rangeLabel(data.rank.weekStart, data.rank.weekEnd).toUpperCase()}`} bg={C.gold} size={12} />
        </Enter>
      ) : null}
    </Col>
  );
}

// ---------------- 7 · Tu cuerpo en movimiento ----------------
function BodySlide({ data }: SlideProps) {
  const t = THEMES.body;
  const hours = data.minutes / 60;
  const big = hours >= 1 ? `${hours >= 10 ? Math.round(hours) : hours.toFixed(1).replace('.', ',')} h` : `${data.minutes} min`;
  const perDay = Math.round(data.minutes / Math.max(1, data.days));
  const tiles = [
    { v: `${fmtKm(data.km)} km`, l: 'recorridos a pie', bg: C.lilac, icon: <MapPin size={18} color={INK} weight="bold" /> },
    { v: fmtInt(data.kcal), l: 'calorías quemadas*', bg: C.gold, icon: <FlameArt size={20} /> },
    { v: String(data.daysActive), l: data.daysActive === 1 ? 'día que te moviste' : 'días que te moviste', bg: C.white, icon: <Footprints size={18} color={INK} weight="fill" /> },
    { v: fmtInt(data.avgPerDay), l: 'pasos por día', bg: '#FF9FCB', icon: <Footprints size={18} color={INK} weight="fill" /> },
  ];
  return (
    <Col gap={12}>
      <Enter delay={40} style={{ paddingTop: 8 }}><Title color={t.fg} size={30}>Tu cuerpo en movimiento</Title></Enter>
      <Enter delay={220} from="left" rotate={-1.5}>
        <Hard radius={24} offset={6} shadow="#000">
          <View style={{ backgroundColor: C.mint, borderRadius: 24, borderWidth: 3, borderColor: INK, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Giant text={big} size={fitGiant(big, 64, 200)} color={INK} shadow={C.white} depth={3} />
              <Text style={{ fontSize: 15, fontWeight: '800', color: C.mintDeep }}>caminando este mes</Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: C.mintDeep, opacity: 0.85 }}>≈ {perDay} min por día al aire libre</Text>
            </View>
            <Clock size={44} color={INK} weight="bold" />
          </View>
        </Hard>
      </Enter>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {tiles.map((x, i) => (
          <Enter key={x.l} delay={520 + i * 170} from={i % 2 ? 'right' : 'left'} rotate={i % 2 ? 1.5 : -1.5} style={{ width: (IW - 12) / 2 }}>
            <Hard radius={20} offset={5} shadow="#000">
              <View style={{ backgroundColor: x.bg, borderRadius: 20, borderWidth: 3, borderColor: INK, padding: 14, minHeight: 108 }}>
                {x.icon}
                <Text style={{ fontFamily: WORDMARK_FAMILY, fontSize: fitGiant(x.v, 30, (IW - 12) / 2 - 40), color: INK, marginTop: 6, letterSpacing: -0.8 }} numberOfLines={1}>{x.v}</Text>
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: INK }}>{x.l}</Text>
              </View>
            </Hard>
          </Enter>
        ))}
      </View>
      <Enter delay={1300} from="fade"><Body color={t.sub} size={11.5}>* Estimaciones a partir de tus pasos. No son un dato médico.</Body></Enter>
    </Col>
  );
}

// ---------------- 8 · La meta del mes que viene ----------------
function Goal({ data, onAcceptGoal, onNext }: SlideProps) {
  const t = THEMES.goal;
  const raised = data.nextGoal > data.goal;
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const n = useRoll(data.nextGoal, { delay: 650 });
  const accept = async () => {
    if (!raised) { onNext?.(); return; }
    if (!onAcceptGoal || state !== 'idle') return;
    setState('saving');
    try {
      await onAcceptGoal(data.nextGoal);
      setState('saved');
    } catch {
      setState('idle');
    }
  };
  return (
    <Col gap={10}>
      <Enter delay={40} style={{ paddingTop: 8 }}>
        <Body color={t.sub} size={16} style={{ fontWeight: '700' }}>Por cómo caminaste en {data.monthName},</Body>
        <Title color={INK} size={30}>tu meta para {data.nextMonthName}</Title>
      </Enter>
      <View style={{ height: 250, alignItems: 'center', justifyContent: 'center' }}>
        <Enter delay={300} from="pop" style={{ position: 'absolute' }}>
          <Spin seconds={24}><Starburst size={240} color={C.gold} points={22} inner={0.86} /></Spin>
        </Enter>
        <Enter delay={600} from="pop" style={{ alignItems: 'center' }}>
          <Giant text={fmtInt(n)} size={fitGiant(fmtInt(data.nextGoal), 70, 196)} color={INK} shadow={C.white} depth={4} align="center" />
          <Text style={{ fontSize: 16, fontWeight: '800', color: INK, textAlign: 'center' }}>pasos por día</Text>
        </Enter>
        {raised ? (
          <Enter delay={1500} from="stamp" rotate={-8} style={{ position: 'absolute', left: 4, top: 10 }}>
            <Tag text={`+${fmtInt(data.nextGoal - data.goal)}`} bg={C.mint} size={14} />
          </Enter>
        ) : null}
        <Twinkle delay={1700} style={{ position: 'absolute', right: 18, bottom: 24 }}><Spark size={26} color={C.violet} /></Twinkle>
      </View>
      <Enter delay={1300} from="fade">
        <Body color={t.sub} size={14.5} style={{ fontWeight: '700' }}>
          {raised ? `Este mes tu promedio fue de ${fmtInt(data.avgPerDay)} pasos. Un poquito más, para seguir creciendo.` : `Tu meta sigue en ${fmtInt(data.goal)} pasos. Lo importante es salir todos los días.`}
        </Body>
      </Enter>
      {onAcceptGoal ? (
        <Enter delay={1700} from="up" style={{ marginTop: 8 }}>
          <Press accessibilityRole="button" haptic="light" onPress={accept} disabled={state !== 'idle'}>
            <Hard radius={18} offset={4}>
              <View style={{ backgroundColor: state === 'saved' ? C.green : C.purple, borderRadius: 18, borderWidth: 3, borderColor: INK, paddingVertical: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                {state === 'saving' ? <Spinner color="#fff" /> : state === 'saved' ? <Check size={18} color="#fff" weight="bold" /> : null}
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.white, letterSpacing: 0.6 }}>
                  {state === 'saved' ? '¡META GUARDADA!' : raised ? 'ACEPTO MI META' : `¡VAMOS POR ${data.nextMonthName.toUpperCase()}!`}
                </Text>
              </View>
            </Hard>
          </Press>
        </Enter>
      ) : null}
    </Col>
  );
}

// ---------------- 9 · Cierre: el álbum del mes ----------------
function Outro({ data, name }: SlideProps) {
  const t = THEMES.outro;
  const stickers = [
    { v: fmtInt(data.steps), l: 'pasos', bg: C.mint },
    { v: `${fmtKm(data.km)} km`, l: 'a pie', bg: C.lilac },
    { v: data.best ? `${dayOf(data.best.key)}` : '—', l: data.best ? 'tu día récord' : 'récord', bg: C.gold },
    data.run.length >= 2 ? { v: `${data.run.length}`, l: 'días de racha', bg: C.flame } : { v: `${data.daysActive}`, l: data.daysActive === 1 ? 'día en movimiento' : 'días en movimiento', bg: C.flame },
    { v: `${data.daysMet}/${data.days}`, l: 'días con meta', bg: C.white },
    { v: fmtInt(data.points.total), l: 'Puntos', bg: '#FF9FCB' },
  ];
  const sw = (IW - 2 * 10) / 3;
  return (
    <Col gap={14}>
      <Enter delay={40} style={{ paddingTop: 6 }}>
        <Title color={t.fg} size={30}>{`Esto fue tu ${data.monthName}${name ? `, ${name}` : ''}.`}</Title>
      </Enter>
      <View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {stickers.map((s, i) => (
            <Enter key={s.l} delay={260 + i * 150} from="stamp" rotate={[-4, 3, -2, 4, -3, 2][i]} style={{ width: sw }}>
              <Hard radius={16} offset={4} shadow="#000">
                <View style={{ backgroundColor: s.bg, borderRadius: 16, borderWidth: 2.5, borderColor: INK, height: 92, padding: 9, justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: WORDMARK_FAMILY, fontSize: fitGiant(s.v, 26, sw - 26), color: INK, letterSpacing: -0.6 }} numberOfLines={1}>{s.v}</Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: INK, lineHeight: 14 }} numberOfLines={2}>{s.l}</Text>
                </View>
              </Hard>
            </Enter>
          ))}
        </View>
        <Enter delay={260 + stickers.length * 150 + 120} from="stamp" rotate={-6} style={{ position: 'absolute', left: 60, bottom: -18 }}>
          <Tag text="¡MES COMPLETO!" bg={C.violet} fg={C.white} size={14} />
        </Enter>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 14 }}>
        <View style={{ flex: 1 }}>
          <Enter delay={1500} from="pop">
            <Text style={{ fontFamily: WORDMARK_FAMILY, fontSize: 40, lineHeight: 44, color: C.mint, letterSpacing: -1.2 }}>Cada paso{'\n'}cuenta.</Text>
          </Enter>
          <Enter delay={1750} from="fade" style={{ marginTop: 8 }}>
            <Body color={t.sub} size={14}>{`Nos vemos en ${data.nextMonthName}. Tu próximo resumen empieza hoy.`}</Body>
          </Enter>
        </View>
        <Enter delay={1650} from="up" dist={70}><Float amp={6} ms={650}><Baifo pose="festeja" height={150} /></Float></Enter>
      </View>
    </Col>
  );
}
