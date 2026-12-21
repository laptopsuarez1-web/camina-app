import React, { useId, type ReactNode } from 'react';
import { Image, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgLinear, Polyline, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Text } from '@/components/ui/Text';
import { CrownMark } from '@/components/CrownMark';
import { TrophyArt } from '@/components/share/art';
import { WORDMARK_FAMILY } from '@/theme/fonts';
import { fmtInt, fmtKm, rangeLabel, shortDay, weekdayName, type ShareStats } from '@/lib/share-stats';
import { STEP_LENGTH_METERS } from '@/constants/business-rules';

// Tarjetas que la persona comparte como imagen (historias, WhatsApp, donde quiera). Se dibujan siempre a 360 px de ancho
// (9:16 para historias, 1:1 para chats) y se capturan a 1080 px. Los colores son propios: no cambian con el modo de la app.
// Nada de esto sale de la app hasta que la persona toca Compartir: se arma en el teléfono.
export type CardTheme = 'light' | 'dark';
// 'overlay' = fondo transparente, solo texto en blanco: se pega como sticker sobre la foto de la persona (como en Strava).
export type CardFormat = 'story' | 'square' | 'overlay';

export const CARD_W = 360;
export const cardHeight = (f: CardFormat) => (f === 'square' ? 360 : 640);

const PAL = {
  light: {
    bg: ['#FCFBFF', '#F8F6FC', '#F5F3FB'] as const,
    ink: '#291C47', muted: '#655483', accent: '#1F7A66', accentSoft: 'rgba(31,122,102,0.12)',
    tile: 'rgba(255,255,255,0.74)', tileLine: 'rgba(255,255,255,0.95)', pill: 'rgba(255,255,255,0.8)', rule: 'rgba(41,28,71,0.12)',
    bar: '#4FC3A8', barBest: '#1F7A66', barOff: '#D4C8EC', goal: 'rgba(41,28,71,0.35)',
    track: 'rgba(91,49,163,0.12)', mark: '#8B4FD1', flame: '#E0782A', gold: '#B77A0B',
    logo: '#5B6B99', logoOpacity: 0.15, onBar: '#FFFFFF',
    heat: ['#CFEDE4', '#8FD8C2', '#3FB896', '#1F7A66'], heatInk: ['#291C47', '#291C47', '#10261F', '#FFFFFF'], heatEmpty: 'rgba(91,49,163,0.22)',
  },
  dark: {
    bg: ['#15141B', '#1A1822', '#201C2B'] as const,
    ink: '#F4EFFF', muted: '#B3A6D6', accent: '#62F0B6', accentSoft: 'rgba(98,240,182,0.14)',
    tile: 'rgba(255,255,255,0.08)', tileLine: 'rgba(255,255,255,0.14)', pill: 'rgba(255,255,255,0.12)', rule: 'rgba(255,255,255,0.14)',
    bar: '#62F0B6', barBest: '#FFFFFF', barOff: 'rgba(255,255,255,0.18)', goal: 'rgba(255,255,255,0.5)',
    track: 'rgba(255,255,255,0.14)', mark: '#C9ADF5', flame: '#F2985C', gold: '#F5C645',
    logo: '#C9ADF5', logoOpacity: 0.1, onBar: '#12281F',
    heat: ['#2E5F52', '#3C8F76', '#59CBA6', '#A2F6D8'], heatInk: ['#F4EFFF', '#FFFFFF', '#0D2019', '#0D2019'], heatEmpty: 'rgba(255,255,255,0.28)',
  },
} as const;
// Sombra suave para que el texto blanco se lea sobre cualquier foto.
const SHADOW = { textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 } as const;
export type Pal = (typeof PAL)['light'] | (typeof PAL)['dark'];
export const palette = (t: CardTheme): Pal => PAL[t];

// ---------- Marco común ----------

