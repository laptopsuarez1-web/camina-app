// «Tu noche Summer»: la última fiesta donde la persona empezó sus Pasos dobles adentro (el servidor ya revisó que estaba ahí).
import { boliviaDay } from '@/lib/bolivia';
import { PARTIES, isSummerBoost, type Party } from '@/lib/summer';

export type NightSession = { id: string; started_at: string; steps: number; boost_places: { address: string | null; starts_at: string; ends_at: string } };
export type NightStart = { party: Party; sessionId: string; from: Date; to: Date; counted: number };

// Se muestra desde que termina la fiesta (6 de la mañana) hasta 30 horas después, o hasta la siguiente noche.
const SHOW_MS = 30 * 3600_000;

export function lastNight(sessions: NightSession[], now: number): NightStart | null {
  const ended = sessions.filter((s) => {
    const end = Date.parse(s.boost_places.ends_at);
    return isSummerBoost(s.boost_places) && end <= now && now < end + SHOW_MS;
  });
  if (!ended.length) return null;
  const dayOf = (s: NightSession) => boliviaDay(new Date(s.boost_places.starts_at));
  const day = ended.map(dayOf).sort().at(-1)!;
  const party = PARTIES.find((p) => p.date === day);
  if (!party) return null;
  const mine = ended.filter((s) => dayOf(s) === day).sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at));
  return {
    party,
    sessionId: mine[0].id,
    from: new Date(mine[0].started_at),
    to: new Date(Math.max(...mine.map((s) => Date.parse(s.boost_places.ends_at)))),
    counted: mine.reduce((n, s) => n + s.steps, 0),
  };
}