export function CardFrame({
  theme, format, label, progress, children, noFooter,
}: { theme: CardTheme; format: CardFormat; label: string; progress?: { index: number; total: number }; children: ReactNode; noFooter?: boolean }) {
  const p = PAL[theme];
  const story = format !== 'square';
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (format === 'overlay') {
    // Sin fondo ni logo grande: solo el contenido abajo y la marca chica, para que se vea la foto de atrás.
    return (
      <View style={{ width: CARD_W, height: cardHeight(format), overflow: 'hidden' }}>
        <View style={{ flex: 1, paddingTop: 64, paddingBottom: 56, paddingHorizontal: 26, justifyContent: 'flex-end' }}>
          <View style={{ flexShrink: 1 }}>{children}</View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 18 }}>
            <Image source={require('@/../assets/icon.png')} accessible={false} style={{ width: 20, height: 20, borderRadius: 10 }} />
            <Text style={[{ fontFamily: WORDMARK_FAMILY, fontSize: 13, letterSpacing: 2.2, color: '#FFFFFF', fontWeight: '900' }, SHADOW]}>CAMINA</Text>
            <Text style={[{ fontSize: 12.5, fontWeight: '700', color: 'rgba(255,255,255,0.9)' }, SHADOW]}>· caminaapp.com</Text>
          </View>
        </View>
      </View>
    );
  }
  return (
    <View style={{ width: CARD_W, height: cardHeight(format), overflow: 'hidden', backgroundColor: p.bg[1] }}>
      {/* Fondo limpio: degradé liso con un brillo suave arriba (sin olas ni logo de fondo). */}
      <Svg width={CARD_W} height={cardHeight(format)} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <SvgLinear id={`${gid}b`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme === 'dark' ? '#221840' : '#FBF9FF'} />
            <Stop offset="1" stopColor={theme === 'dark' ? '#110B20' : '#F1ECFA'} />
          </SvgLinear>
          <RadialGradient id={`${gid}g`} cx="0.85" cy="0.05" r="0.75">
            <Stop offset="0" stopColor={p.bar} stopOpacity={theme === 'dark' ? 0.22 : 0.18} />
            <Stop offset="1" stopColor={p.bar} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={CARD_W} height={cardHeight(format)} fill={`url(#${gid}b)`} />
        <Rect x={0} y={0} width={CARD_W} height={cardHeight(format)} fill={`url(#${gid}g)`} />
      </Svg>
      {/* Zona segura de Instagram: arriba y abajo queda libre lo que tapan la barra y la caja de respuesta. */}
      <View style={{ flex: 1, paddingTop: story ? 64 : 18, paddingBottom: story ? 50 : 14, paddingHorizontal: story ? 22 : 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: story ? 18 : 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Image source={require('@/../assets/icon.png')} accessible={false} style={{ width: 22, height: 22, borderRadius: 11 }} />
            <Text style={{ fontFamily: WORDMARK_FAMILY, fontSize: 13, letterSpacing: 2.2, color: p.ink, fontWeight: '900' }}>CAMINA</Text>
          </View>
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: p.muted }}>{label}</Text>
        </View>
        <View style={{ flex: 1 }}>{children}</View>
        {/* Cada tarjeta que se comparte invita a descargar la app (salvo que ya lleve la franja para sumarse al grupo). */}
        {noFooter ? null : <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginTop: story ? 10 : 6 }}>
          <Text style={{ fontSize: story ? 12 : 10, fontWeight: '700', color: p.muted }}>Gana premios caminando ·</Text>
          <Text style={{ fontSize: story ? 12 : 10, fontWeight: '800', color: p.accent }}>caminaapp.com</Text>
        </View>}
      </View>
    </View>
  );
}

// ---------- Piezas ----------

// Tamaño de fuente para que un número grande entre en `maxW` px (sin depender de adjustsFontSizeToFit, que no se banca en todos lados).
// Los dígitos en negrita miden ~0,58 em y el punto de miles ~0,3 em.
function fitSize(text: string, base: number, maxW: number) {
  const em = [...text].reduce((a, c) => a + (/\d/.test(c) ? 0.58 : 0.32), 0);
  return Math.min(base, Math.floor(maxW / em));
}

// Nombre (de grupo) en una sola línea: se achica si es largo para que entre a lo ancho de la tarjeta.
function nameSize(text: string, base: number) {
  return Math.max(16, Math.min(base, Math.floor((CARD_W - 44) / Math.max(1, text.length * 0.56))));
}

function Tile({ p, label, value, unit, style, stack, small }: { p: Pal; label: string; value: string; unit?: string; style?: ViewStyle; stack?: boolean; small?: boolean }) {
  return (
    <View style={[{ flex: 1, paddingVertical: 6 }, style]}>
      <Text style={{ fontSize: small ? 10.5 : 11.5, fontWeight: '700', color: p.muted }} numberOfLines={1}>{label}</Text>
      <View style={stack ? { marginTop: 2 } : { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
        <Text style={{ fontSize: small ? 17 : 21, fontWeight: '800', color: p.ink, letterSpacing: -0.4 }} numberOfLines={1}>{value}</Text>
        {unit ? <Text style={{ fontSize: small ? 11 : 12, fontWeight: '600', color: p.muted }} numberOfLines={1}>{unit}</Text> : null}
      </View>
    </View>
  );
}

function TileGrid({ p, tiles }: { p: Pal; tiles: { label: string; value: string; unit?: string; stack?: boolean }[] }) {
  const rows: (typeof tiles)[] = [];
  for (let i = 0; i < tiles.length; i += 2) rows.push(tiles.slice(i, i + 2));
  return (
    <View>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 14, borderTopWidth: 1, borderColor: p.rule, paddingTop: 2 }}>
          {row.map((t) => <Tile key={t.label} p={p} {...t} />)}
          {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
        </View>
      ))}
    </View>
  );
}

function Trend({ p, pct, what, inline }: { p: Pal; pct: number | null; what: string; inline?: boolean }) {
  if (pct === null || pct === 0) return null;
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: p.accentSoft, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3, marginTop: inline ? 0 : 6 }}>
      <Text style={{ fontSize: 10.5, fontWeight: '700', color: p.accent }}>{pct > 0 ? '↑' : '↓'} {Math.abs(pct)} % {pct > 0 ? 'más' : 'menos'} que {what}</Text>
    </View>
  );
}

// Barras de pasos del período con la línea de la meta; la del día más activo va resaltada.
function Bars({ p, stats, height, goal, showLabels, width }: { p: Pal; stats: ShareStats; height: number; goal: number; showLabels: boolean; width?: number }) {
  const W = width ?? CARD_W - 44;
  const n = stats.bars.length;
  const gap = n > 12 ? 2 : 8;
  const bw = (W - gap * (n - 1)) / n;
  const max = Math.max(goal * 1.15, ...stats.bars.map((b) => b.steps), 1);
  return (
    <View>
      <Svg width={W} height={height}>
        {stats.bars.map((b, i) => {
          const h = Math.max(3, (b.steps / max) * (height - 4));
          const fill = b.isBest ? p.barBest : b.met ? p.bar : p.barOff;
          return <Rect key={b.key} x={i * (bw + gap)} y={height - h} width={bw} height={h} rx={Math.min(6, bw / 2)} fill={fill} />;
        })}
        <Line x1={0} x2={W} y1={height - (goal / max) * (height - 4)} y2={height - (goal / max) * (height - 4)} stroke={p.goal} strokeWidth={1} strokeDasharray="3 3" />
      </Svg>
      {showLabels ? (
        <View style={{ flexDirection: 'row', gap, marginTop: 3 }}>
          {stats.bars.map((b) => (
            <Text key={b.key} style={{ width: bw, textAlign: 'center', fontSize: 10, fontWeight: b.isBest ? '800' : '600', color: b.isBest ? p.ink : p.muted }}>{b.label}</Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

// Calendario del mes: un círculo por día, con tilde si se cumplió la meta (el día más activo, más oscuro).
function CalendarDots({ p, stats, cell, pitch, width }: { p: Pal; stats: ShareStats; cell: number; pitch: number; width: number }) {
  const [y, m, d] = stats.rangeStart.split('-').map(Number);
  const off = (new Date(y, m - 1, d).getDay() + 6) % 7;
  const colW = width / 7;
  const rows = Math.ceil((off + stats.bars.length) / 7);
  const r = cell / 2;
  return (
    <View>
      <View style={{ flexDirection: 'row', marginBottom: 4 }}>
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((l) => (
          <Text key={l} style={{ width: colW, textAlign: 'center', fontSize: 10, fontWeight: '700', color: p.muted }}>{l}</Text>
        ))}
      </View>
      <Svg width={width} height={rows * pitch}>
        {stats.bars.map((b, i) => {
          const pos = off + i;
          const cx = (pos % 7) * colW + colW / 2;
          const cy = Math.floor(pos / 7) * pitch + pitch / 2;
          if (!b.met) return <Circle key={b.key} cx={cx} cy={cy} r={r - 0.75} stroke={p.barOff} strokeWidth={1.5} fill="none" />;
          return (
            <React.Fragment key={b.key}>
              <Circle cx={cx} cy={cy} r={r} fill={b.isBest ? p.barBest : p.bar} />
              <Polyline
                points={`${cx - r * 0.42},${cy + r * 0.04} ${cx - r * 0.1},${cy + r * 0.38} ${cx + r * 0.46},${cy - r * 0.32}`}
                stroke={p.onBar} strokeWidth={Math.max(1.4, cell * 0.12)} strokeLinecap="round" strokeLinejoin="round" fill="none"
              />
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

function Ring({ p, size, pct, children }: { p: Pal; size: number; pct: number; children: ReactNode }) {
  const stroke = size * 0.1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={p.track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2} cy={size / 2} r={r} stroke={p.bar} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${c * Math.min(1, pct)} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

const KCAL_NOTE = '* Estimado a partir de tus pasos, no es una medición.';
function Note({ p }: { p: Pal }) {
  return <Text style={{ fontSize: 10.5, color: p.muted, marginTop: 6 }}>{KCAL_NOTE}</Text>;
}

// ---------- Resumen del día, la semana o el mes ----------

export type ResumenData = {
  stats: ShareStats;
  streak: number;
  // Solo si la persona activó "Aparecer en el ranking" y tiene puesto esta semana.
  weeklyRank: number | null;
  name: string | null;
};

export function ResumenCard({ theme, format, data }: { theme: CardTheme; format: CardFormat; data: ResumenData }) {
  const p = PAL[theme];
  const { stats, streak, weeklyRank, name } = data;
  const story = format === 'story';
  const goal = stats.goalToday;

  if (format === 'overlay') return <ResumenOverlay data={data} />;

  if (stats.period === 'day') {
    const pct = goal > 0 ? stats.steps / goal : 0;
    const done = pct >= 1;
    const ringSize = story ? 212 : 140;
    return (
      <CardFrame theme={theme} format={format} label={`Hoy · ${shortDay(stats.rangeEnd)}`}>
        <View style={story ? { flex: 1, justifyContent: 'space-between', paddingBottom: 30 } : undefined}>
        <Text style={{ fontSize: story ? 14 : 12, fontWeight: '700', color: p.muted }}>{name ? `Mi día · ${name}` : 'Mi día'}</Text>
        <View style={{ alignItems: 'center', marginTop: story ? 0 : 2, marginBottom: story ? 0 : 6 }}>
          <Ring p={p} size={ringSize} pct={pct}>
            <Text style={{ fontSize: story ? 46 : 32, fontWeight: '800', color: p.ink, letterSpacing: -1.5 }}>{fmtInt(stats.steps)}</Text>
            <Text style={{ fontSize: story ? 14 : 12, fontWeight: '700', color: p.muted }}>pasos hoy</Text>
          </Ring>
          <Text style={{ fontSize: story ? 14 : 12, fontWeight: '800', color: p.accent, marginTop: 14 }}>
            {done ? `¡Meta superada! ${Math.round(pct * 100)} % de ${fmtInt(goal)}` : `${Math.round(pct * 100)} % de tu meta de ${fmtInt(goal)}`}
          </Text>
        </View>
        <TileGrid
          p={p}
          tiles={
            story
              ? [
                  { label: 'Puntos de hoy', value: `+${stats.pointsToday}`, unit: 'de 20 posibles' },
                  { label: 'Racha', value: String(streak), unit: streak === 1 ? 'día con meta' : 'días con meta' },
                  { label: 'Distancia', value: fmtKm(stats.km), unit: 'km' },
                  { label: 'Calorías*', value: `≈ ${fmtInt(stats.kcal)}`, unit: 'kcal' },
                ]
              : [
                  { label: 'Puntos de hoy', value: `+${stats.pointsToday}` },
                  { label: 'Distancia', value: fmtKm(stats.km), unit: 'km' },
                ]
          }
        />
        {story ? <Note p={p} /> : null}
        </View>
      </CardFrame>
    );
  }

  const week = stats.period === 'week';
  const label = week ? `Mi semana · ${rangeLabel(stats.rangeStart, stats.rangeEnd)}` : `Mi mes · ${rangeLabel(stats.rangeStart, stats.rangeEnd)}`;
  const tiles = [
    { label: 'Promedio por día', value: fmtInt(stats.avgPerDay), unit: 'pasos' },
    { label: 'Día más activo', value: stats.best ? (week ? weekdayName(stats.best.key) : shortDay(stats.best.key)) : '–', unit: stats.best ? `${fmtInt(stats.best.steps)} pasos` : undefined, stack: true },
    { label: 'Racha', value: String(streak), unit: streak === 1 ? 'día seguido' : 'días seguidos' },
    { label: 'Meta cumplida', value: `${stats.daysMet} de ${stats.days}`, unit: 'días' },
    weeklyRank
      ? { label: 'Ranking global', value: `${weeklyRank}.º`, unit: 'esta semana' }
      : { label: 'Distancia', value: fmtKm(stats.km), unit: 'km' },
    { label: 'Calorías*', value: `≈ ${fmtInt(stats.kcal)}`, unit: 'kcal' },
  ];
  const squareTiles = [
    { label: 'Promedio/día', value: fmtInt(stats.avgPerDay), unit: 'pasos' },
    { label: 'Más activo', value: stats.best ? shortDay(stats.best.key) : '–', unit: stats.best ? `${fmtInt(stats.best.steps)} pasos` : undefined },
    { label: 'Meta cumplida', value: `${stats.daysMet} de ${stats.days}`, unit: 'días' },
  ];
  const bigSize = fitSize(fmtInt(stats.steps), story ? 50 : 40, CARD_W - (story ? 44 : 36));

  const body = (
    <>
      <View>
        <Text style={{ fontSize: story ? 14 : 12, fontWeight: '700', color: p.muted }}>{`${week ? 'Mi semana' : 'Mi mes'}${name ? ` · ${name}` : ''}`}</Text>
        <Text style={{ fontSize: bigSize, lineHeight: Math.round(bigSize * 1.12), flexShrink: 0, fontWeight: '800', color: p.ink, letterSpacing: -1.5, marginTop: 2 }} numberOfLines={1}>{fmtInt(stats.steps)}</Text>
        <Text style={{ fontSize: story ? 16 : 13, fontWeight: '700', color: p.muted }}>{week ? 'pasos esta semana' : 'pasos este mes'}</Text>
        {story ? <View style={{ marginTop: 8 }}><Trend p={p} pct={stats.trendPct} what={week ? 'la anterior' : 'el mes pasado'} inline /></View> : null}
      </View>
      {story ? (
        <Panel p={p} style={{ alignItems: week ? undefined : 'center' }}>
          <PanelTitle p={p}>{week ? 'Tus pasos por día' : 'Tu mes, día por día'}</PanelTitle>
          {week ? (
            <Bars p={p} stats={stats} height={104} goal={goal} showLabels width={W_INNER - 30} />
          ) : (
            <CalendarDots p={p} stats={stats} cell={28} pitch={35} width={CARD_W - 44 - 30} />
          )}
        </Panel>
      ) : (
        <View style={{ marginTop: 8, marginBottom: 6 }}>
          {week ? <Bars p={p} stats={stats} height={62} goal={goal} showLabels /> : <CalendarDots p={p} stats={stats} cell={13} pitch={15} width={CARD_W - 36} />}
        </View>
      )}
      {story ? (
        <View>
          <TileGrid p={p} tiles={week ? [tiles[0], tiles[1], tiles[3], tiles[4]] : [tiles[0], tiles[1], tiles[3], tiles[5]]} />
          <Note p={p} />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {squareTiles.map((t) => <Tile key={t.label} p={p} {...t} stack small />)}
        </View>
      )}
    </>
  );

  return (
    <CardFrame theme={theme} format={format} label={label}>
      {story ? <View style={{ flex: 1, justifyContent: 'space-between', paddingBottom: 30 }}>{body}</View> : body}
    </CardFrame>
  );
}


// ---------- Resumen transparente (tipo Strava) ----------

function OStat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[{ fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.85)' }, SHADOW]} numberOfLines={1}>{label}</Text>
      <Text style={[{ fontSize: 24, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 }, SHADOW]} numberOfLines={1}>{value}</Text>
      {unit ? <Text style={[{ fontSize: 12.5, fontWeight: '600', color: 'rgba(255,255,255,0.85)' }, SHADOW]} numberOfLines={1}>{unit}</Text> : null}
    </View>
  );
}

function ResumenOverlay({ data }: { data: ResumenData }) {
  const { stats, streak, weeklyRank, name } = data;
  const period = stats.period;
  const title = period === 'day' ? 'Hoy' : period === 'week' ? 'Mi semana' : 'Mi mes';
  const when = period === 'day' ? shortDay(stats.rangeEnd) : rangeLabel(stats.rangeStart, stats.rangeEnd);
  const big = fmtInt(stats.steps);
  const bigSize = fitSize(big, 56, CARD_W - 52);
  const W = CARD_W - 52;
  const n = stats.bars.length;
  const max = Math.max(stats.goalToday * 1.15, ...stats.bars.map((b) => b.steps), 1);
  const bw = n > 0 ? (W - 6 * (n - 1)) / n : 0;
  const stat3 = period === 'day'
    ? [{ label: 'Puntos', value: `+${stats.pointsToday}` }, { label: 'Distancia', value: fmtKm(stats.km), unit: 'km' }, { label: 'Racha', value: String(streak), unit: streak === 1 ? 'día' : 'días' }]
    : [{ label: 'Promedio', value: fmtInt(stats.avgPerDay), unit: 'pasos/día' }, { label: 'Distancia', value: fmtKm(stats.km), unit: 'km' }, weeklyRank ? { label: 'Ranking', value: `${weeklyRank}.º`, unit: 'esta semana' } : { label: 'Meta', value: `${stats.daysMet}/${stats.days}`, unit: 'días' }];
  return (
    <CardFrame theme="dark" format="overlay" label="">
      <Text style={[{ fontSize: 15, fontWeight: '800', color: '#62F0B6' }, SHADOW]}>{title}{name ? ` · ${name}` : ''} · {when}</Text>
      <Text style={[{ fontSize: bigSize, lineHeight: Math.round(bigSize * 1.1), fontWeight: '800', color: '#FFFFFF', letterSpacing: -2, marginTop: 2 }, SHADOW]} numberOfLines={1}>{big}</Text>
      <Text style={[{ fontSize: 17, fontWeight: '700', color: '#FFFFFF' }, SHADOW]}>pasos</Text>
      {period === 'month' ? null : (
        <View style={{ marginTop: 16 }}>
          <Svg width={W} height={52}>
            {stats.bars.map((b, i) => {
              const h = Math.max(3, (b.steps / max) * 50);
              return <Rect key={b.key} x={i * (bw + 6)} y={52 - h} width={bw} height={h} rx={Math.min(5, bw / 2)} fill={b.met ? '#62F0B6' : 'rgba(255,255,255,0.55)'} />;
            })}
          </Svg>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
        {stat3.map((t) => <OStat key={t.label} {...t} />)}
      </View>
    </CardFrame>
  );
}

// ---------- Ranking del grupo ----------

export type GroupCardData = {
  groupName: string;
  weekLabel: string;
  // Ordenados de mayor a menor. `label` ya viene listo: inicial (por defecto) o primer nombre si la persona lo eligió.
  members: { id: string; label: string; steps: number; isMe: boolean }[];
  target: number;
  total: number;
};


// compact: en la cuadrada el podio va más bajo para que la meta del grupo no quede encimada.
function Medal({ p, label, rank, steps, isMe, big, compact }: { p: Pal; label: string; rank: number; steps: number; isMe: boolean; big?: boolean; compact?: boolean }) {
  const d = compact ? (big ? 44 : 36) : big ? 54 : 44;
  const crown = compact ? 36 : 44;
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      {rank === 1 ? <View style={{ marginBottom: 3 }}><CrownMark size={crown} /></View> : <View style={{ height: crown * 0.75 + 3 }} />}
      <View style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: isMe ? p.accent : p.tile, borderWidth: 1.5, borderColor: isMe ? p.accent : p.tileLine, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: compact ? (big ? 19 : 16) : big ? 22 : 18, fontWeight: '800', color: isMe ? (p === PAL.dark ? '#12281F' : '#fff') : p.ink }}>{label.slice(0, 1).toUpperCase()}</Text>
      </View>
      {isMe || label.length > 1 ? <Text style={{ fontSize: 11, fontWeight: '700', color: p.ink, marginTop: compact ? 3 : 4 }} numberOfLines={1}>{label}</Text> : <View style={{ height: 4 }} />}
      <View style={{ width: '88%', marginTop: compact ? 4 : 5, borderRadius: 14, backgroundColor: 'transparent', borderColor: isMe ? p.accent : 'transparent', borderWidth: isMe ? 1.5 : 0, alignItems: 'center', paddingVertical: compact ? (big ? 7 : 5) : big ? 14 : 9 }}>
        <Text style={{ fontSize: compact ? (big ? 22 : 18) : big ? 26 : 20, fontWeight: '800', color: p.ink }}>{rank}.º</Text>
        <Text style={{ fontSize: 10, fontWeight: '600', color: p.muted }}>{fmtInt(steps)}</Text>
      </View>
    </View>
  );
}

// Ranking transparente: nombre del grupo, meta y los primeros puestos en blanco, para pegar sobre una foto.
function GroupOverlay({ data }: { data: GroupCardData }) {
  const pct = data.target > 0 ? Math.min(1, data.total / data.target) : 0;
  return (
    <CardFrame theme="dark" format="overlay" label="">
      <Text style={[{ fontSize: 13, fontWeight: '800', color: '#62F0B6' }, SHADOW]}>Ranking del grupo · {data.weekLabel}</Text>
      <Text style={[{ fontSize: nameSize(data.groupName, 28), fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.8, marginTop: 2 }, SHADOW]} numberOfLines={1}>{data.groupName}</Text>
      <Text style={[{ fontSize: 14, fontWeight: '700', color: '#FFFFFF', marginTop: 4 }, SHADOW]}>Meta: {Math.round(pct * 100)} % · {fmtInt(data.total)} de {fmtInt(data.target)} pasos</Text>
      <View style={{ marginTop: 14, gap: 8 }}>
        {data.members.slice(0, 5).map((m, i) => (
          <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={[{ width: 30, fontSize: 18, fontWeight: '800', color: i === 0 ? '#F5C645' : '#FFFFFF' }, SHADOW]}>{i + 1}.º</Text>
            <Text style={[{ flex: 1, fontSize: 16, fontWeight: '700', color: '#FFFFFF' }, SHADOW]} numberOfLines={1}>{m.label}</Text>
            <Text style={[{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }, SHADOW]}>{fmtInt(m.steps)}</Text>
          </View>
        ))}
      </View>
    </CardFrame>
  );
}

export function GroupCard({ theme, format, data }: { theme: CardTheme; format: CardFormat; data: GroupCardData }) {
  if (format === 'overlay') return <GroupOverlay data={data} />;
  const p = PAL[theme];
  const story = format !== 'square';
  const { members } = data;
  const top = members.slice(0, 3);
  const podium = top.length === 3 ? [top[1], top[0], top[2]] : top.length === 2 ? [top[1], top[0]] : top;
  const rest = story ? members.slice(3, 8) : [];
  const max = Math.max(...members.map((m) => m.steps), 1);
  const pct = data.target > 0 ? Math.min(1, data.total / data.target) : 0;
  const leader = members[0];
  const me = members.find((m) => m.isMe);
  const gap = leader && me && leader.id !== me.id ? leader.steps - me.steps : 0;
  const done = pct >= 1;
  return (
    <CardFrame theme={theme} format={format} label={`Grupo · ${data.weekLabel}`}>
      <View style={story ? { flex: 1, justifyContent: 'space-between', paddingBottom: 30 } : undefined}>
      <View>
      <Text style={{ fontSize: story ? 14 : 11.5, fontWeight: '700', color: p.muted }}>Ranking del grupo · {members.length} {members.length === 1 ? 'integrante' : 'integrantes'}</Text>
      <Text style={{ fontSize: nameSize(data.groupName, story ? 26 : 19), fontWeight: '800', color: p.ink, letterSpacing: -0.6, marginTop: 2 }} numberOfLines={1}>{data.groupName}</Text>
      </View>
      <View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: story ? 0 : 6, gap: 8 }}>
        {podium.map((m) => {
          const rank = members.findIndex((x) => x.id === m.id) + 1;
          return <Medal key={m.id} p={p} label={m.label} rank={rank} steps={m.steps} isMe={m.isMe} big={rank === 1} compact={!story} />;
        })}
      </View>
      {rest.length ? (
        <View style={{ marginTop: 12, gap: 7 }}>
          {rest.map((m, i) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ width: 24, fontSize: 11, fontWeight: '800', color: m.isMe ? p.accent : p.muted }}>{i + 4}.º</Text>
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: m.isMe ? p.accent : p.tile, borderWidth: 1, borderColor: p.tileLine, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: m.isMe ? (theme === 'dark' ? '#12281F' : '#fff') : p.ink }}>{m.label.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: p.track, overflow: 'hidden' }}>
                <View style={{ width: `${Math.max(4, (m.steps / max) * 100)}%`, height: 7, borderRadius: 4, backgroundColor: m.isMe ? p.accent : p.bar }} />
              </View>
              <Text style={{ width: 46, textAlign: 'right', fontSize: 10.5, fontWeight: '700', color: p.ink }}>{fmtInt(m.steps)}</Text>
            </View>
          ))}
        </View>
      ) : null}
      </View>
      {story ? (
        // Comparativo corto, para que la historia se entienda sin abrir la app.
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
          <Tile p={p} small stack label="Pasos del grupo" value={fmtInt(data.total)} />
          <Tile p={p} small stack label={gap > 0 ? 'Te faltan para el 1.º' : 'Líder del grupo'} value={gap > 0 ? fmtInt(gap) : leader?.label ?? '–'} />
        </View>
      ) : null}
      {!story ? <View style={{ flex: 1 }} /> : null}
      {/* Meta del grupo: barra de progreso, igual que en la pantalla del grupo (sin aro). */}
      <View style={{ marginTop: story ? 12 : 10, marginBottom: story ? 0 : 6, borderTopWidth: 1, borderColor: p.rule, paddingTop: story ? 12 : 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: story ? 9 : 6 }}>
          <Text style={{ fontSize: story ? 15 : 11, fontWeight: story ? '800' : '700', color: p.ink }}>Meta del grupo</Text>
          <Text style={{ fontSize: story ? 15 : 11, fontWeight: '800', color: p.accent }}>{done ? '¡Meta cumplida!' : `${Math.round(pct * 100)} %`}</Text>
        </View>
        <View style={{ height: story ? 12 : 8, borderRadius: 6, backgroundColor: p.track, overflow: 'hidden' }}>
          <View style={{ width: `${Math.max(2, pct * 100)}%`, height: story ? 12 : 8, borderRadius: 6, backgroundColor: p.bar }} />
        </View>
        <Text style={{ fontSize: story ? 12 : 10, fontWeight: '600', color: p.muted, marginTop: story ? 7 : 5 }}>{fmtInt(data.total)} de {fmtInt(data.target)} pasos</Text>
      </View>
      </View>
    </CardFrame>
  );
}

// ---------- Resultado de la semana del grupo ----------

export type GroupWeekData = {
  groupName: string;
  weekLabel: string;
  // De mejor a peor. `label` ya viene listo (inicial o primer nombre).
  rows: { id: string; label: string; steps: number; isMe: boolean }[];
  total: number;
};

export function GroupWeekCard({ theme, format, data }: { theme: CardTheme; format: CardFormat; data: GroupWeekData }) {
  const winner = data.rows[0];
  const me = data.rows.find((r) => r.isMe);
  const myRank = me ? data.rows.indexOf(me) + 1 : 0;
  if (format === 'overlay') {
    return (
      <CardFrame theme="dark" format="overlay" label="">
        <Text style={[{ fontSize: 13, fontWeight: '800', color: '#62F0B6' }, SHADOW]}>Resultado de la semana · {data.weekLabel}</Text>
        <Text style={[{ fontSize: nameSize(data.groupName, 28), fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.8, marginTop: 2 }, SHADOW]} numberOfLines={1}>{data.groupName}</Text>
        {winner ? <View style={{ marginTop: 10 }}><CrownMark size={30} /></View> : null}
        {winner ? <Text style={[{ fontSize: 22, fontWeight: '800', color: '#F5C645', marginTop: 2 }, SHADOW]}>Ganó {winner.label} · {fmtInt(winner.steps)}</Text> : null}
        {me && myRank > 1 ? <Text style={[{ fontSize: 15, fontWeight: '700', color: '#FFFFFF', marginTop: 4 }, SHADOW]}>Yo quedé {myRank}.º con {fmtInt(me.steps)} pasos</Text> : null}
      </CardFrame>
    );
  }
  const p = PAL[theme];
  const story = format !== 'square';
  const max = Math.max(...data.rows.map((r) => r.steps), 1);
  return (
    <CardFrame theme={theme} format={format} label={`Semana · ${data.weekLabel}`}>
      <View style={{ flex: 1, justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontSize: story ? 14 : 11.5, fontWeight: '700', color: p.muted }}>Resultado de la semana</Text>
          <Text style={{ fontSize: nameSize(data.groupName, story ? 26 : 19), fontWeight: '800', color: p.ink, letterSpacing: -0.6, marginTop: 2 }} numberOfLines={1}>{data.groupName}</Text>
        </View>
        {winner ? (
          <View style={{ alignItems: 'center', marginTop: story ? 34 : 20 }}>
            <View style={{ position: 'relative', alignItems: 'center' }}>
              <View style={{ position: 'absolute', top: story ? -26 : -18 }}><CrownMark size={story ? 34 : 24} /></View>
              <View style={{ width: story ? 84 : 52, height: story ? 84 : 52, borderRadius: 99, backgroundColor: p.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: p.gold }}>
                <Text style={{ fontSize: story ? 36 : 22, fontWeight: '900', color: p.onBar }}>{winner.label.slice(0, 1).toUpperCase()}</Text>
              </View>
            </View>
            <Text style={{ fontSize: story ? 13 : 11, fontWeight: '800', color: p.gold, letterSpacing: 1.4, textTransform: 'uppercase', marginTop: story ? 10 : 6 }}>Ganó la semana</Text>
            <Text style={{ fontSize: story ? 28 : 18, fontWeight: '800', color: p.ink }} numberOfLines={1}>{winner.label}</Text>
            <Text style={{ fontSize: story ? 15 : 12, fontWeight: '700', color: p.muted }}>{fmtInt(winner.steps)} pasos</Text>
          </View>
        ) : null}
        <View style={{ gap: story ? 7 : 4, marginTop: story ? 10 : 4 }}>
          {data.rows.slice(1, story ? 7 : 4).map((r, i) => (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ width: 24, fontSize: 11, fontWeight: '800', color: r.isMe ? p.accent : p.muted }}>{i + 2}.º</Text>
              <Text style={{ width: story ? 74 : 56, fontSize: 11.5, fontWeight: r.isMe ? '800' : '600', color: r.isMe ? p.accent : p.ink }} numberOfLines={1}>{r.label}</Text>
              <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: p.track, overflow: 'hidden' }}>
                <View style={{ width: `${Math.max(4, (r.steps / max) * 100)}%`, height: 7, borderRadius: 4, backgroundColor: r.isMe ? p.accent : p.bar }} />
              </View>
              <Text style={{ width: 46, textAlign: 'right', fontSize: 10.5, fontWeight: '700', color: p.ink }}>{fmtInt(r.steps)}</Text>
            </View>
          ))}
        </View>
        {story ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <Tile p={p} small stack label="Pasos del grupo" value={fmtInt(data.total)} />
            <Tile p={p} small stack label="Mi puesto" value={myRank ? `${myRank}.º de ${data.rows.length}` : '–'} />
          </View>
        ) : null}
      </View>
    </CardFrame>
  );
}

// ---------- Récord personal ----------

export type RecordData = { steps: number; prevBest: number; prevBestDay: string | null; dayKey: string; name: string | null };

export function RecordCard({ theme, format, data }: { theme: CardTheme; format: CardFormat; data: RecordData }) {
  const km = (data.steps * STEP_LENGTH_METERS) / 1000;
  const up = data.prevBest > 0 ? data.steps - data.prevBest : 0;
  if (format === 'overlay') {
    return (
      <CardFrame theme="dark" format="overlay" label="">
        <TrophyArt size={64} />
        <Text style={[{ fontSize: 15, fontWeight: '800', color: '#F5C645', marginTop: 8 }, SHADOW]}>¡Nuevo récord personal!</Text>
        <Text style={[{ fontSize: 56, fontWeight: '900', color: '#FFFFFF', letterSpacing: -2 }, SHADOW]}>{fmtInt(data.steps)}</Text>
        <Text style={[{ fontSize: 16, fontWeight: '700', color: '#FFFFFF' }, SHADOW]}>pasos en un día · {fmtKm(km)} km</Text>
        {up > 0 ? <Text style={[{ fontSize: 14, fontWeight: '700', color: '#62F0B6', marginTop: 4 }, SHADOW]}>{fmtInt(up)} más que mi mejor día</Text> : null}
      </CardFrame>
    );
  }
  const p = PAL[theme];
  const story = format !== 'square';
  return (
    <CardFrame theme={theme} format={format} label={shortDay(data.dayKey)}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <TrophyArt size={story ? 120 : 66} />
        <Text style={{ fontSize: story ? 14 : 12, fontWeight: '800', color: p.gold, letterSpacing: 1, textTransform: 'uppercase', marginTop: story ? 16 : 8 }}>Nuevo récord personal</Text>
        {data.name ? <Text style={{ fontSize: story ? 15 : 12, fontWeight: '700', color: p.muted, marginTop: 4 }}>{data.name}</Text> : null}
        <Text style={{ fontSize: fitSize(fmtInt(data.steps), story ? 64 : 50, CARD_W - 60), fontWeight: '900', color: p.ink, letterSpacing: -2, marginTop: story ? 6 : 2 }}>{fmtInt(data.steps)}</Text>
        <Text style={{ fontSize: story ? 16 : 13, fontWeight: '700', color: p.muted }}>pasos en un día</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: story ? 26 : 12, alignSelf: 'stretch' }}>
          <Tile p={p} small={!story} stack label="Distancia*" value={`${fmtKm(km)} km`} />
          <Tile p={p} small={!story} stack label={data.prevBestDay ? `Antes: ${shortDay(data.prevBestDay)}` : 'Antes'} value={data.prevBest > 0 ? fmtInt(data.prevBest) : '–'} />
        </View>
        {up > 0 && story ? (
          <View style={{ marginTop: 12, backgroundColor: p.accentSoft, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: p.accent }}>↑ {fmtInt(up)} pasos más que mi mejor día</Text>
          </View>
        ) : null}
        {story ? <Text style={{ fontSize: 10.5, color: p.muted, marginTop: 10 }}>* Estimado a partir de tus pasos.</Text> : null}
      </View>
    </CardFrame>
  );
}

// Piezas de la tarjeta de un período (antes compartidas con el resumen del mes).
const W_INNER = CARD_W - 44;
function Panel({ p, children, style }: { p: Pal; children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ paddingVertical: 4 }, style]}>{children}</View>;
}
function PanelTitle({ p, children, right }: { p: Pal; children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: p.muted }}>{children}</Text>
      {right}
    </View>
  );
}
